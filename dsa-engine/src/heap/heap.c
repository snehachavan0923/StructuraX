#include "heap.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_HEAP_CAP 31
#define MAX_BUFFER_SIZE 65536
#define MAX_EVENTS 160

typedef struct {
    char events[MAX_EVENTS][512];
    int event_count;
    int visits;
    int allocations;
    int steps;
} heap_trace_t;

static void trace_add_event(
    heap_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json,
    const char *pointers_json
) {
    if (tc->event_count >= MAX_EVENTS) return;
    tc->steps++;
    char node_field[64];
    if (node_id != NULL) {
        snprintf(node_field, sizeof(node_field), "\"%s\"", node_id);
    } else {
        snprintf(node_field, sizeof(node_field), "null");
    }

    snprintf(
        tc->events[tc->event_count],
        sizeof(tc->events[tc->event_count]),
        "{\"step\":%d,\"event_type\":\"%s\",\"node_id\":%s,\"payload\":%s,\"pointers\":%s,"
        "\"counters\":{\"visits\":%d,\"allocations\":%d}}",
        tc->steps,
        event_type,
        node_field,
        payload_json ? payload_json : "{}",
        pointers_json ? pointers_json : "{}",
        tc->visits,
        tc->allocations
    );
    tc->event_count++;
}

static int heap_better(int impl_type, int a, int b) {
    return (impl_type == HEAP_IMPL_MIN) ? (a < b) : (a > b);
}

static const char *impl_label(int impl_type) {
    return (impl_type == HEAP_IMPL_MIN) ? "min_heap" : "max_heap";
}

static void format_int_array(const int *arr, int count, char *out, size_t out_size) {
    snprintf(out, out_size, "[");
    for (int i = 0; i < count; i++) {
        char item[32];
        snprintf(item, sizeof(item), "%s%d", i == 0 ? "" : ",", arr[i]);
        strncat(out, item, out_size - strlen(out) - 1);
    }
    strncat(out, "]", out_size - strlen(out) - 1);
}

static void format_heap_state(
    const int *arr,
    int size,
    int total_len,
    int capacity,
    int impl_type,
    int has_result,
    int result_val,
    int sorted_from,
    char *out,
    size_t out_size
) {
    char nodes_buf[1024];
    format_int_array(arr, total_len, nodes_buf, sizeof(nodes_buf));

    char extra[160] = "";
    if (has_result) {
        char rb[48];
        snprintf(rb, sizeof(rb), ",\"result_value\":%d", result_val);
        strncat(extra, rb, sizeof(extra) - strlen(extra) - 1);
    }
    if (sorted_from >= 0) {
        char sb[48];
        snprintf(sb, sizeof(sb), ",\"sorted_from\":%d", sorted_from);
        strncat(extra, sb, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        out_size,
        "{\"size\":%d,\"capacity\":%d,\"impl\":\"%s\",\"is_empty\":%s,\"is_full\":%s%s,\"nodes\":%s}",
        size,
        capacity,
        impl_label(impl_type),
        size == 0 ? "true" : "false",
        size >= capacity ? "true" : "false",
        extra,
        nodes_buf
    );
}

static void heapify_down_traced(
    int *arr,
    int heap_size,
    int idx,
    int impl_type,
    heap_trace_t *tc,
    int is_heapsort
) {
    int curr = idx;
    while (1) {
        int left = 2 * curr + 1;
        int right = 2 * curr + 2;
        int best = curr;

        if (left < heap_size) {
            tc->visits++;
            char nid[32], pl[192];
            snprintf(nid, sizeof(nid), "idx-%d", left);
            snprintf(
                pl,
                sizeof(pl),
                "{\"parent_idx\":%d,\"parent_val\":%d,\"child_idx\":%d,\"child_val\":%d,\"side\":\"left\",\"phase\":\"%s\"}",
                curr,
                arr[curr],
                left,
                arr[left],
                is_heapsort ? "heapsort" : "heapify_down"
            );
            trace_add_event(tc, "COMPARE", nid, pl, "{}");
            if (heap_better(impl_type, arr[left], arr[best])) {
                best = left;
            }
        }

        if (right < heap_size) {
            tc->visits++;
            char nid[32], pl[192];
            snprintf(nid, sizeof(nid), "idx-%d", right);
            snprintf(
                pl,
                sizeof(pl),
                "{\"parent_idx\":%d,\"parent_val\":%d,\"child_idx\":%d,\"child_val\":%d,\"side\":\"right\",\"phase\":\"%s\"}",
                curr,
                arr[best],
                right,
                arr[right],
                is_heapsort ? "heapsort" : "heapify_down"
            );
            trace_add_event(tc, "COMPARE", nid, pl, "{}");
            if (heap_better(impl_type, arr[right], arr[best])) {
                best = right;
            }
        }

        if (best == curr) {
            break;
        }

        int tmp = arr[curr];
        arr[curr] = arr[best];
        arr[best] = tmp;

        char nid[32], pl_sw[192];
        snprintf(nid, sizeof(nid), "idx-%d", best);
        snprintf(
            pl_sw,
            sizeof(pl_sw),
            "{\"from_idx\":%d,\"to_idx\":%d,\"val_a\":%d,\"val_b\":%d,\"direction\":\"down\"}",
            curr,
            best,
            arr[best],
            arr[curr]
        );
        trace_add_event(tc, "SWAP_NODES", nid, pl_sw, "{}");
        curr = best;
    }
}

STRUCTURAX_API char *structurax_heap_execute(
    const int *initial_values,
    int initial_count,
    int impl_type,
    int capacity,
    int operation_type,
    int value
) {
    heap_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    int safe_cap = capacity;
    if (safe_cap < 1) safe_cap = 15;
    if (safe_cap > MAX_HEAP_CAP) safe_cap = MAX_HEAP_CAP;

    int safe_count = initial_count;
    if (safe_count < 0) safe_count = 0;
    if (safe_count > safe_cap) safe_count = safe_cap;

    int arr[MAX_HEAP_CAP] = {0};
    for (int i = 0; i < safe_count; i++) {
        arr[i] = initial_values ? initial_values[i] : 0;
    }

    int total_len = safe_count;
    char initial_state[2048];
    format_heap_state(arr, safe_count, total_len, safe_cap, impl_type, 0, 0, -1, initial_state, sizeof(initial_state));

    const char *op_name = "UNKNOWN";
    int is_valid = 1;
    char validation_msg[256] = "Heap operation completed successfully";
    int has_result = 0;
    int result_val = 0;
    int sorted_from = -1;

    switch ((heap_operation_type_t)operation_type) {
        case HEAP_OP_CREATE: {
            op_name = "CREATE";
            safe_count = 0;
            total_len = 0;
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}", "{}");
            snprintf(
                validation_msg,
                sizeof(validation_msg),
                "Initialized empty %s (capacity = %d)",
                impl_type == HEAP_IMPL_MIN ? "Min Heap" : "Max Heap",
                safe_cap
            );
            break;
        }

        case HEAP_OP_INSERT: {
            op_name = "INSERT";
            if (safe_count >= safe_cap) {
                is_valid = 0;
                snprintf(
                    validation_msg,
                    sizeof(validation_msg),
                    "Heap Overflow: capacity %d reached, cannot insert %d",
                    safe_cap,
                    value
                );
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"overflow\"}", "{}");
                break;
            }

            int idx = safe_count;
            arr[idx] = value;
            safe_count++;
            total_len = safe_count;
            tc.allocations++;

            char nid[32], pl_ins[128];
            snprintf(nid, sizeof(nid), "idx-%d", idx);
            snprintf(pl_ins, sizeof(pl_ins), "{\"index\":%d,\"value\":%d}", idx, value);
            trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_ins, "{}");

            int swaps = 0;
            while (idx > 0) {
                int parent = (idx - 1) / 2;
                tc.visits++;
                char pl_cmp[192];
                snprintf(
                    pl_cmp,
                    sizeof(pl_cmp),
                    "{\"parent_idx\":%d,\"parent_val\":%d,\"child_idx\":%d,\"child_val\":%d,\"phase\":\"heapify_up\"}",
                    parent,
                    arr[parent],
                    idx,
                    arr[idx]
                );
                trace_add_event(&tc, "COMPARE", nid, pl_cmp, "{}");

                if (!heap_better(impl_type, arr[idx], arr[parent])) {
                    break;
                }

                int tmp = arr[parent];
                arr[parent] = arr[idx];
                arr[idx] = tmp;
                swaps++;

                char pnid[32], pl_sw[192];
                snprintf(pnid, sizeof(pnid), "idx-%d", parent);
                snprintf(
                    pl_sw,
                    sizeof(pl_sw),
                    "{\"from_idx\":%d,\"to_idx\":%d,\"val_a\":%d,\"val_b\":%d,\"direction\":\"up\"}",
                    idx,
                    parent,
                    arr[parent],
                    arr[idx]
                );
                trace_add_event(&tc, "SWAP_NODES", pnid, pl_sw, "{}");
                idx = parent;
                snprintf(nid, sizeof(nid), "idx-%d", idx);
            }

            char pl_done[128];
            snprintf(pl_done, sizeof(pl_done), "{\"index\":%d,\"value\":%d,\"swaps\":%d}", idx, value, swaps);
            trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_done, "{}");
            snprintf(
                validation_msg,
                sizeof(validation_msg),
                "Inserted %d and sifted up (%d swap%s) -> settled at index %d",
                value,
                swaps,
                swaps == 1 ? "" : "s",
                idx
            );
            break;
        }

        case HEAP_OP_EXTRACT: {
            op_name = "EXTRACT";
            if (safe_count == 0) {
                is_valid = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Heap Underflow: cannot extract root from empty heap");
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                break;
            }

            has_result = 1;
            result_val = arr[0];
            tc.visits++;
            char pl_ext[128];
            snprintf(pl_ext, sizeof(pl_ext), "{\"root_value\":%d,\"last_idx\":%d,\"last_val\":%d}", result_val, safe_count - 1, arr[safe_count - 1]);
            trace_add_event(&tc, "EXTRACT_ROOT", "idx-0", pl_ext, "{}");

            if (safe_count == 1) {
                safe_count = 0;
                total_len = 0;
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"extracted\":true,\"empty\":true}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Extracted root %d; heap is now empty", result_val);
                break;
            }

            int last_idx = safe_count - 1;
            arr[0] = arr[last_idx];
            safe_count--;
            total_len = safe_count;

            char pl_mv[128];
            snprintf(pl_mv, sizeof(pl_mv), "{\"from_idx\":%d,\"to_idx\":0,\"val_a\":%d,\"val_b\":%d,\"direction\":\"promote_last\"}", last_idx, arr[0], result_val);
            trace_add_event(&tc, "SWAP_NODES", "idx-0", pl_mv, "{}");

            heapify_down_traced(arr, safe_count, 0, impl_type, &tc, 0);
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"extracted\"}", "{}");
            snprintf(
                validation_msg,
                sizeof(validation_msg),
                "Extracted %s root %d, moved last leaf to root, and heapified down",
                impl_type == HEAP_IMPL_MIN ? "min" : "max",
                result_val
            );
            break;
        }

        case HEAP_OP_PEEK: {
            op_name = "PEEK";
            if (safe_count == 0) {
                is_valid = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Heap Underflow: cannot peek empty heap");
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
            } else {
                has_result = 1;
                result_val = arr[0];
                tc.visits++;
                char pl[64];
                snprintf(pl, sizeof(pl), "{\"value\":%d,\"index\":0}", result_val);
                trace_add_event(&tc, "PEEK_VALUE", "idx-0", pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", "idx-0", pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Peeked %s root element: %d at index 0", impl_type == HEAP_IMPL_MIN ? "min" : "max", result_val);
            }
            break;
        }

        case HEAP_OP_BUILD: {
            op_name = "BUILD_HEAP";
            if (safe_count == 0) {
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"empty\":true}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Built empty heap (0 elements)");
                break;
            }
            for (int i = (safe_count / 2) - 1; i >= 0; i--) {
                heapify_down_traced(arr, safe_count, i, impl_type, &tc, 0);
            }
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"built\"}", "{}");
            snprintf(
                validation_msg,
                sizeof(validation_msg),
                "Bottom-up Build %s completed on %d elements in O(n) time (root = %d)",
                impl_type == HEAP_IMPL_MIN ? "Min Heap" : "Max Heap",
                safe_count,
                arr[0]
            );
            break;
        }

        case HEAP_OP_HEAPSORT: {
            op_name = "HEAPSORT";
            if (safe_count == 0) {
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"empty\":true}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Heap Sort on empty array: []");
                break;
            }
            // Phase 1: Bottom-up Build Heap
            for (int i = (safe_count / 2) - 1; i >= 0; i--) {
                heapify_down_traced(arr, safe_count, i, impl_type, &tc, 1);
            }
            // Phase 2: Repeated root extraction to sorted suffix
            int heap_len = safe_count;
            sorted_from = safe_count;
            while (heap_len > 1) {
                int root_val = arr[0];
                arr[0] = arr[heap_len - 1];
                arr[heap_len - 1] = root_val;
                heap_len--;
                sorted_from = heap_len;

                char nid[32], pl_ex[160];
                snprintf(nid, sizeof(nid), "idx-%d", heap_len);
                snprintf(
                    pl_ex,
                    sizeof(pl_ex),
                    "{\"from_idx\":0,\"to_idx\":%d,\"val_a\":%d,\"val_b\":%d,\"sorted_from\":%d,\"direction\":\"sort_extract\"}",
                    heap_len,
                    arr[heap_len],
                    arr[0],
                    sorted_from
                );
                trace_add_event(&tc, "SORTED_STEP", nid, pl_ex, "{}");
                heapify_down_traced(arr, heap_len, 0, impl_type, &tc, 1);
            }
            sorted_from = 0;
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"sorted\"}", "{}");
            snprintf(
                validation_msg,
                sizeof(validation_msg),
                "Heap Sort completed (%s order) across %d elements",
                impl_type == HEAP_IMPL_MIN ? "descending" : "ascending",
                safe_count
            );
            break;
        }

        case HEAP_OP_DISPLAY:
        default: {
            op_name = "DISPLAY";
            if (safe_count == 0) {
                trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
            } else {
                for (int i = 0; i < safe_count; i++) {
                    tc.visits++;
                    char nid[32], pl[64];
                    snprintf(nid, sizeof(nid), "idx-%d", i);
                    snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d}", i, arr[i]);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                }
            }
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
            snprintf(validation_msg, sizeof(validation_msg), "Inspected %d element(s) in %s level-order array", safe_count, impl_label(impl_type));
            break;
        }
    }

    char final_state[2048];
    int reported_size = (operation_type == HEAP_OP_HEAPSORT) ? 0 : safe_count;
    format_heap_state(
        arr,
        reported_size,
        total_len,
        safe_cap,
        impl_type,
        has_result,
        result_val,
        sorted_from,
        final_state,
        sizeof(final_state)
    );

    char *result_buffer = (char *)malloc(MAX_BUFFER_SIZE);
    if (!result_buffer) return NULL;

    char events_joined[MAX_BUFFER_SIZE - 8192] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) strncat(events_joined, ",", sizeof(events_joined) - strlen(events_joined) - 1);
        strncat(events_joined, tc.events[i], sizeof(events_joined) - strlen(events_joined) - 1);
    }
    strncat(events_joined, "]", sizeof(events_joined) - strlen(events_joined) - 1);

    int written = snprintf(
        result_buffer,
        MAX_BUFFER_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"heap-%s-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        impl_label(impl_type),
        op_name,
        tc.steps,
        op_name,
        initial_state,
        final_state,
        events_joined,
        is_valid ? "true" : "false",
        validation_msg,
        tc.visits,
        tc.allocations,
        tc.steps
    );

    if (written < 0 || written >= MAX_BUFFER_SIZE) {
        free(result_buffer);
        return NULL;
    }

    return result_buffer;
}
