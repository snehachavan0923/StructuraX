#include "hash_table.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define HASH_MIN_CAP STRUCTURAX_HASH_MIN_CAP
#define HASH_MAX_CAP STRUCTURAX_HASH_MAX_CAP
#define HASH_MAX_EVENTS 160
#define HASH_EVENT_LEN 640
#define HASH_BUF_SIZE 163840

typedef enum {
    SLOT_EMPTY = 0,
    SLOT_OCCUPIED = 1,
    SLOT_TOMBSTONE = 2
} slot_state_t;

typedef struct hash_chain_node {
    int key;
    int value;
    struct hash_chain_node *next;
} hash_chain_node_t;

typedef struct {
    slot_state_t state;
    int key;
    int value;
} hash_slot_t;

typedef struct {
    int impl;
    int capacity;
    int size;
    int tombstones;
    hash_slot_t slots[HASH_MAX_CAP];
    hash_chain_node_t *chains[HASH_MAX_CAP];
} hash_table_t;

typedef struct {
    char events[HASH_MAX_EVENTS][HASH_EVENT_LEN];
    int event_count;
    int visits;
    int allocations;
    int steps;
} hash_trace_t;

typedef struct {
    int has_meta;
    int key;
    int hash1;
    int hash2;
    int secondary_prime;
    int final_index;
    int probe_seq[HASH_MAX_CAP + 2];
    int probe_len;
    int collisions;
    int wrapped;
    int has_found;
    int found_val;
    char formula[96];
} hash_meta_t;

static void safe_cat(char *dst, size_t sz, const char *src) {
    if (!dst || !src || sz == 0) return;
    size_t cur = strlen(dst);
    if (cur + 1 >= sz) return;
    snprintf(dst + cur, sz - cur, "%s", src);
}

static void fmt_ints(const int *arr, int cnt, char *out, size_t sz) {
    snprintf(out, sz, "[");
    for (int i = 0; i < cnt; i++) {
        char tmp[24];
        snprintf(tmp, sizeof(tmp), "%s%d", i == 0 ? "" : ",", arr[i]);
        safe_cat(out, sz, tmp);
    }
    safe_cat(out, sz, "]");
}

static void trace_emit(
    hash_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json
) {
    if (!tc || tc->event_count >= HASH_MAX_EVENTS) return;
    tc->steps++;
    char nid_buf[64];
    if (node_id && node_id[0] != '\0') {
        snprintf(nid_buf, sizeof(nid_buf), "\"%s\"", node_id);
    } else {
        snprintf(nid_buf, sizeof(nid_buf), "null");
    }
    snprintf(
        tc->events[tc->event_count],
        HASH_EVENT_LEN,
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

static int clamp_cap(int cap) {
    if (cap < HASH_MIN_CAP) return 7;
    if (cap > HASH_MAX_CAP) return HASH_MAX_CAP;
    return cap;
}

static int clamp_impl(int impl) {
    if (impl < 0 || impl > HASH_IMPL_DOUBLE) return HASH_IMPL_LINEAR;
    return impl;
}

static const char *impl_name(int impl) {
    switch (impl) {
        case HASH_IMPL_CHAINING: return "chaining";
        case HASH_IMPL_LINEAR: return "linear_probing";
        case HASH_IMPL_QUADRATIC: return "quadratic_probing";
        case HASH_IMPL_DOUBLE:
        default: return "double_hashing";
    }
}

static int secondary_prime_for(int cap) {
    if (cap >= 19) return 17;
    if (cap >= 17) return 13;
    if (cap >= 13) return 11;
    if (cap >= 11) return 7;
    if (cap >= 7) return 5;
    return 3;
}

static int next_prime_capacity(int cap) {
    if (cap < 7) return 11;
    if (cap < 11) return 13;
    if (cap < 19) return 19;
    return 19;
}

static int pos_mod(int x, int m) {
    int r = x % m;
    return r < 0 ? r + m : r;
}

static int compute_h2(int key, int cap, int *out_prime) {
    int r = secondary_prime_for(cap);
    if (out_prime) *out_prime = r;
    int abs_k = key < 0 ? -key : key;
    return r - (abs_k % r);
}

static void ht_free_chains(hash_table_t *ht) {
    for (int i = 0; i < HASH_MAX_CAP; i++) {
        hash_chain_node_t *c = ht->chains[i];
        while (c) {
            hash_chain_node_t *nxt = c->next;
            free(c);
            c = nxt;
        }
        ht->chains[i] = NULL;
    }
}

static void ht_init(hash_table_t *ht, int impl, int cap) {
    memset(ht, 0, sizeof(*ht));
    ht->impl = clamp_impl(impl);
    ht->capacity = clamp_cap(cap);
}

static int ht_open_insert_raw(hash_table_t *ht, int key, int val) {
    int h1 = pos_mod(key, ht->capacity);
    int r = 0;
    int h2 = (ht->impl == HASH_IMPL_DOUBLE) ? compute_h2(key, ht->capacity, &r) : 1;
    int first_tomb = -1;
    for (int i = 0; i < ht->capacity; i++) {
        int idx;
        if (ht->impl == HASH_IMPL_LINEAR) {
            idx = pos_mod(h1 + i, ht->capacity);
        } else if (ht->impl == HASH_IMPL_QUADRATIC) {
            idx = pos_mod(h1 + i * i, ht->capacity);
        } else {
            idx = pos_mod(h1 + i * h2, ht->capacity);
        }
        if (ht->slots[idx].state == SLOT_OCCUPIED) {
            if (ht->slots[idx].key == key) return 0;
        } else if (ht->slots[idx].state == SLOT_TOMBSTONE) {
            if (first_tomb == -1) first_tomb = idx;
        } else {
            int dest = (first_tomb != -1) ? first_tomb : idx;
            if (ht->slots[dest].state == SLOT_TOMBSTONE) ht->tombstones--;
            ht->slots[dest].state = SLOT_OCCUPIED;
            ht->slots[dest].key = key;
            ht->slots[dest].value = val;
            ht->size++;
            return 1;
        }
    }
    if (first_tomb != -1) {
        ht->tombstones--;
        ht->slots[first_tomb].state = SLOT_OCCUPIED;
        ht->slots[first_tomb].key = key;
        ht->slots[first_tomb].value = val;
        ht->size++;
        return 1;
    }
    return 0;
}

static int ht_chain_insert_raw(hash_table_t *ht, int key, int val) {
    int h1 = pos_mod(key, ht->capacity);
    hash_chain_node_t *cur = ht->chains[h1];
    hash_chain_node_t *prev = NULL;
    while (cur) {
        if (cur->key == key) return 0;
        prev = cur;
        cur = cur->next;
    }
    hash_chain_node_t *node = (hash_chain_node_t *)malloc(sizeof(hash_chain_node_t));
    if (!node) return 0;
    node->key = key;
    node->value = val;
    node->next = NULL;
    if (prev) prev->next = node;
    else ht->chains[h1] = node;
    ht->size++;
    return 1;
}

static void ht_parse(
    hash_table_t *ht,
    const char *ser,
    const int *init_vals,
    int init_cnt,
    int req_impl,
    int req_cap
) {
    ht_init(ht, req_impl, req_cap);
    if (ser && ser[0] != '\0') {
        char buf[4096];
        snprintf(buf, sizeof(buf), "%s", ser);
        char *tok = strtok(buf, ";");
        while (tok) {
            if (strncmp(tok, "M=", 2) == 0) {
                ht->impl = clamp_impl(atoi(tok + 2));
            } else if (strncmp(tok, "C=", 2) == 0) {
                ht->capacity = clamp_cap(atoi(tok + 2));
            } else if (strncmp(tok, "S=", 2) == 0) {
                const char *p = tok + 2;
                int slot_idx = 0;
                while (*p != '\0' && slot_idx < ht->capacity) {
                    if (*p == 'E') {
                        ht->slots[slot_idx].state = SLOT_EMPTY;
                        p++;
                    } else if (*p == 'T') {
                        ht->slots[slot_idx].state = SLOT_TOMBSTONE;
                        ht->tombstones++;
                        p++;
                    } else if (*p == 'O') {
                        int k = 0, v = 0, adv = 0;
                        if (sscanf(p, "O:%d:%d%n", &k, &v, &adv) >= 2 && adv > 0) {
                            ht->slots[slot_idx].state = SLOT_OCCUPIED;
                            ht->slots[slot_idx].key = k;
                            ht->slots[slot_idx].value = v;
                            ht->size++;
                            p += adv;
                        } else {
                            break;
                        }
                    } else {
                        break;
                    }
                    slot_idx++;
                    if (*p == ',') p++;
                }
            } else if (strncmp(tok, "B=", 2) == 0) {
                const char *p = tok + 2;
                while (*p != '\0') {
                    int b_idx = -1, adv = 0;
                    if (sscanf(p, "%d~%n", &b_idx, &adv) == 1 && adv > 0) {
                        p += adv;
                        if (b_idx >= 0 && b_idx < ht->capacity) {
                            hash_chain_node_t *tail = NULL;
                            while (*p != '\0' && *p != '|') {
                                int k = 0, v = 0, nadv = 0;
                                if (sscanf(p, "%d:%d%n", &k, &v, &nadv) >= 2 && nadv > 0) {
                                    hash_chain_node_t *nd =
                                        (hash_chain_node_t *)malloc(sizeof(hash_chain_node_t));
                                    if (nd) {
                                        nd->key = k;
                                        nd->value = v;
                                        nd->next = NULL;
                                        if (tail) tail->next = nd;
                                        else ht->chains[b_idx] = nd;
                                        tail = nd;
                                        ht->size++;
                                    }
                                    p += nadv;
                                } else {
                                    break;
                                }
                                if (*p == '+') p++;
                            }
                        } else {
                            while (*p != '\0' && *p != '|') p++;
                        }
                        if (*p == '|') p++;
                    } else {
                        break;
                    }
                }
            }
            tok = strtok(NULL, ";");
        }
        return;
    }

    if (init_vals && init_cnt > 0) {
        for (int i = 0; i < init_cnt; i++) {
            int k = init_vals[i];
            if (ht->impl == HASH_IMPL_CHAINING) {
                ht_chain_insert_raw(ht, k, k);
            } else {
                ht_open_insert_raw(ht, k, k);
            }
        }
    }
}

static void ht_serialize(const hash_table_t *ht, char *out, size_t sz) {
    snprintf(out, sz, "M=%d;C=%d;", ht->impl, ht->capacity);
    if (ht->impl == HASH_IMPL_CHAINING) {
        safe_cat(out, sz, "B=");
        int first_b = 1;
        for (int i = 0; i < ht->capacity; i++) {
            const hash_chain_node_t *c = ht->chains[i];
            if (!c) continue;
            char hdr[24];
            snprintf(hdr, sizeof(hdr), "%s%d~", first_b ? "" : "|", i);
            safe_cat(out, sz, hdr);
            first_b = 0;
            int first_n = 1;
            while (c) {
                char pair[40];
                snprintf(pair, sizeof(pair), "%s%d:%d", first_n ? "" : "+", c->key, c->value);
                safe_cat(out, sz, pair);
                first_n = 0;
                c = c->next;
            }
        }
    } else {
        safe_cat(out, sz, "S=");
        for (int i = 0; i < ht->capacity; i++) {
            if (i > 0) safe_cat(out, sz, ",");
            if (ht->slots[i].state == SLOT_EMPTY) {
                safe_cat(out, sz, "E");
            } else if (ht->slots[i].state == SLOT_TOMBSTONE) {
                safe_cat(out, sz, "T");
            } else {
                char ent[40];
                snprintf(ent, sizeof(ent), "O:%d:%d", ht->slots[i].key, ht->slots[i].value);
                safe_cat(out, sz, ent);
            }
        }
    }
}

static void format_hash_state(
    const hash_table_t *ht,
    const hash_meta_t *meta,
    char *out,
    size_t sz
) {
    char ser[4096];
    ht_serialize(ht, ser, sizeof(ser));

    int keys[HASH_MAX_CAP * 4];
    int kcnt = 0;
    char buckets_json[12288] = "[";
    for (int i = 0; i < ht->capacity; i++) {
        if (i > 0) safe_cat(buckets_json, sizeof(buckets_json), ",");
        if (ht->impl == HASH_IMPL_CHAINING) {
            const hash_chain_node_t *c = ht->chains[i];
            char chain_arr[1024] = "[";
            int first = 1;
            int lead_k = 0;
            int lead_v = 0;
            int has_lead = 0;
            while (c) {
                if (!has_lead) {
                    lead_k = c->key;
                    lead_v = c->value;
                    has_lead = 1;
                }
                if (kcnt < HASH_MAX_CAP * 4) keys[kcnt++] = c->key;
                char node_json[64];
                snprintf(
                    node_json,
                    sizeof(node_json),
                    "%s{\"key\":%d,\"value\":%d}",
                    first ? "" : ",",
                    c->key,
                    c->value
                );
                safe_cat(chain_arr, sizeof(chain_arr), node_json);
                first = 0;
                c = c->next;
            }
            safe_cat(chain_arr, sizeof(chain_arr), "]");
            char bentry[1280];
            if (has_lead) {
                snprintf(
                    bentry,
                    sizeof(bentry),
                    "{\"index\":%d,\"state\":\"occupied\",\"key\":%d,\"value\":%d,\"chain\":%s}",
                    i,
                    lead_k,
                    lead_v,
                    chain_arr
                );
            } else {
                snprintf(
                    bentry,
                    sizeof(bentry),
                    "{\"index\":%d,\"state\":\"empty\",\"key\":null,\"value\":null,\"chain\":[]}",
                    i
                );
            }
            safe_cat(buckets_json, sizeof(buckets_json), bentry);
        } else {
            const char *st = ht->slots[i].state == SLOT_OCCUPIED
                ? "occupied"
                : (ht->slots[i].state == SLOT_TOMBSTONE ? "tombstone" : "empty");
            char bentry[256];
            if (ht->slots[i].state == SLOT_OCCUPIED) {
                if (kcnt < HASH_MAX_CAP * 4) keys[kcnt++] = ht->slots[i].key;
                snprintf(
                    bentry,
                    sizeof(bentry),
                    "{\"index\":%d,\"state\":\"%s\",\"key\":%d,\"value\":%d,\"chain\":[]}",
                    i,
                    st,
                    ht->slots[i].key,
                    ht->slots[i].value
                );
            } else {
                snprintf(
                    bentry,
                    sizeof(bentry),
                    "{\"index\":%d,\"state\":\"%s\",\"key\":null,\"value\":null,\"chain\":[]}",
                    i,
                    st
                );
            }
            safe_cat(buckets_json, sizeof(buckets_json), bentry);
        }
    }
    safe_cat(buckets_json, sizeof(buckets_json), "]");

    char nodes_json[512];
    fmt_ints(keys, kcnt, nodes_json, sizeof(nodes_json));

    double lf = ht->capacity > 0 ? ((double)ht->size / (double)ht->capacity) : 0.0;

    char extra[1024] = "";
    if (meta && meta->has_found) {
        char fb[48];
        snprintf(fb, sizeof(fb), ",\"found\":%s", meta->found_val ? "true" : "false");
        safe_cat(extra, sizeof(extra), fb);
    }
    if (meta && meta->has_meta) {
        char pseq[192], mb[512];
        fmt_ints(meta->probe_seq, meta->probe_len, pseq, sizeof(pseq));
        snprintf(
            mb,
            sizeof(mb),
            ",\"hash_meta\":{\"key\":%d,\"hash1\":%d,\"hash2\":%d,\"secondary_prime\":%d,"
            "\"final_index\":%d,\"probe_sequence\":%s,\"collisions\":%d,\"wrapped\":%s,"
            "\"formula\":\"%s\"}",
            meta->key,
            meta->hash1,
            meta->hash2,
            meta->secondary_prime,
            meta->final_index,
            pseq,
            meta->collisions,
            meta->wrapped ? "true" : "false",
            meta->formula
        );
        safe_cat(extra, sizeof(extra), mb);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"%s\",\"capacity\":%d,\"size\":%d,\"tombstones\":%d,"
        "\"load_factor\":%.2f,\"serialized\":\"%s\",\"nodes\":%s,\"buckets\":%s%s}",
        impl_name(ht->impl),
        ht->capacity,
        ht->size,
        ht->tombstones,
        lf,
        ser,
        nodes_json,
        buckets_json,
        extra
    );
}

static void emit_hash_compute(
    const hash_table_t *ht,
    int key,
    hash_trace_t *tc,
    hash_meta_t *meta
) {
    int h1 = pos_mod(key, ht->capacity);
    int r = secondary_prime_for(ht->capacity);
    int h2 = (ht->impl == HASH_IMPL_DOUBLE) ? compute_h2(key, ht->capacity, &r) : 0;

    meta->has_meta = 1;
    meta->key = key;
    meta->hash1 = h1;
    meta->hash2 = h2;
    meta->secondary_prime = r;
    meta->final_index = -1;
    meta->probe_len = 0;
    meta->collisions = 0;
    meta->wrapped = 0;

    if (ht->impl == HASH_IMPL_CHAINING) {
        snprintf(meta->formula, sizeof(meta->formula), "h(%d) = %d %% %d = %d", key, key, ht->capacity, h1);
    } else if (ht->impl == HASH_IMPL_LINEAR) {
        snprintf(meta->formula, sizeof(meta->formula), "(h1(%d) + i) %% %d", key, ht->capacity);
    } else if (ht->impl == HASH_IMPL_QUADRATIC) {
        snprintf(meta->formula, sizeof(meta->formula), "(h1(%d) + i^2) %% %d", key, ht->capacity);
    } else {
        snprintf(
            meta->formula,
            sizeof(meta->formula),
            "(h1=%d + i * h2=%d) %% %d (R=%d)",
            h1,
            h2,
            ht->capacity,
            r
        );
    }

    char nid[32], pl[256];
    snprintf(nid, sizeof(nid), "slot-%d", h1);
    snprintf(
        pl,
        sizeof(pl),
        "{\"key\":%d,\"hash1\":%d,\"hash2\":%d,\"secondary_prime\":%d,\"capacity\":%d,\"formula\":\"%s\"}",
        key,
        h1,
        h2,
        r,
        ht->capacity,
        meta->formula
    );
    trace_emit(tc, "HASH_COMPUTE", nid, pl);
}

static int probe_index_at(const hash_table_t *ht, int h1, int h2, int step) {
    if (ht->impl == HASH_IMPL_LINEAR) return pos_mod(h1 + step, ht->capacity);
    if (ht->impl == HASH_IMPL_QUADRATIC) return pos_mod(h1 + step * step, ht->capacity);
    return pos_mod(h1 + step * h2, ht->capacity);
}

STRUCTURAX_API char *structurax_hash_execute(
    const int *initial_values,
    int initial_count,
    const char *serialized_state,
    int impl_type,
    int capacity,
    int operation_type,
    int key,
    int value
) {
    hash_table_t ht;
    ht_parse(&ht, serialized_state, initial_values, initial_count, impl_type, capacity);

    hash_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    hash_meta_t meta;
    memset(&meta, 0, sizeof(meta));

    char initial_state[20480];
    char final_state[20480];
    format_hash_state(&ht, NULL, initial_state, sizeof(initial_state));

    int is_valid = 1;
    const char *op_name = "CREATE";
    char msg[256] = "Hash operation completed";
    int eff_val = value;

    switch ((hash_op_t)operation_type) {
        case HASH_OP_CREATE:
            op_name = "CREATE";
            ht_free_chains(&ht);
            ht_init(&ht, impl_type, capacity);
            if (initial_values && initial_count > 0) {
                for (int i = 0; i < initial_count; i++) {
                    int k = initial_values[i];
                    if (ht.impl == HASH_IMPL_CHAINING) ht_chain_insert_raw(&ht, k, k);
                    else ht_open_insert_raw(&ht, k, k);
                }
            }
            trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}");
            snprintf(
                msg,
                sizeof(msg),
                "Initialized %s table (capacity=%d, entries=%d)",
                impl_name(ht.impl),
                ht.capacity,
                ht.size
            );
            break;

        case HASH_OP_INSERT: {
            op_name = "INSERT";
            emit_hash_compute(&ht, key, &tc, &meta);
            int h1 = meta.hash1;

            if (ht.impl == HASH_IMPL_CHAINING) {
                meta.probe_seq[meta.probe_len++] = h1;
                hash_chain_node_t *cur = ht.chains[h1];
                hash_chain_node_t *prev = NULL;
                int pos = 0;
                int dup = 0;

                if (cur) {
                    meta.collisions = 1;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "slot-%d", h1);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"key\":%d,\"index\":%d,\"occupied_key\":%d,\"probe_step\":0}",
                        key,
                        h1,
                        cur->key
                    );
                    trace_emit(&tc, "COLLISION", nid, pl);
                }

                while (cur) {
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "chain-%d-%d", h1, pos);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"bucket\":%d,\"key\":%d,\"target\":%d,\"chain_pos\":%d}",
                        h1,
                        cur->key,
                        key,
                        pos
                    );
                    trace_emit(&tc, "VISIT_CHAIN_NODE", nid, pl);
                    if (cur->key == key) {
                        dup = 1;
                        break;
                    }
                    prev = cur;
                    cur = cur->next;
                    pos++;
                }

                if (dup) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}");
                    snprintf(msg, sizeof(msg), "Duplicate key %d already exists in bucket %d", key, h1);
                } else {
                    hash_chain_node_t *nd = (hash_chain_node_t *)malloc(sizeof(hash_chain_node_t));
                    if (!nd) {
                        is_valid = 0;
                        trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"oom\"}");
                        snprintf(msg, sizeof(msg), "Allocation failure");
                    } else {
                        nd->key = key;
                        nd->value = eff_val;
                        nd->next = NULL;
                        if (prev) prev->next = nd;
                        else ht.chains[h1] = nd;
                        ht.size++;
                        tc.allocations++;
                        meta.final_index = h1;
                        char nid[32], pl[128];
                        snprintf(nid, sizeof(nid), "chain-%d-%d", h1, pos);
                        snprintf(
                            pl,
                            sizeof(pl),
                            "{\"bucket\":%d,\"key\":%d,\"value\":%d,\"chain_pos\":%d}",
                            h1,
                            key,
                            eff_val,
                            pos
                        );
                        trace_emit(&tc, "ALLOCATE_CHAIN_NODE", nid, pl);
                        trace_emit(&tc, "OPERATION_COMPLETE", nid, pl);
                        if (meta.collisions) {
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Collision at bucket %d: appended key %d (val=%d) to chain[%d]",
                                h1,
                                key,
                                eff_val,
                                pos
                            );
                        } else {
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Inserted key %d (val=%d) directly into bucket %d",
                                key,
                                eff_val,
                                h1
                            );
                        }
                    }
                }
            } else {
                int first_tomb = -1;
                int inserted = 0;
                int dup = 0;

                for (int i = 0; i < ht.capacity; i++) {
                    int idx = probe_index_at(&ht, h1, meta.hash2, i);
                    int wrapped = (i > 0 && idx < h1) ? 1 : 0;
                    if (wrapped) meta.wrapped = 1;
                    if (meta.probe_len < HASH_MAX_CAP) meta.probe_seq[meta.probe_len++] = idx;

                    char nid[32];
                    snprintf(nid, sizeof(nid), "slot-%d", idx);

                    if (ht.slots[idx].state == SLOT_OCCUPIED) {
                        tc.visits++;
                        if (ht.slots[idx].key == key) {
                            dup = 1;
                            break;
                        }
                        meta.collisions++;
                        char cpl[160], ppl[192];
                        snprintf(
                            cpl,
                            sizeof(cpl),
                            "{\"key\":%d,\"index\":%d,\"occupied_key\":%d,\"probe_step\":%d}",
                            key,
                            idx,
                            ht.slots[idx].key,
                            i
                        );
                        trace_emit(&tc, "COLLISION", nid, cpl);
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"occupied\",\"stored_key\":%d,\"wrapped\":%s}",
                            idx,
                            i,
                            ht.slots[idx].key,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                    } else if (ht.slots[idx].state == SLOT_TOMBSTONE) {
                        tc.visits++;
                        if (first_tomb == -1) first_tomb = idx;
                        char ppl[192];
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"tombstone\",\"wrapped\":%s}",
                            idx,
                            i,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                    } else {
                        int dest = (first_tomb != -1) ? first_tomb : idx;
                        int reused_tomb = (first_tomb != -1);
                        if (reused_tomb) ht.tombstones--;
                        ht.slots[dest].state = SLOT_OCCUPIED;
                        ht.slots[dest].key = key;
                        ht.slots[dest].value = eff_val;
                        ht.size++;
                        tc.allocations++;
                        meta.final_index = dest;
                        char dnid[32], ipl[160];
                        snprintf(dnid, sizeof(dnid), "slot-%d", dest);
                        snprintf(
                            ipl,
                            sizeof(ipl),
                            "{\"index\":%d,\"key\":%d,\"value\":%d,\"from_tombstone\":%s}",
                            dest,
                            key,
                            eff_val,
                            reused_tomb ? "true" : "false"
                        );
                        trace_emit(&tc, "INSERT_SLOT", dnid, ipl);
                        trace_emit(&tc, "OPERATION_COMPLETE", dnid, ipl);
                        inserted = 1;
                        if (reused_tomb) {
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Inserted key %d into reused TOMBSTONE slot %d (%d collision(s))",
                                key,
                                dest,
                                meta.collisions
                            );
                        } else if (meta.collisions > 0) {
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Resolved %d collision(s) via probing -> inserted key %d at slot %d",
                                meta.collisions,
                                key,
                                dest
                            );
                        } else {
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Inserted key %d cleanly at slot %d (no collision)",
                                key,
                                dest
                            );
                        }
                        break;
                    }
                }

                if (dup) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}");
                    snprintf(msg, sizeof(msg), "Duplicate key %d already exists in table", key);
                } else if (!inserted && first_tomb != -1) {
                    ht.tombstones--;
                    ht.slots[first_tomb].state = SLOT_OCCUPIED;
                    ht.slots[first_tomb].key = key;
                    ht.slots[first_tomb].value = eff_val;
                    ht.size++;
                    tc.allocations++;
                    meta.final_index = first_tomb;
                    char dnid[32], ipl[160];
                    snprintf(dnid, sizeof(dnid), "slot-%d", first_tomb);
                    snprintf(
                        ipl,
                        sizeof(ipl),
                        "{\"index\":%d,\"key\":%d,\"value\":%d,\"from_tombstone\":true}",
                        first_tomb,
                        key,
                        eff_val
                    );
                    trace_emit(&tc, "INSERT_SLOT", dnid, ipl);
                    trace_emit(&tc, "OPERATION_COMPLETE", dnid, ipl);
                    snprintf(
                        msg,
                        sizeof(msg),
                        "Inserted key %d into recycled TOMBSTONE slot %d",
                        key,
                        first_tomb
                    );
                } else if (!inserted) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"table_full\"}");
                    snprintf(
                        msg,
                        sizeof(msg),
                        "Hash Table Full / No open probe slot reachable for key %d (capacity=%d)",
                        key,
                        ht.capacity
                    );
                }
            }
            break;
        }

        case HASH_OP_SEARCH: {
            op_name = "SEARCH";
            meta.has_found = 1;
            meta.found_val = 0;
            emit_hash_compute(&ht, key, &tc, &meta);
            int h1 = meta.hash1;

            if (ht.size == 0) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_table\"}");
                snprintf(msg, sizeof(msg), "Key %d not found: hash table is empty", key);
                break;
            }

            if (ht.impl == HASH_IMPL_CHAINING) {
                meta.probe_seq[meta.probe_len++] = h1;
                hash_chain_node_t *cur = ht.chains[h1];
                int pos = 0;
                while (cur) {
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "chain-%d-%d", h1, pos);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"bucket\":%d,\"key\":%d,\"target\":%d,\"chain_pos\":%d}",
                        h1,
                        cur->key,
                        key,
                        pos
                    );
                    trace_emit(&tc, "VISIT_CHAIN_NODE", nid, pl);
                    if (cur->key == key) {
                        meta.found_val = 1;
                        meta.final_index = h1;
                        trace_emit(&tc, "OPERATION_COMPLETE", nid, "{\"found\":true}");
                        snprintf(msg, sizeof(msg), "Found key %d (val=%d) in bucket %d chain[%d]", key, cur->value, h1, pos);
                        break;
                    }
                    cur = cur->next;
                    pos++;
                }
                if (!meta.found_val) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"found\":false}");
                    snprintf(msg, sizeof(msg), "Key %d missing after checking bucket %d (%d chain node(s))", key, h1, pos);
                }
            } else {
                for (int i = 0; i < ht.capacity; i++) {
                    int idx = probe_index_at(&ht, h1, meta.hash2, i);
                    int wrapped = (i > 0 && idx < h1) ? 1 : 0;
                    if (wrapped) meta.wrapped = 1;
                    if (meta.probe_len < HASH_MAX_CAP) meta.probe_seq[meta.probe_len++] = idx;

                    char nid[32], ppl[192];
                    snprintf(nid, sizeof(nid), "slot-%d", idx);
                    tc.visits++;

                    if (ht.slots[idx].state == SLOT_EMPTY) {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"empty\",\"wrapped\":%s}",
                            idx,
                            i,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                        break;
                    } else if (ht.slots[idx].state == SLOT_TOMBSTONE) {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"tombstone\",\"wrapped\":%s}",
                            idx,
                            i,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                    } else {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"occupied\",\"stored_key\":%d,\"wrapped\":%s}",
                            idx,
                            i,
                            ht.slots[idx].key,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                        if (ht.slots[idx].key == key) {
                            meta.found_val = 1;
                            meta.final_index = idx;
                            trace_emit(&tc, "OPERATION_COMPLETE", nid, "{\"found\":true}");
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Found key %d (val=%d) at slot %d after %d probe(s)",
                                key,
                                ht.slots[idx].value,
                                idx,
                                i + 1
                            );
                            break;
                        }
                        meta.collisions++;
                    }
                }
                if (!meta.found_val) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"found\":false}");
                    snprintf(msg, sizeof(msg), "Key %d not found after %d probe step(s)", key, meta.probe_len);
                }
            }
            break;
        }

        case HASH_OP_DELETE: {
            op_name = "DELETE";
            if (ht.size == 0) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_table\"}");
                snprintf(msg, sizeof(msg), "Cannot delete %d: hash table is empty", key);
                break;
            }
            emit_hash_compute(&ht, key, &tc, &meta);
            int h1 = meta.hash1;

            if (ht.impl == HASH_IMPL_CHAINING) {
                meta.probe_seq[meta.probe_len++] = h1;
                hash_chain_node_t *cur = ht.chains[h1];
                hash_chain_node_t *prev = NULL;
                int pos = 0;
                int removed = 0;
                while (cur) {
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "chain-%d-%d", h1, pos);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"bucket\":%d,\"key\":%d,\"target\":%d,\"chain_pos\":%d}",
                        h1,
                        cur->key,
                        key,
                        pos
                    );
                    trace_emit(&tc, "VISIT_CHAIN_NODE", nid, pl);
                    if (cur->key == key) {
                        if (prev) prev->next = cur->next;
                        else ht.chains[h1] = cur->next;
                        free(cur);
                        ht.size--;
                        removed = 1;
                        meta.final_index = h1;
                        trace_emit(&tc, "UNLINK_CHAIN_NODE", nid, pl);
                        trace_emit(&tc, "OPERATION_COMPLETE", nid, "{\"deleted\":true}");
                        snprintf(msg, sizeof(msg), "Deleted key %d from bucket %d chain[%d]", key, h1, pos);
                        break;
                    }
                    prev = cur;
                    cur = cur->next;
                    pos++;
                }
                if (!removed) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                    snprintf(msg, sizeof(msg), "Cannot delete %d: key not found in bucket %d", key, h1);
                }
            } else {
                int removed = 0;
                for (int i = 0; i < ht.capacity; i++) {
                    int idx = probe_index_at(&ht, h1, meta.hash2, i);
                    int wrapped = (i > 0 && idx < h1) ? 1 : 0;
                    if (wrapped) meta.wrapped = 1;
                    if (meta.probe_len < HASH_MAX_CAP) meta.probe_seq[meta.probe_len++] = idx;

                    char nid[32], ppl[192];
                    snprintf(nid, sizeof(nid), "slot-%d", idx);
                    tc.visits++;

                    if (ht.slots[idx].state == SLOT_EMPTY) {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"empty\",\"wrapped\":%s}",
                            idx,
                            i,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                        break;
                    } else if (ht.slots[idx].state == SLOT_TOMBSTONE) {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"tombstone\",\"wrapped\":%s}",
                            idx,
                            i,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                    } else {
                        snprintf(
                            ppl,
                            sizeof(ppl),
                            "{\"index\":%d,\"probe_step\":%d,\"slot_state\":\"occupied\",\"stored_key\":%d,\"wrapped\":%s}",
                            idx,
                            i,
                            ht.slots[idx].key,
                            wrapped ? "true" : "false"
                        );
                        trace_emit(&tc, "PROBE_STEP", nid, ppl);
                        if (ht.slots[idx].key == key) {
                            ht.slots[idx].state = SLOT_TOMBSTONE;
                            ht.size--;
                            ht.tombstones++;
                            removed = 1;
                            meta.final_index = idx;
                            char mpl[128];
                            snprintf(mpl, sizeof(mpl), "{\"index\":%d,\"deleted_key\":%d}", idx, key);
                            trace_emit(&tc, "MARK_TOMBSTONE", nid, mpl);
                            trace_emit(&tc, "OPERATION_COMPLETE", nid, mpl);
                            snprintf(
                                msg,
                                sizeof(msg),
                                "Deleted key %d at slot %d and marked TOMBSTONE to preserve probe chains",
                                key,
                                idx
                            );
                            break;
                        }
                        meta.collisions++;
                    }
                }
                if (!removed) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                    snprintf(msg, sizeof(msg), "Cannot delete %d: key missing from probe sequence", key);
                }
            }
            break;
        }

        case HASH_OP_REHASH:
        default: {
            op_name = "REHASH";
            int old_cap = ht.capacity;
            int new_cap = next_prime_capacity(old_cap);
            int saved_k[HASH_MAX_CAP * 4];
            int saved_v[HASH_MAX_CAP * 4];
            int saved_old_idx[HASH_MAX_CAP * 4];
            int scnt = 0;

            if (ht.impl == HASH_IMPL_CHAINING) {
                for (int i = 0; i < old_cap; i++) {
                    const hash_chain_node_t *c = ht.chains[i];
                    while (c && scnt < HASH_MAX_CAP * 4) {
                        saved_k[scnt] = c->key;
                        saved_v[scnt] = c->value;
                        saved_old_idx[scnt] = i;
                        scnt++;
                        c = c->next;
                    }
                }
                ht_free_chains(&ht);
            } else {
                for (int i = 0; i < old_cap; i++) {
                    if (ht.slots[i].state == SLOT_OCCUPIED && scnt < HASH_MAX_CAP * 4) {
                        saved_k[scnt] = ht.slots[i].key;
                        saved_v[scnt] = ht.slots[i].value;
                        saved_old_idx[scnt] = i;
                        scnt++;
                    }
                }
            }

            int saved_impl = ht.impl;
            ht_init(&ht, saved_impl, new_cap);

            for (int i = 0; i < scnt; i++) {
                int new_idx = pos_mod(saved_k[i], ht.capacity);
                if (ht.impl == HASH_IMPL_CHAINING) {
                    ht_chain_insert_raw(&ht, saved_k[i], saved_v[i]);
                } else {
                    int r = 0;
                    int h2 = (ht.impl == HASH_IMPL_DOUBLE) ? compute_h2(saved_k[i], ht.capacity, &r) : 1;
                    for (int p = 0; p < ht.capacity; p++) {
                        int cand = probe_index_at(&ht, new_idx, h2, p);
                        if (ht.slots[cand].state == SLOT_EMPTY) {
                            ht.slots[cand].state = SLOT_OCCUPIED;
                            ht.slots[cand].key = saved_k[i];
                            ht.slots[cand].value = saved_v[i];
                            ht.size++;
                            new_idx = cand;
                            break;
                        }
                    }
                }
                tc.allocations++;
                char nid[32], pl[160];
                snprintf(nid, sizeof(nid), "slot-%d", new_idx);
                snprintf(
                    pl,
                    sizeof(pl),
                    "{\"key\":%d,\"value\":%d,\"old_index\":%d,\"new_index\":%d,\"new_capacity\":%d}",
                    saved_k[i],
                    saved_v[i],
                    saved_old_idx[i],
                    new_idx,
                    new_cap
                );
                trace_emit(&tc, "REHASH_MOVE", nid, pl);
            }
            trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"rehashed\"}");
            snprintf(
                msg,
                sizeof(msg),
                "Resized %d -> %d, cleared tombstones, and rehashed %d entries (load factor %.2f)",
                old_cap,
                new_cap,
                scnt,
                (double)ht.size / (double)ht.capacity
            );
            break;
        }
    }

    format_hash_state(&ht, &meta, final_state, sizeof(final_state));
    ht_free_chains(&ht);

    char *result_buf = (char *)malloc(HASH_BUF_SIZE);
    if (!result_buf) return NULL;

    char events_joined[HASH_BUF_SIZE - 52000] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) safe_cat(events_joined, sizeof(events_joined), ",");
        safe_cat(events_joined, sizeof(events_joined), tc.events[i]);
    }
    safe_cat(events_joined, sizeof(events_joined), "]");

    int written = snprintf(
        result_buf,
        HASH_BUF_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"hash-%s-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        impl_name(ht.impl),
        op_name,
        tc.steps,
        op_name,
        initial_state,
        final_state,
        events_joined,
        is_valid ? "true" : "false",
        msg,
        tc.visits,
        tc.allocations,
        tc.steps
    );

    if (written < 0 || written >= HASH_BUF_SIZE) {
        free(result_buf);
        return NULL;
    }

    return result_buf;
}
