#include "segment_tree.h"

#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ---------------------------------------------------------------------------
 * Portability shim: mingw-w64 only declares timespec_get()/TIME_UTC when the
 * UCRT runtime is in use (#ifdef _UCRT in <time.h>). The original MSYS2 ucrt64
 * toolchain has it; the portable msvcrt toolchain does not. Provide an
 * equivalent wall-clock implementation so benchmark timings stay correct on
 * both. No-op (compiled out) under UCRT builds.
 * ------------------------------------------------------------------------ */
#ifndef _UCRT
#include <windows.h>

#ifndef TIME_UTC
#define TIME_UTC 1
#endif

static int sx_timespec_get(struct timespec *ts, int base) {
    FILETIME ft;
    ULARGE_INTEGER li;
    GetSystemTimeAsFileTime(&ft);
    li.LowPart = ft.dwLowDateTime;
    li.HighPart = ft.dwHighDateTime;
    /* FILETIME counts 100ns intervals since 1601-01-01; shift to Unix epoch. */
    ts->tv_sec = (time_t)(li.QuadPart / 10000000ULL - 11644473600ULL);
    ts->tv_nsec = (long)((li.QuadPart % 10000000ULL) * 100ULL);
    return base;
}

#define timespec_get(ts, base) sx_timespec_get((ts), (base))
#endif /* !_UCRT */

#define MAX_TRACE_EVENTS 160
#define MAX_SNAPSHOT_ARRAY 512
#define MAX_BENCH_SIZE 16384

/* =========================================================================
 * DYNAMIC STRING BUFFER FOR SAFE JSON OUTPUT
 * ========================================================================= */
typedef struct {
    char *data;
    size_t len;
    size_t cap;
    int failed;
} strbuf_t;

static void sb_init(strbuf_t *sb, size_t initial_cap) {
    sb->cap = initial_cap > 256 ? initial_cap : 256;
    sb->data = (char *)malloc(sb->cap);
    sb->len = 0;
    sb->failed = (sb->data == NULL);
    if (sb->data) sb->data[0] = '\0';
}

static void sb_free(strbuf_t *sb) {
    free(sb->data);
    sb->data = NULL;
    sb->len = 0;
    sb->cap = 0;
}

static void sb_appendf(strbuf_t *sb, const char *fmt, ...) {
    if (sb->failed) return;
    va_list args;
    va_start(args, fmt);
    va_list copy;
    va_copy(copy, args);
    int needed = vsnprintf(NULL, 0, fmt, copy);
    va_end(copy);
    if (needed < 0) {
        va_end(args);
        sb->failed = 1;
        return;
    }
    size_t req = sb->len + (size_t)needed + 1;
    if (req > sb->cap) {
        size_t new_cap = sb->cap;
        while (new_cap < req) new_cap *= 2;
        char *grown = (char *)realloc(sb->data, new_cap);
        if (!grown) {
            va_end(args);
            sb->failed = 1;
            return;
        }
        sb->data = grown;
        sb->cap = new_cap;
    }
    vsnprintf(sb->data + sb->len, sb->cap - sb->len, fmt, args);
    sb->len += (size_t)needed;
    va_end(args);
}

static void sb_append_json_str(strbuf_t *sb, const char *text) {
    sb_appendf(sb, "\"");
    if (text) {
        for (const char *p = text; *p; p++) {
            if (*p == '"' || *p == '\\') {
                sb_appendf(sb, "\\%c", *p);
            } else if (*p == '\n') {
                sb_appendf(sb, "\\n");
            } else {
                sb_appendf(sb, "%c", *p);
            }
        }
    }
    sb_appendf(sb, "\"");
}

/* =========================================================================
 * TRACE COLLECTOR
 * ========================================================================= */
typedef struct {
    char events[MAX_TRACE_EVENTS][384];
    int event_count;
    int visits;
    int allocations;
    int steps;
} seg_trace_t;

static void trace_emit(
    seg_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json
) {
    if (!tc) return;
    tc->steps++;
    if (tc->event_count >= MAX_TRACE_EVENTS) return;
    char nid_buf[64];
    if (node_id && node_id[0] != '\0') {
        snprintf(nid_buf, sizeof(nid_buf), "\"%s\"", node_id);
    } else {
        snprintf(nid_buf, sizeof(nid_buf), "null");
    }
    snprintf(
        tc->events[tc->event_count],
        sizeof(tc->events[tc->event_count]),
        "{\"step\":%d,\"event_type\":\"%s\",\"node_id\":%s,\"payload\":%s,\"pointers\":{},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d}}",
        tc->steps,
        event_type,
        nid_buf,
        payload_json ? payload_json : "{}",
        tc->visits,
        tc->allocations
    );
    tc->event_count++;
}

/* =========================================================================
 * NATIVE C11 SEGMENT TREE IMPLEMENTATION (RANGE SUM & POINT UPDATE)
 * ========================================================================= */
typedef struct {
    int n;
    int tree_cap;
    long long *tree;
    int *values;
} seg_tree_t;

static seg_tree_t *seg_tree_create(int n) {
    seg_tree_t *st = (seg_tree_t *)calloc(1, sizeof(seg_tree_t));
    if (!st) return NULL;
    st->n = n;
    st->tree_cap = (n > 0) ? (4 * n + 4) : 0;
    if (n > 0) {
        st->tree = (long long *)calloc((size_t)st->tree_cap, sizeof(long long));
        st->values = (int *)calloc((size_t)n, sizeof(int));
        if (!st->tree || !st->values) {
            free(st->tree);
            free(st->values);
            free(st);
            return NULL;
        }
    }
    return st;
}

static void seg_tree_destroy(seg_tree_t *st) {
    if (!st) return;
    free(st->tree);
    free(st->values);
    free(st);
}

static void seg_tree_build_rec(
    seg_tree_t *st,
    const int *arr,
    int node,
    int start,
    int end,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (ops_count) (*ops_count)++;
    if (start == end) {
        st->values[start] = arr[start];
        st->tree[node] = (long long)arr[start];
        if (tc) {
            tc->allocations++;
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "seg-%d", node);
            snprintf(
                pl,
                sizeof(pl),
                "{\"node\":%d,\"range\":[%d,%d],\"sum\":%lld,\"leaf\":true}",
                node,
                start,
                end,
                st->tree[node]
            );
            trace_emit(tc, "BUILD_NODE", nid, pl);
        }
        return;
    }

    int mid = start + (end - start) / 2;
    seg_tree_build_rec(st, arr, node * 2, start, mid, tc, ops_count);
    seg_tree_build_rec(st, arr, node * 2 + 1, mid + 1, end, tc, ops_count);
    st->tree[node] = st->tree[node * 2] + st->tree[node * 2 + 1];
    if (ops_count) (*ops_count)++;

    if (tc) {
        tc->allocations++;
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "seg-%d", node);
        snprintf(
            pl,
            sizeof(pl),
            "{\"node\":%d,\"range\":[%d,%d],\"sum\":%lld,\"leaf\":false}",
            node,
            start,
            end,
            st->tree[node]
        );
        trace_emit(tc, "BUILD_NODE", nid, pl);
    }
}

static void seg_tree_build(
    seg_tree_t *st,
    const int *arr,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (!st || st->n <= 0 || !arr) return;
    seg_tree_build_rec(st, arr, 1, 0, st->n - 1, tc, ops_count);
}

static long long seg_tree_query_rec(
    const seg_tree_t *st,
    int node,
    int start,
    int end,
    int l,
    int r,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (ops_count) (*ops_count)++;
    if (r < start || end < l) {
        if (tc) {
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "seg-%d", node);
            snprintf(
                pl,
                sizeof(pl),
                "{\"node\":%d,\"range\":[%d,%d],\"overlap\":\"none\",\"contribution\":0}",
                node,
                start,
                end
            );
            trace_emit(tc, "QUERY_DISJOINT", nid, pl);
        }
        return 0;
    }

    if (l <= start && end <= r) {
        if (tc) {
            tc->visits++;
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "seg-%d", node);
            snprintf(
                pl,
                sizeof(pl),
                "{\"node\":%d,\"range\":[%d,%d],\"overlap\":\"total\",\"contribution\":%lld}",
                node,
                start,
                end,
                st->tree[node]
            );
            trace_emit(tc, "QUERY_HIT", nid, pl);
        }
        return st->tree[node];
    }

    if (tc) {
        tc->visits++;
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "seg-%d", node);
        snprintf(
            pl,
            sizeof(pl),
            "{\"node\":%d,\"range\":[%d,%d],\"overlap\":\"partial\"}",
            node,
            start,
            end
        );
        trace_emit(tc, "VISIT_NODE", nid, pl);
    }

    int mid = start + (end - start) / 2;
    long long left_sum = seg_tree_query_rec(st, node * 2, start, mid, l, r, tc, ops_count);
    long long right_sum = seg_tree_query_rec(st, node * 2 + 1, mid + 1, end, l, r, tc, ops_count);
    return left_sum + right_sum;
}

static long long seg_tree_query(
    const seg_tree_t *st,
    int l,
    int r,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (!st || st->n <= 0 || l < 0 || r >= st->n || l > r) return 0;
    return seg_tree_query_rec(st, 1, 0, st->n - 1, l, r, tc, ops_count);
}

static void seg_tree_update_rec(
    seg_tree_t *st,
    int node,
    int start,
    int end,
    int idx,
    int new_val,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (ops_count) (*ops_count)++;
    if (start == end) {
        long long old_val = st->tree[node];
        st->values[idx] = new_val;
        st->tree[node] = (long long)new_val;
        if (tc) {
            tc->visits++;
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "seg-%d", node);
            snprintf(
                pl,
                sizeof(pl),
                "{\"node\":%d,\"index\":%d,\"old_value\":%lld,\"new_value\":%d}",
                node,
                idx,
                old_val,
                new_val
            );
            trace_emit(tc, "UPDATE_LEAF", nid, pl);
        }
        return;
    }

    int mid = start + (end - start) / 2;
    if (idx <= mid) {
        seg_tree_update_rec(st, node * 2, start, mid, idx, new_val, tc, ops_count);
    } else {
        seg_tree_update_rec(st, node * 2 + 1, mid + 1, end, idx, new_val, tc, ops_count);
    }
    st->tree[node] = st->tree[node * 2] + st->tree[node * 2 + 1];
    if (ops_count) (*ops_count)++;

    if (tc) {
        tc->visits++;
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "seg-%d", node);
        snprintf(
            pl,
            sizeof(pl),
            "{\"node\":%d,\"range\":[%d,%d],\"sum\":%lld}",
            node,
            start,
            end,
            st->tree[node]
        );
        trace_emit(tc, "UPDATE_PARENT", nid, pl);
    }
}

static void seg_tree_update(
    seg_tree_t *st,
    int idx,
    int new_val,
    seg_trace_t *tc,
    long long *ops_count
) {
    if (!st || st->n <= 0 || idx < 0 || idx >= st->n) return;
    seg_tree_update_rec(st, 1, 0, st->n - 1, idx, new_val, tc, ops_count);
}

static long long seg_tree_total_sum(const seg_tree_t *st) {
    if (!st || st->n <= 0 || !st->tree) return 0;
    return st->tree[1];
}

static long long brute_force_range_sum(const int *arr, int l, int r, long long *ops_count) {
    long long total = 0;
    for (int i = l; i <= r; i++) {
        total += (long long)arr[i];
        if (ops_count) (*ops_count)++;
    }
    return total;
}

/* =========================================================================
 * SNAPSHOT SERIALIZATION
 * ========================================================================= */
static void sb_append_int_array(strbuf_t *sb, const int *arr, int count) {
    int emit_cnt = count < MAX_SNAPSHOT_ARRAY ? count : MAX_SNAPSHOT_ARRAY;
    sb_appendf(sb, "[");
    for (int i = 0; i < emit_cnt; i++) {
        sb_appendf(sb, "%s%d", i == 0 ? "" : ",", arr[i]);
    }
    sb_appendf(sb, "]");
}

static void sb_append_seg_tree_array(strbuf_t *sb, const seg_tree_t *st) {
    sb_appendf(sb, "[");
    if (st && st->n > 0 && st->n <= 128) {
        int last_used = 1;
        int limit = st->tree_cap < 512 ? st->tree_cap : 512;
        for (int i = 1; i < limit; i++) {
            if (st->tree[i] != 0) last_used = i;
        }
        int bound = 2 * st->n;
        if (last_used > bound && last_used < limit) bound = last_used;
        if (bound >= limit) bound = limit - 1;
        for (int i = 1; i <= bound; i++) {
            sb_appendf(sb, "%s%lld", i == 1 ? "" : ",", st->tree[i]);
        }
    }
    sb_appendf(sb, "]");
}

static void sb_append_seg_state(
    strbuf_t *sb,
    const seg_tree_t *st,
    int has_result,
    long long result_minutes,
    long long ops_count,
    int left_idx,
    int right_idx
) {
    sb_appendf(
        sb,
        "{\"size\":%d,\"total_minutes\":%lld,\"ops_count\":%lld,\"array\":",
        st ? st->n : 0,
        seg_tree_total_sum(st),
        ops_count
    );
    if (st && st->n > 0) {
        sb_append_int_array(sb, st->values, st->n);
    } else {
        sb_appendf(sb, "[]");
    }
    sb_appendf(sb, ",\"tree_array\":");
    sb_append_seg_tree_array(sb, st);
    if (has_result) {
        sb_appendf(
            sb,
            ",\"result_minutes\":%lld,\"query_range\":[%d,%d]",
            result_minutes,
            left_idx,
            right_idx
        );
    }
    sb_appendf(sb, "}");
}

/* =========================================================================
 * PUBLIC C11 ENTRYPOINT: SEGMENT TREE EXECUTE
 * ========================================================================= */
STRUCTURAX_API char *structurax_segment_tree_execute(
    const int *daily_minutes,
    int count,
    int operation_type,
    int left_idx,
    int right_idx,
    int update_idx,
    int new_value
) {
    seg_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    if (count < 0) {
        strbuf_t err;
        sb_init(&err, 512);
        sb_appendf(
            &err,
            "{\"schema_version\":\"1.0.0\",\"operation_id\":\"seg-ERROR\","
            "\"operation\":\"ERROR\",\"initial_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
            "\"final_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
            "\"events\":[],\"validation\":{\"valid\":false,\"message\":\"Invalid negative array length\"},"
            "\"counters\":{\"visits\":0,\"allocations\":0,\"steps\":0}}"
        );
        return err.data;
    }

    if (count > 0 && daily_minutes == NULL) {
        strbuf_t err;
        sb_init(&err, 512);
        sb_appendf(
            &err,
            "{\"schema_version\":\"1.0.0\",\"operation_id\":\"seg-ERROR\","
            "\"operation\":\"ERROR\",\"initial_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
            "\"final_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
            "\"events\":[],\"validation\":{\"valid\":false,\"message\":\"Missing daily minutes input array\"},"
            "\"counters\":{\"visits\":0,\"allocations\":0,\"steps\":0}}"
        );
        return err.data;
    }

    for (int i = 0; i < count; i++) {
        if (daily_minutes[i] < 0) {
            strbuf_t err;
            sb_init(&err, 512);
            sb_appendf(
                &err,
                "{\"schema_version\":\"1.0.0\",\"operation_id\":\"seg-ERROR\","
                "\"operation\":\"ERROR\",\"initial_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
                "\"final_state\":{\"size\":0,\"total_minutes\":0,\"array\":[],\"tree_array\":[]},"
                "\"events\":[{\"step\":1,\"event_type\":\"OPERATION_ERROR\",\"node_id\":null,"
                "\"payload\":{\"error\":\"negative_duration\",\"index\":%d,\"value\":%d},\"pointers\":{},\"counters\":{\"visits\":0,\"allocations\":0}}],"
                "\"validation\":{\"valid\":false,\"message\":\"Study duration at index %d cannot be negative (%d min)\"},"
                "\"counters\":{\"visits\":0,\"allocations\":0,\"steps\":1}}",
                i,
                daily_minutes[i],
                i,
                daily_minutes[i]
            );
            return err.data;
        }
    }

    seg_tree_t *st = seg_tree_create(count);
    if (!st) return NULL;

    strbuf_t init_sb;
    sb_init(&init_sb, 1024);

    const char *op_name = "BUILD";
    int is_valid = 1;
    int has_result = 0;
    long long result_minutes = 0;
    long long ops_count = 0;
    char msg[256] = "Segment tree operation completed";

    if ((seg_tree_op_t)operation_type == SEG_TREE_OP_BUILD) {
        op_name = "BUILD";
        sb_appendf(&init_sb, "{\"size\":%d,\"total_minutes\":0,\"ops_count\":0,\"array\":", count);
        if (count > 0) sb_append_int_array(&init_sb, daily_minutes, count);
        else sb_appendf(&init_sb, "[]");
        sb_appendf(&init_sb, ",\"tree_array\":[]}");

        if (count == 0) {
            trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"empty\":true}");
            snprintf(msg, sizeof(msg), "Built empty Segment Tree (0 days, 0 minutes total)");
        } else {
            seg_tree_build(st, daily_minutes, &tc, &ops_count);
            trace_emit(&tc, "OPERATION_COMPLETE", "seg-1", "{\"status\":\"built\"}");
            snprintf(
                msg,
                sizeof(msg),
                "Built Segment Tree over %d day(s); root total = %lld minutes",
                count,
                seg_tree_total_sum(st)
            );
        }
    } else {
        /* Build silently first to snapshot valid initial tree state */
        if (count > 0) {
            seg_tree_build(st, daily_minutes, NULL, NULL);
        }
        sb_append_seg_state(&init_sb, st, 0, 0, 0, 0, 0);

        switch ((seg_tree_op_t)operation_type) {
            case SEG_TREE_OP_RANGE_SUM: {
                op_name = "RANGE_SUM";
                if (count == 0) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_array\"}");
                    snprintf(msg, sizeof(msg), "Cannot run range sum query: no daily records exist");
                } else if (left_idx < 0 || right_idx >= count || left_idx > right_idx) {
                    is_valid = 0;
                    char pl[128];
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"error\":\"invalid_range\",\"left\":%d,\"right\":%d,\"size\":%d}",
                        left_idx,
                        right_idx,
                        count
                    );
                    trace_emit(&tc, "OPERATION_ERROR", NULL, pl);
                    snprintf(
                        msg,
                        sizeof(msg),
                        "Invalid range [%d, %d] for Segment Tree of size %d",
                        left_idx,
                        right_idx,
                        count
                    );
                } else {
                    result_minutes = seg_tree_query(st, left_idx, right_idx, &tc, &ops_count);
                    has_result = 1;
                    char pl[128];
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"left\":%d,\"right\":%d,\"sum_minutes\":%lld,\"ops_count\":%lld}",
                        left_idx,
                        right_idx,
                        result_minutes,
                        ops_count
                    );
                    trace_emit(&tc, "OPERATION_COMPLETE", "seg-1", pl);
                    snprintf(
                        msg,
                        sizeof(msg),
                        "Range sum [%d..%d] = %lld minutes across %lld Segment Tree op(s)",
                        left_idx,
                        right_idx,
                        result_minutes,
                        ops_count
                    );
                }
                break;
            }

            case SEG_TREE_OP_POINT_UPDATE: {
                op_name = "POINT_UPDATE";
                if (count == 0) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_array\"}");
                    snprintf(msg, sizeof(msg), "Cannot update index %d: Segment Tree is empty", update_idx);
                } else if (update_idx < 0 || update_idx >= count) {
                    is_valid = 0;
                    char pl[96];
                    snprintf(pl, sizeof(pl), "{\"error\":\"invalid_index\",\"index\":%d,\"size\":%d}", update_idx, count);
                    trace_emit(&tc, "OPERATION_ERROR", NULL, pl);
                    snprintf(msg, sizeof(msg), "Invalid update index %d for size %d", update_idx, count);
                } else if (new_value < 0) {
                    is_valid = 0;
                    char pl[96];
                    snprintf(pl, sizeof(pl), "{\"error\":\"negative_duration\",\"value\":%d}", new_value);
                    trace_emit(&tc, "OPERATION_ERROR", NULL, pl);
                    snprintf(msg, sizeof(msg), "Duration cannot be negative (%d min)", new_value);
                } else {
                    seg_tree_update(st, update_idx, new_value, &tc, &ops_count);
                    has_result = 1;
                    result_minutes = seg_tree_total_sum(st);
                    left_idx = update_idx;
                    right_idx = update_idx;
                    char pl[128];
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"index\":%d,\"new_value\":%d,\"total_minutes\":%lld,\"ops_count\":%lld}",
                        update_idx,
                        new_value,
                        result_minutes,
                        ops_count
                    );
                    trace_emit(&tc, "OPERATION_COMPLETE", "seg-1", pl);
                    snprintf(
                        msg,
                        sizeof(msg),
                        "Updated day index %d to %d min; new tree total = %lld min (%lld ops)",
                        update_idx,
                        new_value,
                        result_minutes,
                        ops_count
                    );
                }
                break;
            }

            case SEG_TREE_OP_TOTAL_SUM:
            default: {
                op_name = "TOTAL_SUM";
                has_result = 1;
                result_minutes = seg_tree_total_sum(st);
                left_idx = 0;
                right_idx = count > 0 ? count - 1 : 0;
                ops_count = 1;
                if (count > 0) tc.visits++;
                char pl[96];
                snprintf(pl, sizeof(pl), "{\"total_minutes\":%lld}", result_minutes);
                trace_emit(&tc, "OPERATION_COMPLETE", count > 0 ? "seg-1" : NULL, pl);
                snprintf(msg, sizeof(msg), "Segment Tree root total sum = %lld minutes", result_minutes);
                break;
            }
        }
    }

    strbuf_t final_sb;
    sb_init(&final_sb, 1024);
    sb_append_seg_state(&final_sb, st, has_result, result_minutes, ops_count, left_idx, right_idx);

    strbuf_t out;
    sb_init(&out, 4096);
    sb_appendf(
        &out,
        "{\"schema_version\":\"1.0.0\",\"operation_id\":\"seg-%s-%d\","
        "\"operation\":\"%s\",\"initial_state\":%s,\"final_state\":%s,\"events\":[",
        op_name,
        tc.steps,
        op_name,
        init_sb.data ? init_sb.data : "{}",
        final_sb.data ? final_sb.data : "{}"
    );
    for (int i = 0; i < tc.event_count; i++) {
        sb_appendf(&out, "%s%s", i == 0 ? "" : ",", tc.events[i]);
    }
    sb_appendf(&out, "],\"validation\":{\"valid\":%s,\"message\":", is_valid ? "true" : "false");
    sb_append_json_str(&out, msg);
    sb_appendf(
        &out,
        "},\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        tc.visits,
        tc.allocations,
        tc.steps
    );

    sb_free(&init_sb);
    sb_free(&final_sb);
    seg_tree_destroy(st);

    if (out.failed) {
        sb_free(&out);
        return NULL;
    }
    return out.data;
}

/* =========================================================================
 * PUBLIC C11 ENTRYPOINT: SEGMENT TREE VS BRUTE FORCE BENCHMARK
 * ========================================================================= */
static double elapsed_microseconds(struct timespec start, struct timespec end) {
    double sec = (double)(end.tv_sec - start.tv_sec);
    double nsec = (double)(end.tv_nsec - start.tv_nsec);
    double us = sec * 1e6 + nsec / 1e3;
    return us > 0.0 ? us : 0.0;
}

STRUCTURAX_API char *structurax_segment_tree_benchmark(
    const int *sizes,
    int size_count,
    int queries_per_size
) {
    static const int default_sizes[4] = {8, 64, 512, 4096};
    const int *use_sizes = (sizes != NULL && size_count > 0) ? sizes : default_sizes;
    int use_count = (sizes != NULL && size_count > 0) ? size_count : 4;
    if (use_count > 8) use_count = 8;

    int q_count = queries_per_size;
    if (q_count < 1) q_count = 500;
    if (q_count > 20000) q_count = 20000;

    strbuf_t out;
    sb_init(&out, 4096);
    sb_appendf(
        &out,
        "{\"schema_version\":\"1.0.0\",\"queries_per_size\":%d,\"results\":[",
        q_count
    );

    for (int s = 0; s < use_count; s++) {
        int n = use_sizes[s];
        if (n < 1) n = 1;
        if (n > MAX_BENCH_SIZE) n = MAX_BENCH_SIZE;

        int *seg_arr = (int *)malloc((size_t)n * sizeof(int));
        int *bf_arr = (int *)malloc((size_t)n * sizeof(int));
        if (!seg_arr || !bf_arr) {
            free(seg_arr);
            free(bf_arr);
            sb_free(&out);
            return NULL;
        }
        for (int i = 0; i < n; i++) {
            int val = ((i * 73 + 30) % 420) + 15;
            seg_arr[i] = val;
            bf_arr[i] = val;
        }

        seg_tree_t *st = seg_tree_create(n);
        if (!st) {
            free(seg_arr);
            free(bf_arr);
            sb_free(&out);
            return NULL;
        }

        /* 1. Segment Tree Build timing & operation count */
        long long seg_build_ops = 0;
        struct timespec t0, t1;
        timespec_get(&t0, TIME_UTC);
        seg_tree_build(st, seg_arr, NULL, &seg_build_ops);
        timespec_get(&t1, TIME_UTC);
        double seg_build_us = elapsed_microseconds(t0, t1);

        /* 2. Range Sum Queries: Segment Tree vs Brute Force */
        long long seg_query_ops = 0;
        long long seg_checksum = 0;
        timespec_get(&t0, TIME_UTC);
        for (int q = 0; q < q_count; q++) {
            int a = (q * 17) % n;
            int b = (q * 31 + (n / 2)) % n;
            int l = a < b ? a : b;
            int r = a < b ? b : a;
            if (q % 4 == 0) {
                l = 0;
                r = n - 1;
            }
            seg_checksum += seg_tree_query(st, l, r, NULL, &seg_query_ops);
        }
        timespec_get(&t1, TIME_UTC);
        double seg_query_us = elapsed_microseconds(t0, t1);

        long long brute_query_ops = 0;
        long long brute_checksum = 0;
        timespec_get(&t0, TIME_UTC);
        for (int q = 0; q < q_count; q++) {
            int a = (q * 17) % n;
            int b = (q * 31 + (n / 2)) % n;
            int l = a < b ? a : b;
            int r = a < b ? b : a;
            if (q % 4 == 0) {
                l = 0;
                r = n - 1;
            }
            brute_checksum += brute_force_range_sum(bf_arr, l, r, &brute_query_ops);
        }
        timespec_get(&t1, TIME_UTC);
        double brute_query_us = elapsed_microseconds(t0, t1);

        /* 3. Point Updates: Segment Tree vs Direct Array Update */
        long long seg_update_ops = 0;
        timespec_get(&t0, TIME_UTC);
        for (int q = 0; q < q_count; q++) {
            int idx = (q * 13) % n;
            int new_v = ((q * 41 + 20) % 480) + 10;
            seg_tree_update(st, idx, new_v, NULL, &seg_update_ops);
        }
        timespec_get(&t1, TIME_UTC);
        double seg_update_us = elapsed_microseconds(t0, t1);

        long long brute_update_ops = 0;
        volatile long long sink = 0;
        timespec_get(&t0, TIME_UTC);
        for (int q = 0; q < q_count; q++) {
            int idx = (q * 13) % n;
            int new_v = ((q * 41 + 20) % 480) + 10;
            bf_arr[idx] = new_v;
            brute_update_ops++;
            sink += bf_arr[idx];
        }
        timespec_get(&t1, TIME_UTC);
        double brute_update_us = elapsed_microseconds(t0, t1);
        (void)sink;

        /* Verify post-update full sum equality */
        long long post_seg_total = seg_tree_total_sum(st);
        long long post_bf_ops = 0;
        long long post_bf_total = brute_force_range_sum(bf_arr, 0, n - 1, &post_bf_ops);
        int match = (seg_checksum == brute_checksum) && (post_seg_total == post_bf_total);

        sb_appendf(
            &out,
            "%s{\"size\":%d,\"seg_build_time_us\":%.3f,\"seg_build_ops\":%lld,"
            "\"seg_query_time_us\":%.3f,\"seg_query_ops\":%lld,"
            "\"brute_query_time_us\":%.3f,\"brute_query_ops\":%lld,"
            "\"seg_update_time_us\":%.3f,\"seg_update_ops\":%lld,"
            "\"brute_update_time_us\":%.3f,\"brute_update_ops\":%lld,"
            "\"checksum_match\":%s}",
            s == 0 ? "" : ",",
            n,
            seg_build_us,
            seg_build_ops,
            seg_query_us,
            seg_query_ops,
            brute_query_us,
            brute_query_ops,
            seg_update_us,
            seg_update_ops,
            brute_update_us,
            brute_update_ops,
            match ? "true" : "false"
        );

        seg_tree_destroy(st);
        free(seg_arr);
        free(bf_arr);
    }

    sb_appendf(&out, "]}");
    if (out.failed) {
        sb_free(&out);
        return NULL;
    }
    return out.data;
}
