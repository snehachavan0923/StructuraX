#include "advanced_trees.h"
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_BUFFER_SIZE 131072
#define MAX_EVENTS 160
#define MAX_KEYS_CAP 8
#define MAX_SER_KEYS 64

typedef struct {
    char events[MAX_EVENTS][512];
    int event_count;
    int visits;
    int allocations;
    int steps;
} adv_trace_t;

static void trace_add(
    adv_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json
) {
    if (tc->event_count >= MAX_EVENTS) return;
    tc->steps++;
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

static void fmt_int_arr(const int *arr, int count, char *out, size_t sz) {
    snprintf(out, sz, "[");
    for (int i = 0; i < count; i++) {
        char tmp[32];
        snprintf(tmp, sizeof(tmp), "%s%d", i == 0 ? "" : ",", arr[i]);
        strncat(out, tmp, sz - strlen(out) - 1);
    }
    strncat(out, "]", sz - strlen(out) - 1);
}

/* =========================================================================
 * A. AVL TREE IMPLEMENTATION
 * ========================================================================= */
typedef struct avl_node {
    int key;
    int height;
    struct avl_node *left;
    struct avl_node *right;
} avl_node_t;

static int avl_h(const avl_node_t *n) {
    return n ? n->height : 0;
}

static int avl_bf(const avl_node_t *n) {
    return n ? (avl_h(n->left) - avl_h(n->right)) : 0;
}

static void avl_upd(avl_node_t *n) {
    if (!n) return;
    int lh = avl_h(n->left);
    int rh = avl_h(n->right);
    n->height = (lh > rh ? lh : rh) + 1;
}

static avl_node_t *avl_new(int key) {
    avl_node_t *n = (avl_node_t *)malloc(sizeof(avl_node_t));
    if (!n) return NULL;
    n->key = key;
    n->height = 1;
    n->left = NULL;
    n->right = NULL;
    return n;
}

static void avl_free(avl_node_t *n) {
    if (!n) return;
    avl_free(n->left);
    avl_free(n->right);
    free(n);
}

static void avl_collect_inorder(const avl_node_t *n, int *arr, int *idx) {
    if (!n || *idx >= MAX_SER_KEYS) return;
    avl_collect_inorder(n->left, arr, idx);
    if (*idx < MAX_SER_KEYS) arr[(*idx)++] = n->key;
    avl_collect_inorder(n->right, arr, idx);
}

static void avl_serialize_paren(const avl_node_t *n, char *out, size_t sz) {
    if (!n) {
        strncat(out, "_", sz - strlen(out) - 1);
        return;
    }
    char buf[32];
    snprintf(buf, sizeof(buf), "%d(", n->key);
    strncat(out, buf, sz - strlen(out) - 1);
    avl_serialize_paren(n->left, out, sz);
    strncat(out, ",", sz - strlen(out) - 1);
    avl_serialize_paren(n->right, out, sz);
    strncat(out, ")", sz - strlen(out) - 1);
}

static avl_node_t *avl_parse_paren(const char **p) {
    if (**p == '\0') return NULL;
    if (**p == '_') {
        (*p)++;
        return NULL;
    }
    char *end = NULL;
    long val = strtol(*p, &end, 10);
    if (end == *p) return NULL;
    *p = end;
    avl_node_t *n = avl_new((int)val);
    if (!n) return NULL;
    if (**p == '(') {
        (*p)++;
        n->left = avl_parse_paren(p);
        if (**p == ',') (*p)++;
        n->right = avl_parse_paren(p);
        if (**p == ')') (*p)++;
    }
    avl_upd(n);
    return n;
}

static void avl_append_nodes_json(
    const avl_node_t *n,
    int depth,
    int array_index,
    char *out,
    size_t sz,
    int *first
) {
    if (!n) return;
    char lbuf[32], rbuf[32], entry[256];
    if (n->left) snprintf(lbuf, sizeof(lbuf), "\"node-%d\"", n->left->key);
    else snprintf(lbuf, sizeof(lbuf), "null");
    if (n->right) snprintf(rbuf, sizeof(rbuf), "\"node-%d\"", n->right->key);
    else snprintf(rbuf, sizeof(rbuf), "null");

    snprintf(
        entry,
        sizeof(entry),
        "%s{\"id\":\"node-%d\",\"value\":%d,\"left_id\":%s,\"right_id\":%s,"
        "\"depth\":%d,\"array_index\":%d,\"height\":%d,\"balance_factor\":%d}",
        *first ? "" : ",",
        n->key,
        n->key,
        lbuf,
        rbuf,
        depth,
        array_index,
        n->height,
        avl_bf(n)
    );
    *first = 0;
    strncat(out, entry, sz - strlen(out) - 1);
    avl_append_nodes_json(n->left, depth + 1, array_index * 2 + 1, out, sz, first);
    avl_append_nodes_json(n->right, depth + 1, array_index * 2 + 2, out, sz, first);
}

static void avl_nodes_array_str(const avl_node_t *root, char *out, size_t sz) {
    snprintf(out, sz, "[");
    int first = 1;
    avl_append_nodes_json(root, 0, 0, out, sz, &first);
    strncat(out, "]", sz - strlen(out) - 1);
}

static avl_node_t *avl_rot_right(avl_node_t *y) {
    avl_node_t *x = y->left;
    avl_node_t *t2 = x->right;
    x->right = y;
    y->left = t2;
    avl_upd(y);
    avl_upd(x);
    return x;
}

static avl_node_t *avl_rot_left(avl_node_t *x) {
    avl_node_t *y = x->right;
    avl_node_t *t2 = y->left;
    y->left = x;
    x->right = t2;
    avl_upd(x);
    avl_upd(y);
    return y;
}

typedef struct {
    avl_node_t *full_root;
    char before_rot_nodes[8192];
    int has_before_rot;
    char rotation_kind[16];
    int duplicate;
} avl_ctx_t;

static avl_node_t *avl_insert_rec(
    avl_node_t *n,
    int key,
    adv_trace_t *tc,
    avl_ctx_t *ctx,
    int silent
) {
    if (!n) {
        avl_node_t *created = avl_new(key);
        if (!silent) {
            tc->allocations++;
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "node-%d", key);
            snprintf(pl, sizeof(pl), "{\"value\":%d,\"height\":1,\"bf\":0}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return created;
    }

    if (!silent) {
        tc->visits++;
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "node-%d", n->key);
        snprintf(
            pl,
            sizeof(pl),
            "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}",
            n->key,
            key,
            key < n->key ? "less" : (key > n->key ? "greater" : "equal")
        );
        trace_add(tc, "COMPARE", nid, pl);
    }

    if (key == n->key) {
        ctx->duplicate = 1;
        return n;
    }
    if (key < n->key) n->left = avl_insert_rec(n->left, key, tc, ctx, silent);
    else n->right = avl_insert_rec(n->right, key, tc, ctx, silent);

    avl_upd(n);
    int bf = avl_bf(n);

    if (!silent && (bf > 1 || bf < -1) && !ctx->has_before_rot) {
        ctx->has_before_rot = 1;
        avl_nodes_array_str(ctx->full_root, ctx->before_rot_nodes, sizeof(ctx->before_rot_nodes));
        char nid[32], pl[96];
        snprintf(nid, sizeof(nid), "node-%d", n->key);
        snprintf(pl, sizeof(pl), "{\"value\":%d,\"height\":%d,\"bf\":%d}", n->key, n->height, bf);
        trace_add(tc, "UPDATE_BALANCE", nid, pl);
    }

    if (bf > 1 && key < n->left->key) {
        if (!silent) {
            snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "LL");
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "node-%d", n->key);
            snprintf(pl, sizeof(pl), "{\"pivot\":%d,\"type\":\"LL\"}", n->key);
            trace_add(tc, "ROTATE_LL", nid, pl);
        }
        avl_node_t *res = avl_rot_right(n);
        if (n == ctx->full_root) ctx->full_root = res;
        return res;
    }
    if (bf < -1 && key > n->right->key) {
        if (!silent) {
            snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "RR");
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "node-%d", n->key);
            snprintf(pl, sizeof(pl), "{\"pivot\":%d,\"type\":\"RR\"}", n->key);
            trace_add(tc, "ROTATE_RR", nid, pl);
        }
        avl_node_t *res = avl_rot_left(n);
        if (n == ctx->full_root) ctx->full_root = res;
        return res;
    }
    if (bf > 1 && key > n->left->key) {
        if (!silent) {
            snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "LR");
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "node-%d", n->key);
            snprintf(pl, sizeof(pl), "{\"pivot\":%d,\"type\":\"LR\"}", n->key);
            trace_add(tc, "ROTATE_LR", nid, pl);
        }
        n->left = avl_rot_left(n->left);
        avl_node_t *res = avl_rot_right(n);
        if (n == ctx->full_root) ctx->full_root = res;
        return res;
    }
    if (bf < -1 && key < n->right->key) {
        if (!silent) {
            snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "RL");
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "node-%d", n->key);
            snprintf(pl, sizeof(pl), "{\"pivot\":%d,\"type\":\"RL\"}", n->key);
            trace_add(tc, "ROTATE_RL", nid, pl);
        }
        n->right = avl_rot_right(n->right);
        avl_node_t *res = avl_rot_left(n);
        if (n == ctx->full_root) ctx->full_root = res;
        return res;
    }
    return n;
}

static avl_node_t *avl_min_node(avl_node_t *n) {
    avl_node_t *c = n;
    while (c && c->left) c = c->left;
    return c;
}

static avl_node_t *avl_delete_rec(
    avl_node_t *n,
    int key,
    adv_trace_t *tc,
    avl_ctx_t *ctx,
    int *deleted
) {
    if (!n) return NULL;

    tc->visits++;
    char nid[32], pl[128];
    snprintf(nid, sizeof(nid), "node-%d", n->key);
    snprintf(
        pl,
        sizeof(pl),
        "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}",
        n->key,
        key,
        key < n->key ? "less" : (key > n->key ? "greater" : "equal")
    );
    trace_add(tc, "COMPARE", nid, pl);

    if (key < n->key) {
        n->left = avl_delete_rec(n->left, key, tc, ctx, deleted);
    } else if (key > n->key) {
        n->right = avl_delete_rec(n->right, key, tc, ctx, deleted);
    } else {
        *deleted = 1;
        if (!n->left || !n->right) {
            avl_node_t *temp = n->left ? n->left : n->right;
            char pl_rel[96];
            snprintf(pl_rel, sizeof(pl_rel), "{\"freed_value\":%d}", n->key);
            trace_add(tc, "RELEASE_NODE", nid, pl_rel);
            free(n);
            return temp;
        } else {
            avl_node_t *succ = avl_min_node(n->right);
            int s_val = succ->key;
            char pl_rep[96];
            snprintf(pl_rep, sizeof(pl_rep), "{\"old_value\":%d,\"successor\":%d}", n->key, s_val);
            trace_add(tc, "VISIT_NODE", nid, pl_rep);
            n->key = s_val;
            int dummy = 0;
            n->right = avl_delete_rec(n->right, s_val, tc, ctx, &dummy);
        }
    }

    if (!n) return NULL;
    avl_upd(n);
    int bf = avl_bf(n);

    if ((bf > 1 || bf < -1) && !ctx->has_before_rot) {
        ctx->has_before_rot = 1;
        avl_nodes_array_str(ctx->full_root, ctx->before_rot_nodes, sizeof(ctx->before_rot_nodes));
        char pl_b[96];
        snprintf(pl_b, sizeof(pl_b), "{\"value\":%d,\"height\":%d,\"bf\":%d}", n->key, n->height, bf);
        trace_add(tc, "UPDATE_BALANCE", nid, pl_b);
    }

    if (bf > 1 && avl_bf(n->left) >= 0) {
        snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "LL");
        char pl_r[96];
        snprintf(pl_r, sizeof(pl_r), "{\"pivot\":%d,\"type\":\"LL\"}", n->key);
        trace_add(tc, "ROTATE_LL", nid, pl_r);
        return avl_rot_right(n);
    }
    if (bf > 1 && avl_bf(n->left) < 0) {
        snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "LR");
        char pl_r[96];
        snprintf(pl_r, sizeof(pl_r), "{\"pivot\":%d,\"type\":\"LR\"}", n->key);
        trace_add(tc, "ROTATE_LR", nid, pl_r);
        n->left = avl_rot_left(n->left);
        return avl_rot_right(n);
    }
    if (bf < -1 && avl_bf(n->right) <= 0) {
        snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "RR");
        char pl_r[96];
        snprintf(pl_r, sizeof(pl_r), "{\"pivot\":%d,\"type\":\"RR\"}", n->key);
        trace_add(tc, "ROTATE_RR", nid, pl_r);
        return avl_rot_left(n);
    }
    if (bf < -1 && avl_bf(n->right) > 0) {
        snprintf(ctx->rotation_kind, sizeof(ctx->rotation_kind), "RL");
        char pl_r[96];
        snprintf(pl_r, sizeof(pl_r), "{\"pivot\":%d,\"type\":\"RL\"}", n->key);
        trace_add(tc, "ROTATE_RL", nid, pl_r);
        n->right = avl_rot_right(n->right);
        return avl_rot_left(n);
    }
    return n;
}

static void format_avl_state(
    const avl_node_t *root,
    const char *before_rot_nodes,
    const char *rotation_kind,
    int has_found,
    int found_val,
    int has_result,
    int result_val,
    char *out,
    size_t sz
) {
    int keys[MAX_SER_KEYS];
    int kcnt = 0;
    avl_collect_inorder(root, keys, &kcnt);
    char nodes_arr[512], tree_nodes[8192], ser[2048] = "";
    fmt_int_arr(keys, kcnt, nodes_arr, sizeof(nodes_arr));
    avl_nodes_array_str(root, tree_nodes, sizeof(tree_nodes));
    avl_serialize_paren(root, ser, sizeof(ser));

    char extra[8500] = "";
    if (has_found) {
        char b[48];
        snprintf(b, sizeof(b), ",\"found\":%s", found_val ? "true" : "false");
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (has_result) {
        char b[48];
        snprintf(b, sizeof(b), ",\"result_value\":%d", result_val);
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (rotation_kind && rotation_kind[0] != '\0') {
        char b[64];
        snprintf(b, sizeof(b), ",\"rotation\":\"%s\"", rotation_kind);
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (before_rot_nodes && before_rot_nodes[0] != '\0') {
        strncat(extra, ",\"before_rotation_nodes\":", sizeof(extra) - strlen(extra) - 1);
        strncat(extra, before_rot_nodes, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"avl\",\"size\":%d,\"height\":%d,\"order\":2,\"serialized\":\"%s\""
        ",\"nodes\":%s,\"tree_nodes\":%s%s}",
        kcnt,
        root ? (root->height - 1) : -1,
        ser,
        nodes_arr,
        tree_nodes,
        extra
    );
}

/* =========================================================================
 * B. SPLAY TREE IMPLEMENTATION
 * ========================================================================= */
typedef struct sp_node {
    int key;
    struct sp_node *left;
    struct sp_node *right;
    struct sp_node *parent;
} sp_node_t;

static sp_node_t *sp_new(int key, sp_node_t *parent) {
    sp_node_t *n = (sp_node_t *)malloc(sizeof(sp_node_t));
    if (!n) return NULL;
    n->key = key;
    n->left = NULL;
    n->right = NULL;
    n->parent = parent;
    return n;
}

static void sp_free(sp_node_t *n) {
    if (!n) return;
    sp_free(n->left);
    sp_free(n->right);
    free(n);
}

static int sp_height(const sp_node_t *n) {
    if (!n) return -1;
    int lh = sp_height(n->left);
    int rh = sp_height(n->right);
    return (lh > rh ? lh : rh) + 1;
}

static void sp_collect_inorder(const sp_node_t *n, int *arr, int *idx) {
    if (!n || *idx >= MAX_SER_KEYS) return;
    sp_collect_inorder(n->left, arr, idx);
    if (*idx < MAX_SER_KEYS) arr[(*idx)++] = n->key;
    sp_collect_inorder(n->right, arr, idx);
}

static void sp_serialize_paren(const sp_node_t *n, char *out, size_t sz) {
    if (!n) {
        strncat(out, "_", sz - strlen(out) - 1);
        return;
    }
    char buf[32];
    snprintf(buf, sizeof(buf), "%d(", n->key);
    strncat(out, buf, sz - strlen(out) - 1);
    sp_serialize_paren(n->left, out, sz);
    strncat(out, ",", sz - strlen(out) - 1);
    sp_serialize_paren(n->right, out, sz);
    strncat(out, ")", sz - strlen(out) - 1);
}

static sp_node_t *sp_parse_paren(const char **p, sp_node_t *parent) {
    if (**p == '\0') return NULL;
    if (**p == '_') {
        (*p)++;
        return NULL;
    }
    char *end = NULL;
    long val = strtol(*p, &end, 10);
    if (end == *p) return NULL;
    *p = end;
    sp_node_t *n = sp_new((int)val, parent);
    if (!n) return NULL;
    if (**p == '(') {
        (*p)++;
        n->left = sp_parse_paren(p, n);
        if (**p == ',') (*p)++;
        n->right = sp_parse_paren(p, n);
        if (**p == ')') (*p)++;
    }
    return n;
}

static void sp_append_nodes_json(
    const sp_node_t *n,
    int depth,
    int array_index,
    char *out,
    size_t sz,
    int *first
) {
    if (!n) return;
    char lbuf[32], rbuf[32], entry[256];
    if (n->left) snprintf(lbuf, sizeof(lbuf), "\"node-%d\"", n->left->key);
    else snprintf(lbuf, sizeof(lbuf), "null");
    if (n->right) snprintf(rbuf, sizeof(rbuf), "\"node-%d\"", n->right->key);
    else snprintf(rbuf, sizeof(rbuf), "null");

    snprintf(
        entry,
        sizeof(entry),
        "%s{\"id\":\"node-%d\",\"value\":%d,\"left_id\":%s,\"right_id\":%s,"
        "\"depth\":%d,\"array_index\":%d,\"height\":%d,\"balance_factor\":0}",
        *first ? "" : ",",
        n->key,
        n->key,
        lbuf,
        rbuf,
        depth,
        array_index,
        sp_height(n) + 1
    );
    *first = 0;
    strncat(out, entry, sz - strlen(out) - 1);
    sp_append_nodes_json(n->left, depth + 1, array_index * 2 + 1, out, sz, first);
    sp_append_nodes_json(n->right, depth + 1, array_index * 2 + 2, out, sz, first);
}

static void sp_nodes_array_str(const sp_node_t *root, char *out, size_t sz) {
    snprintf(out, sz, "[");
    int first = 1;
    sp_append_nodes_json(root, 0, 0, out, sz, &first);
    strncat(out, "]", sz - strlen(out) - 1);
}

static void sp_rot_right(sp_node_t **root, sp_node_t *x) {
    sp_node_t *y = x->left;
    if (!y) return;
    x->left = y->right;
    if (y->right) y->right->parent = x;
    y->parent = x->parent;
    if (!x->parent) *root = y;
    else if (x == x->parent->left) x->parent->left = y;
    else x->parent->right = y;
    y->right = x;
    x->parent = y;
}

static void sp_rot_left(sp_node_t **root, sp_node_t *x) {
    sp_node_t *y = x->right;
    if (!y) return;
    x->right = y->left;
    if (y->left) y->left->parent = x;
    y->parent = x->parent;
    if (!x->parent) *root = y;
    else if (x == x->parent->left) x->parent->left = y;
    else x->parent->right = y;
    y->left = x;
    x->parent = y;
}

static void sp_splay(
    sp_node_t **root,
    sp_node_t *x,
    adv_trace_t *tc,
    char *last_rot,
    size_t rot_sz,
    char *before_rot,
    size_t br_sz,
    int silent
) {
    if (!x) return;
    while (x->parent != NULL) {
        if (!silent && before_rot && before_rot[0] == '\0') {
            sp_nodes_array_str(*root, before_rot, br_sz);
        }
        sp_node_t *p = x->parent;
        sp_node_t *g = p->parent;
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "node-%d", x->key);

        if (g == NULL) {
            if (x == p->left) sp_rot_right(root, p);
            else sp_rot_left(root, p);
            if (!silent) {
                snprintf(last_rot, rot_sz, "ZIG");
                snprintf(pl, sizeof(pl), "{\"node\":%d,\"parent\":%d,\"type\":\"ZIG\"}", x->key, p->key);
                trace_add(tc, "ROTATE_ZIG", nid, pl);
            }
        } else if (x == p->left && p == g->left) {
            sp_rot_right(root, g);
            sp_rot_right(root, p);
            if (!silent) {
                snprintf(last_rot, rot_sz, "ZIG_ZIG");
                snprintf(pl, sizeof(pl), "{\"node\":%d,\"grandparent\":%d,\"type\":\"ZIG_ZIG\"}", x->key, g->key);
                trace_add(tc, "ROTATE_ZIG_ZIG", nid, pl);
            }
        } else if (x == p->right && p == g->right) {
            sp_rot_left(root, g);
            sp_rot_left(root, p);
            if (!silent) {
                snprintf(last_rot, rot_sz, "ZIG_ZIG");
                snprintf(pl, sizeof(pl), "{\"node\":%d,\"grandparent\":%d,\"type\":\"ZIG_ZIG\"}", x->key, g->key);
                trace_add(tc, "ROTATE_ZIG_ZIG", nid, pl);
            }
        } else if (x == p->right && p == g->left) {
            sp_rot_left(root, p);
            sp_rot_right(root, g);
            if (!silent) {
                snprintf(last_rot, rot_sz, "ZIG_ZAG");
                snprintf(pl, sizeof(pl), "{\"node\":%d,\"grandparent\":%d,\"type\":\"ZIG_ZAG\"}", x->key, g->key);
                trace_add(tc, "ROTATE_ZIG_ZAG", nid, pl);
            }
        } else {
            sp_rot_right(root, p);
            sp_rot_left(root, g);
            if (!silent) {
                snprintf(last_rot, rot_sz, "ZIG_ZAG");
                snprintf(pl, sizeof(pl), "{\"node\":%d,\"grandparent\":%d,\"type\":\"ZIG_ZAG\"}", x->key, g->key);
                trace_add(tc, "ROTATE_ZIG_ZAG", nid, pl);
            }
        }
    }
}

static sp_node_t *sp_insert_op(
    sp_node_t *root,
    int key,
    adv_trace_t *tc,
    char *rot_out,
    size_t rot_sz,
    char *before_rot,
    size_t br_sz,
    int *dup_flag,
    int silent
) {
    if (!root) {
        sp_node_t *n = sp_new(key, NULL);
        if (!silent) {
            tc->allocations++;
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "node-%d", key);
            snprintf(pl, sizeof(pl), "{\"value\":%d}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return n;
    }
    sp_node_t *curr = root;
    sp_node_t *parent = NULL;
    while (curr) {
        parent = curr;
        if (!silent) {
            tc->visits++;
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "node-%d", curr->key);
            snprintf(
                pl,
                sizeof(pl),
                "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}",
                curr->key,
                key,
                key < curr->key ? "less" : (key > curr->key ? "greater" : "equal")
            );
            trace_add(tc, "COMPARE", nid, pl);
        }
        if (key == curr->key) {
            *dup_flag = 1;
            sp_splay(&root, curr, tc, rot_out, rot_sz, before_rot, br_sz, silent);
            return root;
        }
        curr = (key < curr->key) ? curr->left : curr->right;
    }
    sp_node_t *n = sp_new(key, parent);
    if (key < parent->key) parent->left = n;
    else parent->right = n;
    if (!silent) {
        tc->allocations++;
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "node-%d", key);
        snprintf(pl, sizeof(pl), "{\"value\":%d,\"parent\":%d}", key, parent->key);
        trace_add(tc, "ALLOCATE_NODE", nid, pl);
    }
    sp_splay(&root, n, tc, rot_out, rot_sz, before_rot, br_sz, silent);
    return root;
}

static void format_splay_state(
    const sp_node_t *root,
    const char *before_rot_nodes,
    const char *rotation_kind,
    int has_found,
    int found_val,
    int has_result,
    int result_val,
    char *out,
    size_t sz
) {
    int keys[MAX_SER_KEYS], kcnt = 0;
    sp_collect_inorder(root, keys, &kcnt);
    char nodes_arr[512], tree_nodes[8192], ser[2048] = "";
    fmt_int_arr(keys, kcnt, nodes_arr, sizeof(nodes_arr));
    sp_nodes_array_str(root, tree_nodes, sizeof(tree_nodes));
    sp_serialize_paren(root, ser, sizeof(ser));

    char extra[8500] = "";
    if (has_found) {
        char b[48];
        snprintf(b, sizeof(b), ",\"found\":%s", found_val ? "true" : "false");
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (has_result) {
        char b[48];
        snprintf(b, sizeof(b), ",\"result_value\":%d", result_val);
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (rotation_kind && rotation_kind[0] != '\0') {
        char b[64];
        snprintf(b, sizeof(b), ",\"rotation\":\"%s\"", rotation_kind);
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (before_rot_nodes && before_rot_nodes[0] != '\0') {
        strncat(extra, ",\"before_rotation_nodes\":", sizeof(extra) - strlen(extra) - 1);
        strncat(extra, before_rot_nodes, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"splay\",\"size\":%d,\"height\":%d,\"order\":2,\"serialized\":\"%s\""
        ",\"nodes\":%s,\"tree_nodes\":%s%s}",
        kcnt,
        sp_height(root),
        ser,
        nodes_arr,
        tree_nodes,
        extra
    );
}

/* =========================================================================
 * C. MULTI-WAY TREE ENGINE: B-TREE & B+ TREE (Knuth Order 3 or 4)
 * ========================================================================= */
typedef struct mw_node {
    int id;
    int is_leaf;
    int n;
    int keys[MAX_KEYS_CAP];
    struct mw_node *children[MAX_KEYS_CAP + 1];
    struct mw_node *next; /* Used by B+ Tree leaf chain */
} mw_node_t;

static int g_mw_id = 1;

static mw_node_t *mw_new(int is_leaf) {
    mw_node_t *node = (mw_node_t *)calloc(1, sizeof(mw_node_t));
    if (!node) return NULL;
    node->id = g_mw_id++;
    node->is_leaf = is_leaf;
    node->n = 0;
    node->next = NULL;
    return node;
}

static void mw_free(mw_node_t *root) {
    if (!root) return;
    if (!root->is_leaf) {
        for (int i = 0; i <= root->n; i++) {
            mw_free(root->children[i]);
        }
    }
    free(root);
}

static void mw_collect_keys(const mw_node_t *root, int is_bplus, int *arr, int *cnt) {
    if (!root) return;
    if (is_bplus) {
        const mw_node_t *c = root;
        while (c && !c->is_leaf) c = c->children[0];
        while (c) {
            for (int i = 0; i < c->n && *cnt < MAX_SER_KEYS; i++) {
                arr[(*cnt)++] = c->keys[i];
            }
            c = c->next;
        }
        return;
    }
    for (int i = 0; i < root->n; i++) {
        if (!root->is_leaf) mw_collect_keys(root->children[i], 0, arr, cnt);
        if (*cnt < MAX_SER_KEYS) arr[(*cnt)++] = root->keys[i];
    }
    if (!root->is_leaf) mw_collect_keys(root->children[root->n], 0, arr, cnt);
}

static void mw_serialize(const mw_node_t *node, char *out, size_t sz) {
    if (!node) {
        strncat(out, "[]", sz - strlen(out) - 1);
        return;
    }
    strncat(out, "[", sz - strlen(out) - 1);
    for (int i = 0; i < node->n; i++) {
        char kb[24];
        snprintf(kb, sizeof(kb), "%s%d", i == 0 ? "" : ";", node->keys[i]);
        strncat(out, kb, sz - strlen(out) - 1);
    }
    strncat(out, node->is_leaf ? "L" : "I", sz - strlen(out) - 1);
    if (!node->is_leaf) {
        strncat(out, "(", sz - strlen(out) - 1);
        for (int i = 0; i <= node->n; i++) {
            if (i > 0) strncat(out, "|", sz - strlen(out) - 1);
            mw_serialize(node->children[i], out, sz);
        }
        strncat(out, ")", sz - strlen(out) - 1);
    }
    strncat(out, "]", sz - strlen(out) - 1);
}

static mw_node_t *mw_parse_rec(const char **p, mw_node_t **prev_leaf) {
    if (**p != '[') return NULL;
    (*p)++;
    if (**p == ']') {
        (*p)++;
        return NULL;
    }
    mw_node_t *node = mw_new(1);
    if (!node) return NULL;
    while (**p && **p != 'L' && **p != 'I' && **p != ']') {
        if (**p == ';') {
            (*p)++;
            continue;
        }
        char *end = NULL;
        long val = strtol(*p, &end, 10);
        if (end == *p) break;
        if (node->n < MAX_KEYS_CAP) node->keys[node->n++] = (int)val;
        *p = end;
    }
    if (**p == 'I') {
        node->is_leaf = 0;
        (*p)++;
    } else if (**p == 'L') {
        node->is_leaf = 1;
        (*p)++;
    }
    if (!node->is_leaf && **p == '(') {
        (*p)++;
        int cidx = 0;
        while (**p && **p != ')') {
            if (**p == '|') {
                (*p)++;
                continue;
            }
            if (cidx <= MAX_KEYS_CAP) {
                node->children[cidx++] = mw_parse_rec(p, prev_leaf);
            }
        }
        if (**p == ')') (*p)++;
    }
    if (**p == ']') (*p)++;
    if (node->is_leaf) {
        if (*prev_leaf) (*prev_leaf)->next = node;
        *prev_leaf = node;
    }
    return node;
}

static void mw_append_json_levels(const mw_node_t *root, char *multi_out, size_t msz) {
    snprintf(multi_out, msz, "[");
    if (!root) {
        strncat(multi_out, "]", msz - strlen(multi_out) - 1);
        return;
    }
    typedef struct {
        const mw_node_t *node;
        int depth;
    } qitem_t;
    qitem_t q[128];
    int head = 0, tail = 0;
    q[tail++] = (qitem_t){root, 0};
    int cur_depth = -1, idx_in_lvl = 0, first = 1;

    while (head < tail) {
        qitem_t it = q[head++];
        if (it.depth != cur_depth) {
            cur_depth = it.depth;
            idx_in_lvl = 0;
        } else {
            idx_in_lvl++;
        }
        char keys_buf[128], cids_buf[256] = "[", nxt_buf[32], entry[512];
        fmt_int_arr(it.node->keys, it.node->n, keys_buf, sizeof(keys_buf));
        if (!it.node->is_leaf) {
            for (int c = 0; c <= it.node->n; c++) {
                if (it.node->children[c]) {
                    char cb[32];
                    snprintf(cb, sizeof(cb), "%s\"mnode-%d\"", c == 0 ? "" : ",", it.node->children[c]->id);
                    strncat(cids_buf, cb, sizeof(cids_buf) - strlen(cids_buf) - 1);
                    if (tail < 128) q[tail++] = (qitem_t){it.node->children[c], it.depth + 1};
                }
            }
        }
        strncat(cids_buf, "]", sizeof(cids_buf) - strlen(cids_buf) - 1);
        if (it.node->next) snprintf(nxt_buf, sizeof(nxt_buf), "\"mnode-%d\"", it.node->next->id);
        else snprintf(nxt_buf, sizeof(nxt_buf), "null");

        snprintf(
            entry,
            sizeof(entry),
            "%s{\"id\":\"mnode-%d\",\"keys\":%s,\"child_ids\":%s,\"next_id\":%s,"
            "\"is_leaf\":%s,\"depth\":%d,\"index_in_level\":%d}",
            first ? "" : ",",
            it.node->id,
            keys_buf,
            cids_buf,
            nxt_buf,
            it.node->is_leaf ? "true" : "false",
            it.depth,
            idx_in_lvl
        );
        first = 0;
        strncat(multi_out, entry, msz - strlen(multi_out) - 1);
    }
    strncat(multi_out, "]", msz - strlen(multi_out) - 1);
}

static void bplus_leaf_chain_json(const mw_node_t *root, char *out, size_t sz) {
    snprintf(out, sz, "[");
    if (!root) {
        strncat(out, "]", sz - strlen(out) - 1);
        return;
    }
    const mw_node_t *c = root;
    while (c && !c->is_leaf) c = c->children[0];
    int first = 1;
    while (c) {
        char kbuf[128], nbuf[32], item[256];
        fmt_int_arr(c->keys, c->n, kbuf, sizeof(kbuf));
        if (c->next) snprintf(nbuf, sizeof(nbuf), "\"mnode-%d\"", c->next->id);
        else snprintf(nbuf, sizeof(nbuf), "null");
        snprintf(
            item,
            sizeof(item),
            "%s{\"id\":\"mnode-%d\",\"keys\":%s,\"next_id\":%s}",
            first ? "" : ",",
            c->id,
            kbuf,
            nbuf
        );
        first = 0;
        strncat(out, item, sz - strlen(out) - 1);
        c = c->next;
    }
    strncat(out, "]", sz - strlen(out) - 1);
}

static int mw_height(const mw_node_t *n) {
    if (!n) return -1;
    int h = 0;
    const mw_node_t *c = n;
    while (c && !c->is_leaf) {
        h++;
        c = c->children[0];
    }
    return h;
}

static int btree_search_key(const mw_node_t *root, int key, adv_trace_t *tc, int silent) {
    const mw_node_t *c = root;
    while (c) {
        int i = 0;
        while (i < c->n && key > c->keys[i]) {
            if (!silent) {
                tc->visits++;
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                snprintf(pl, sizeof(pl), "{\"key\":%d,\"target\":%d,\"comparison\":\"greater\"}", c->keys[i], key);
                trace_add(tc, "COMPARE", nid, pl);
            }
            i++;
        }
        if (i < c->n) {
            if (!silent) {
                tc->visits++;
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                snprintf(pl, sizeof(pl), "{\"key\":%d,\"target\":%d,\"comparison\":\"%s\"}", c->keys[i], key, key == c->keys[i] ? "equal" : "less");
                trace_add(tc, "COMPARE", nid, pl);
            }
            if (c->keys[i] == key) {
                if (!silent) {
                    char nid[32], pl[64];
                    snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                    snprintf(pl, sizeof(pl), "{\"found\":true,\"value\":%d}", key);
                    trace_add(tc, "VISIT_NODE", nid, pl);
                }
                return 1;
            }
        }
        if (c->is_leaf) return 0;
        c = c->children[i];
    }
    return 0;
}

/* Split child c_idx of parent when child->n == order (Knuth order 3 or 4) */
static void btree_split_child(
    mw_node_t *parent,
    int c_idx,
    int order,
    adv_trace_t *tc,
    int silent
) {
    mw_node_t *left = parent->children[c_idx];
    int mid = left->n / 2; /* 1 for 3 keys (order 3); 2 for 4 keys (order 4) */
    int promo = left->keys[mid];

    mw_node_t *right = mw_new(left->is_leaf);
    if (!right) return;
    if (!silent) tc->allocations++;

    for (int j = mid + 1; j < left->n; j++) {
        right->keys[right->n++] = left->keys[j];
    }
    if (!left->is_leaf) {
        for (int j = mid + 1; j <= left->n; j++) {
            right->children[j - (mid + 1)] = left->children[j];
            left->children[j] = NULL;
        }
    }
    left->n = mid;

    for (int j = parent->n; j > c_idx; j--) {
        parent->keys[j] = parent->keys[j - 1];
        parent->children[j + 1] = parent->children[j];
    }
    parent->keys[c_idx] = promo;
    parent->children[c_idx + 1] = right;
    parent->n++;

    if (!silent) {
        char nid[32], pl[128];
        snprintf(nid, sizeof(nid), "mnode-%d", parent->id);
        snprintf(pl, sizeof(pl), "{\"promoted\":%d,\"order\":%d,\"left_id\":\"mnode-%d\",\"right_id\":\"mnode-%d\"}", promo, order, left->id, right->id);
        trace_add(tc, "SPLIT_NODE", nid, pl);
    }
}

static void btree_insert_rec(
    mw_node_t *node,
    int key,
    int order,
    adv_trace_t *tc,
    int *dup,
    int silent
) {
    int i = 0;
    while (i < node->n && key > node->keys[i]) i++;
    if (i < node->n && node->keys[i] == key) {
        *dup = 1;
        return;
    }

    if (!silent) {
        tc->visits++;
        char nid[32], pl[96];
        snprintf(nid, sizeof(nid), "mnode-%d", node->id);
        snprintf(pl, sizeof(pl), "{\"target\":%d,\"is_leaf\":%s}", key, node->is_leaf ? "true" : "false");
        trace_add(tc, "VISIT_NODE", nid, pl);
    }

    if (node->is_leaf) {
        for (int j = node->n; j > i; j--) node->keys[j] = node->keys[j - 1];
        node->keys[i] = key;
        node->n++;
        if (!silent) {
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "mnode-%d", node->id);
            snprintf(pl, sizeof(pl), "{\"value\":%d}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return;
    }

    btree_insert_rec(node->children[i], key, order, tc, dup, silent);
    if (!*dup && node->children[i]->n >= order) {
        btree_split_child(node, i, order, tc, silent);
    }
}

static mw_node_t *btree_insert_top(
    mw_node_t *root,
    int key,
    int order,
    adv_trace_t *tc,
    int *dup,
    int silent
) {
    if (!root) {
        mw_node_t *r = mw_new(1);
        r->keys[0] = key;
        r->n = 1;
        if (!silent) {
            tc->allocations++;
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "mnode-%d", r->id);
            snprintf(pl, sizeof(pl), "{\"value\":%d}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return r;
    }
    btree_insert_rec(root, key, order, tc, dup, silent);
    if (!*dup && root->n >= order) {
        mw_node_t *new_root = mw_new(0);
        new_root->children[0] = root;
        if (!silent) tc->allocations++;
        btree_split_child(new_root, 0, order, tc, silent);
        return new_root;
    }
    return root;
}

static int btree_get_pred(mw_node_t *node) {
    mw_node_t *c = node;
    while (!c->is_leaf) c = c->children[c->n];
    return c->keys[c->n - 1];
}

static void btree_fix_underflow(
    mw_node_t *parent,
    int idx,
    int min_keys,
    adv_trace_t *tc
) {
    mw_node_t *child = parent->children[idx];
    if (child->n >= min_keys) return;

    /* Try borrow from left sibling */
    if (idx > 0 && parent->children[idx - 1]->n > min_keys) {
        mw_node_t *lsib = parent->children[idx - 1];
        for (int j = child->n; j > 0; j--) child->keys[j] = child->keys[j - 1];
        if (!child->is_leaf) {
            for (int j = child->n + 1; j > 0; j--) child->children[j] = child->children[j - 1];
            child->children[0] = lsib->children[lsib->n];
        }
        child->keys[0] = parent->keys[idx - 1];
        child->n++;
        parent->keys[idx - 1] = lsib->keys[lsib->n - 1];
        lsib->n--;
        char nid[32], pl[96];
        snprintf(nid, sizeof(nid), "mnode-%d", child->id);
        snprintf(pl, sizeof(pl), "{\"from\":\"left\",\"promoted\":%d}", parent->keys[idx - 1]);
        trace_add(tc, "REDISTRIBUTE", nid, pl);
        return;
    }

    /* Try borrow from right sibling */
    if (idx < parent->n && parent->children[idx + 1]->n > min_keys) {
        mw_node_t *rsib = parent->children[idx + 1];
        child->keys[child->n] = parent->keys[idx];
        if (!child->is_leaf) child->children[child->n + 1] = rsib->children[0];
        child->n++;
        parent->keys[idx] = rsib->keys[0];
        for (int j = 0; j < rsib->n - 1; j++) rsib->keys[j] = rsib->keys[j + 1];
        if (!rsib->is_leaf) {
            for (int j = 0; j < rsib->n; j++) rsib->children[j] = rsib->children[j + 1];
        }
        rsib->n--;
        char nid[32], pl[96];
        snprintf(nid, sizeof(nid), "mnode-%d", child->id);
        snprintf(pl, sizeof(pl), "{\"from\":\"right\",\"promoted\":%d}", parent->keys[idx]);
        trace_add(tc, "REDISTRIBUTE", nid, pl);
        return;
    }

    /* Merge with sibling */
    int merge_idx = (idx > 0) ? (idx - 1) : idx;
    mw_node_t *left = parent->children[merge_idx];
    mw_node_t *right = parent->children[merge_idx + 1];
    int sep = parent->keys[merge_idx];

    left->keys[left->n++] = sep;
    for (int j = 0; j < right->n; j++) {
        left->keys[left->n + j] = right->keys[j];
    }
    if (!left->is_leaf) {
        for (int j = 0; j <= right->n; j++) {
            left->children[left->n + j] = right->children[j];
        }
    }
    left->n += right->n;

    for (int j = merge_idx; j < parent->n - 1; j++) {
        parent->keys[j] = parent->keys[j + 1];
        parent->children[j + 1] = parent->children[j + 2];
    }
    parent->n--;
    free(right);

    char nid[32], pl[96];
    snprintf(nid, sizeof(nid), "mnode-%d", left->id);
    snprintf(pl, sizeof(pl), "{\"separator\":%d}", sep);
    trace_add(tc, "MERGE_NODES", nid, pl);
}

static void btree_delete_rec(
    mw_node_t *node,
    int key,
    int min_keys,
    adv_trace_t *tc,
    int *deleted
) {
    int i = 0;
    while (i < node->n && key > node->keys[i]) i++;

    if (i < node->n && node->keys[i] == key) {
        *deleted = 1;
        if (node->is_leaf) {
            for (int j = i; j < node->n - 1; j++) node->keys[j] = node->keys[j + 1];
            node->n--;
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "mnode-%d", node->id);
            snprintf(pl, sizeof(pl), "{\"freed_value\":%d}", key);
            trace_add(tc, "RELEASE_NODE", nid, pl);
            return;
        }
        int pred = btree_get_pred(node->children[i]);
        node->keys[i] = pred;
        int dummy = 0;
        btree_delete_rec(node->children[i], pred, min_keys, tc, &dummy);
        btree_fix_underflow(node, i, min_keys, tc);
        return;
    }

    if (node->is_leaf) return;
    btree_delete_rec(node->children[i], key, min_keys, tc, deleted);
    if (*deleted) {
        btree_fix_underflow(node, i, min_keys, tc);
    }
}

/* =========================================================================
 * B+ TREE OPERATIONS (Preserving Leaf Links)
 * ========================================================================= */
static int bplus_search_key(const mw_node_t *root, int key, adv_trace_t *tc, int silent) {
    const mw_node_t *c = root;
    while (c) {
        if (c->is_leaf) {
            for (int i = 0; i < c->n; i++) {
                if (!silent) {
                    tc->visits++;
                    char nid[32], pl[96];
                    snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                    snprintf(pl, sizeof(pl), "{\"key\":%d,\"target\":%d,\"comparison\":\"%s\"}", c->keys[i], key, c->keys[i] == key ? "equal" : "scan");
                    trace_add(tc, "COMPARE", nid, pl);
                }
                if (c->keys[i] == key) {
                    if (!silent) {
                        char nid[32], pl[64];
                        snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                        snprintf(pl, sizeof(pl), "{\"found\":true,\"value\":%d}", key);
                        trace_add(tc, "VISIT_NODE", nid, pl);
                    }
                    return 1;
                }
            }
            return 0;
        }
        int idx = 0;
        while (idx < c->n && key >= c->keys[idx]) idx++;
        if (!silent) {
            tc->visits++;
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "mnode-%d", c->id);
            snprintf(pl, sizeof(pl), "{\"target\":%d,\"child_idx\":%d}", key, idx);
            trace_add(tc, "VISIT_NODE", nid, pl);
        }
        c = c->children[idx];
    }
    return 0;
}

static void bplus_split_child(
    mw_node_t *parent,
    int c_idx,
    int order,
    adv_trace_t *tc,
    int silent
) {
    mw_node_t *left = parent->children[c_idx];
    mw_node_t *right = mw_new(left->is_leaf);
    if (!silent) tc->allocations++;

    if (left->is_leaf) {
        int mid = left->n / 2; /* Copy up right->keys[0] */
        for (int j = mid; j < left->n; j++) {
            right->keys[right->n++] = left->keys[j];
        }
        left->n = mid;
        right->next = left->next;
        left->next = right;

        int sep = right->keys[0];
        for (int j = parent->n; j > c_idx; j--) {
            parent->keys[j] = parent->keys[j - 1];
            parent->children[j + 1] = parent->children[j];
        }
        parent->keys[c_idx] = sep;
        parent->children[c_idx + 1] = right;
        parent->n++;

        if (!silent) {
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "mnode-%d", parent->id);
            snprintf(pl, sizeof(pl), "{\"copied_up\":%d,\"order\":%d,\"left_id\":\"mnode-%d\",\"right_id\":\"mnode-%d\"}", sep, order, left->id, right->id);
            trace_add(tc, "SPLIT_LEAF", nid, pl);
        }
    } else {
        int mid = left->n / 2;
        int promo = left->keys[mid];
        for (int j = mid + 1; j < left->n; j++) right->keys[right->n++] = left->keys[j];
        for (int j = mid + 1; j <= left->n; j++) {
            right->children[j - (mid + 1)] = left->children[j];
            left->children[j] = NULL;
        }
        left->n = mid;
        for (int j = parent->n; j > c_idx; j--) {
            parent->keys[j] = parent->keys[j - 1];
            parent->children[j + 1] = parent->children[j];
        }
        parent->keys[c_idx] = promo;
        parent->children[c_idx + 1] = right;
        parent->n++;

        if (!silent) {
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "mnode-%d", parent->id);
            snprintf(pl, sizeof(pl), "{\"promoted\":%d,\"order\":%d}", promo, order);
            trace_add(tc, "SPLIT_INTERNAL", nid, pl);
        }
    }
}

static void bplus_insert_rec(
    mw_node_t *node,
    int key,
    int order,
    adv_trace_t *tc,
    int *dup,
    int silent
) {
    if (node->is_leaf) {
        int i = 0;
        while (i < node->n && key > node->keys[i]) i++;
        if (i < node->n && node->keys[i] == key) {
            *dup = 1;
            return;
        }
        for (int j = node->n; j > i; j--) node->keys[j] = node->keys[j - 1];
        node->keys[i] = key;
        node->n++;
        if (!silent) {
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "mnode-%d", node->id);
            snprintf(pl, sizeof(pl), "{\"value\":%d}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return;
    }
    int idx = 0;
    while (idx < node->n && key >= node->keys[idx]) idx++;
    if (!silent) {
        tc->visits++;
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "mnode-%d", node->id);
        snprintf(pl, sizeof(pl), "{\"target\":%d,\"child_idx\":%d}", key, idx);
        trace_add(tc, "VISIT_NODE", nid, pl);
    }
    bplus_insert_rec(node->children[idx], key, order, tc, dup, silent);
    if (!*dup && node->children[idx]->n >= order) {
        bplus_split_child(node, idx, order, tc, silent);
    }
}

static mw_node_t *bplus_insert_top(
    mw_node_t *root,
    int key,
    int order,
    adv_trace_t *tc,
    int *dup,
    int silent
) {
    if (!root) {
        mw_node_t *r = mw_new(1);
        r->keys[0] = key;
        r->n = 1;
        if (!silent) {
            tc->allocations++;
            char nid[32], pl[64];
            snprintf(nid, sizeof(nid), "mnode-%d", r->id);
            snprintf(pl, sizeof(pl), "{\"value\":%d}", key);
            trace_add(tc, "ALLOCATE_NODE", nid, pl);
        }
        return r;
    }
    bplus_insert_rec(root, key, order, tc, dup, silent);
    if (!*dup && root->n >= order) {
        mw_node_t *new_root = mw_new(0);
        new_root->children[0] = root;
        if (!silent) tc->allocations++;
        bplus_split_child(new_root, 0, order, tc, silent);
        return new_root;
    }
    return root;
}

static void bplus_fix_underflow(
    mw_node_t *parent,
    int idx,
    int min_keys,
    adv_trace_t *tc
) {
    mw_node_t *child = parent->children[idx];
    if (child->n >= min_keys) return;

    if (child->is_leaf) {
        if (idx > 0 && parent->children[idx - 1]->n > min_keys) {
            mw_node_t *lsib = parent->children[idx - 1];
            for (int j = child->n; j > 0; j--) child->keys[j] = child->keys[j - 1];
            child->keys[0] = lsib->keys[--lsib->n];
            child->n++;
            parent->keys[idx - 1] = child->keys[0];
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "mnode-%d", child->id);
            snprintf(pl, sizeof(pl), "{\"from\":\"left_leaf\",\"new_sep\":%d}", child->keys[0]);
            trace_add(tc, "REDISTRIBUTE", nid, pl);
            return;
        }
        if (idx < parent->n && parent->children[idx + 1]->n > min_keys) {
            mw_node_t *rsib = parent->children[idx + 1];
            child->keys[child->n++] = rsib->keys[0];
            for (int j = 0; j < rsib->n - 1; j++) rsib->keys[j] = rsib->keys[j + 1];
            rsib->n--;
            parent->keys[idx] = rsib->keys[0];
            char nid[32], pl[96];
            snprintf(nid, sizeof(nid), "mnode-%d", child->id);
            snprintf(pl, sizeof(pl), "{\"from\":\"right_leaf\",\"new_sep\":%d}", rsib->keys[0]);
            trace_add(tc, "REDISTRIBUTE", nid, pl);
            return;
        }
        int merge_idx = (idx > 0) ? (idx - 1) : idx;
        mw_node_t *left = parent->children[merge_idx];
        mw_node_t *right = parent->children[merge_idx + 1];
        for (int j = 0; j < right->n; j++) left->keys[left->n++] = right->keys[j];
        left->next = right->next; /* Preserve B+ leaf linked chain! */
        for (int j = merge_idx; j < parent->n - 1; j++) {
            parent->keys[j] = parent->keys[j + 1];
            parent->children[j + 1] = parent->children[j + 2];
        }
        parent->n--;
        free(right);
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "mnode-%d", left->id);
        snprintf(pl, sizeof(pl), "{\"merged_leaves\":true}");
        trace_add(tc, "MERGE_NODES", nid, pl);
        return;
    }

    btree_fix_underflow(parent, idx, min_keys, tc);
}

static void bplus_delete_rec(
    mw_node_t *node,
    int key,
    int min_keys,
    adv_trace_t *tc,
    int *deleted
) {
    if (node->is_leaf) {
        int pos = -1;
        for (int i = 0; i < node->n; i++) {
            if (node->keys[i] == key) {
                pos = i;
                break;
            }
        }
        if (pos == -1) return;
        *deleted = 1;
        for (int j = pos; j < node->n - 1; j++) node->keys[j] = node->keys[j + 1];
        node->n--;
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "mnode-%d", node->id);
        snprintf(pl, sizeof(pl), "{\"freed_value\":%d}", key);
        trace_add(tc, "RELEASE_NODE", nid, pl);
        return;
    }

    int idx = 0;
    while (idx < node->n && key >= node->keys[idx]) idx++;
    bplus_delete_rec(node->children[idx], key, min_keys, tc, deleted);
    if (*deleted) {
        bplus_fix_underflow(node, idx, min_keys, tc);
    }
}

static void format_mw_state(
    const mw_node_t *root,
    int is_bplus,
    int order,
    int has_found,
    int found_val,
    const int *scan_vals,
    int scan_count,
    char *out,
    size_t sz
) {
    int keys[MAX_SER_KEYS], kcnt = 0;
    mw_collect_keys(root, is_bplus, keys, &kcnt);
    char nodes_buf[512], multi_buf[16384], leaf_buf[4096] = "[]", ser[2048] = "";
    fmt_int_arr(keys, kcnt, nodes_buf, sizeof(nodes_buf));
    mw_append_json_levels(root, multi_buf, sizeof(multi_buf));
    if (is_bplus) bplus_leaf_chain_json(root, leaf_buf, sizeof(leaf_buf));
    mw_serialize(root, ser, sizeof(ser));

    char extra[1024] = "";
    if (has_found) {
        char b[48];
        snprintf(b, sizeof(b), ",\"found\":%s", found_val ? "true" : "false");
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (scan_count > 0) {
        char sb[512];
        fmt_int_arr(scan_vals, scan_count, sb, sizeof(sb));
        strncat(extra, ",\"scan_values\":", sizeof(extra) - strlen(extra) - 1);
        strncat(extra, sb, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"%s\",\"size\":%d,\"height\":%d,\"order\":%d,\"serialized\":\"%s\""
        ",\"nodes\":%s,\"multi_nodes\":%s,\"leaf_chain\":%s%s}",
        is_bplus ? "bplus" : "btree",
        kcnt,
        mw_height(root),
        order,
        ser,
        nodes_buf,
        multi_buf,
        leaf_buf,
        extra
    );
}

/* =========================================================================
 * D. TRIE (PREFIX TREE) IMPLEMENTATION
 * ========================================================================= */
typedef struct trie_node {
    int id;
    char ch;
    int is_end;
    struct trie_node *children[26];
} trie_node_t;

static int g_trie_id = 1;

static trie_node_t *trie_new(char ch) {
    trie_node_t *n = (trie_node_t *)calloc(1, sizeof(trie_node_t));
    if (!n) return NULL;
    n->id = g_trie_id++;
    n->ch = ch;
    return n;
}

static void trie_free(trie_node_t *n) {
    if (!n) return;
    for (int i = 0; i < 26; i++) trie_free(n->children[i]);
    free(n);
}

static int trie_has_children(const trie_node_t *n) {
    for (int i = 0; i < 26; i++) {
        if (n->children[i]) return 1;
    }
    return 0;
}

static int normalize_word(const char *raw, char *out, size_t sz) {
    if (!raw) return 0;
    size_t len = 0;
    for (size_t i = 0; raw[i] != '\0'; i++) {
        unsigned char c = (unsigned char)raw[i];
        if (isspace(c)) continue;
        if (!isalpha(c)) return 0;
        if (len + 1 >= sz) break;
        out[len++] = (char)tolower(c);
    }
    out[len] = '\0';
    return len > 0;
}

static void trie_collect_words(
    const trie_node_t *n,
    char *buf,
    int depth,
    char words[][32],
    int *wcount
) {
    if (!n || *wcount >= 32) return;
    if (n->is_end) {
        buf[depth] = '\0';
        snprintf(words[*wcount], 32, "%s", buf);
        (*wcount)++;
    }
    for (int i = 0; i < 26; i++) {
        if (n->children[i]) {
            buf[depth] = (char)('a' + i);
            trie_collect_words(n->children[i], buf, depth + 1, words, wcount);
        }
    }
}

static int trie_delete_rec(
    trie_node_t *node,
    const char *word,
    int depth,
    adv_trace_t *tc,
    int *deleted
) {
    if (!node) return 0;
    if (word[depth] == '\0') {
        if (!node->is_end) return 0;
        node->is_end = 0;
        *deleted = 1;
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "tnode-%d", node->id);
        snprintf(pl, sizeof(pl), "{\"word\":\"%s\",\"unmarked\":true}", word);
        trace_add(tc, "UNMARK_END", nid, pl);
        return !trie_has_children(node);
    }

    int cidx = word[depth] - 'a';
    if (cidx < 0 || cidx >= 26 || !node->children[cidx]) return 0;
    int should_prune = trie_delete_rec(node->children[cidx], word, depth + 1, tc, deleted);
    if (should_prune) {
        trie_node_t *victim = node->children[cidx];
        char nid[32], pl[64];
        snprintf(nid, sizeof(nid), "tnode-%d", victim->id);
        snprintf(pl, sizeof(pl), "{\"char\":\"%c\",\"pruned\":true}", victim->ch);
        trace_add(tc, "PRUNE_NODE", nid, pl);
        free(victim);
        node->children[cidx] = NULL;
        return (!node->is_end && !trie_has_children(node));
    }
    return 0;
}

static void trie_append_json(
    const trie_node_t *n,
    int parent_id,
    int depth,
    char *out,
    size_t sz,
    int *first
) {
    if (!n) return;
    char pbuf[32], lbl[16], entry[256];
    if (parent_id > 0) snprintf(pbuf, sizeof(pbuf), "\"tnode-%d\"", parent_id);
    else snprintf(pbuf, sizeof(pbuf), "null");
    if (depth == 0) snprintf(lbl, sizeof(lbl), "ROOT");
    else snprintf(lbl, sizeof(lbl), "%c", n->ch);

    snprintf(
        entry,
        sizeof(entry),
        "%s{\"id\":\"tnode-%d\",\"label\":\"%s\",\"parent_id\":%s,\"is_end\":%s,\"depth\":%d}",
        *first ? "" : ",",
        n->id,
        lbl,
        pbuf,
        n->is_end ? "true" : "false",
        depth
    );
    *first = 0;
    strncat(out, entry, sz - strlen(out) - 1);
    for (int i = 0; i < 26; i++) {
        if (n->children[i]) {
            trie_append_json(n->children[i], n->id, depth + 1, out, sz, first);
        }
    }
}

static void format_trie_state(
    const trie_node_t *root,
    int has_found,
    int found_val,
    int has_prefix,
    int prefix_val,
    char *out,
    size_t sz
) {
    char words[32][32];
    int wcnt = 0;
    char wbuf[64] = "";
    trie_collect_words(root, wbuf, 0, words, &wcnt);

    char words_json[1024] = "[", ser[1024] = "", tnodes[16384] = "[";
    for (int i = 0; i < wcnt; i++) {
        char item[64];
        snprintf(item, sizeof(item), "%s\"%s\"", i == 0 ? "" : ",", words[i]);
        strncat(words_json, item, sizeof(words_json) - strlen(words_json) - 1);
        if (i > 0) strncat(ser, ",", sizeof(ser) - strlen(ser) - 1);
        strncat(ser, words[i], sizeof(ser) - strlen(ser) - 1);
    }
    strncat(words_json, "]", sizeof(words_json) - strlen(words_json) - 1);

    int first = 1;
    trie_append_json(root, 0, 0, tnodes, sizeof(tnodes), &first);
    strncat(tnodes, "]", sizeof(tnodes) - strlen(tnodes) - 1);

    char extra[128] = "";
    if (has_found) {
        char b[48];
        snprintf(b, sizeof(b), ",\"found\":%s", found_val ? "true" : "false");
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }
    if (has_prefix) {
        char b[48];
        snprintf(b, sizeof(b), ",\"prefix_match\":%s", prefix_val ? "true" : "false");
        strncat(extra, b, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"trie\",\"size\":%d,\"height\":0,\"order\":26,\"serialized\":\"%s\","
        "\"nodes\":[],\"words\":%s,\"trie_nodes\":%s%s}",
        wcnt,
        ser,
        words_json,
        tnodes,
        extra
    );
}

/* =========================================================================
 * PUBLIC C11 ENTRYPOINT
 * ========================================================================= */
STRUCTURAX_API char *structurax_advanced_tree_execute(
    const int *initial_values,
    int initial_count,
    const char *initial_words,
    const char *serialized_state,
    int impl_type,
    int order,
    int operation_type,
    int value,
    const char *word
) {
    adv_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    int safe_order = (order == 4) ? 4 : 3;
    int safe_cnt = initial_count < 0 ? 0 : (initial_count > MAX_SER_KEYS ? MAX_SER_KEYS : initial_count);
    int is_valid = 1;
    char msg[256] = "Advanced tree operation completed successfully";
    const char *op_name = "UNKNOWN";

    char initial_state[24576] = "{}";
    char final_state[24576] = "{}";

    if (impl_type == ADV_TREE_AVL) {
        avl_ctx_t ctx;
        memset(&ctx, 0, sizeof(ctx));
        avl_node_t *root = NULL;
        if (serialized_state && serialized_state[0] != '\0') {
            const char *sp = serialized_state;
            root = avl_parse_paren(&sp);
        } else {
            for (int i = 0; i < safe_cnt; i++) {
                ctx.full_root = root;
                root = avl_insert_rec(root, initial_values[i], &tc, &ctx, 1);
            }
        }
        format_avl_state(root, "", "", 0, 0, 0, 0, initial_state, sizeof(initial_state));

        int has_found = 0, found_v = 0, has_res = 0, res_v = 0;
        memset(&ctx, 0, sizeof(ctx));
        ctx.full_root = root;

        switch ((adv_tree_op_t)operation_type) {
            case ADV_OP_CREATE:
                op_name = "CREATE";
                avl_free(root);
                root = NULL;
                trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}");
                snprintf(msg, sizeof(msg), "Initialized empty AVL Tree (root = NULL, BF invariant valid)");
                break;
            case ADV_OP_INSERT:
                op_name = "INSERT";
                root = avl_insert_rec(root, value, &tc, &ctx, 0);
                if (ctx.duplicate) {
                    is_valid = 0;
                    snprintf(msg, sizeof(msg), "Duplicate key %d ignored: AVL keys must be unique", value);
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}");
                } else {
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"inserted\"}");
                    if (ctx.rotation_kind[0]) {
                        snprintf(msg, sizeof(msg), "Inserted %d and rebalanced via %s rotation", value, ctx.rotation_kind);
                    } else {
                        snprintf(msg, sizeof(msg), "Inserted %d (all balance factors remain within [-1, 1])", value);
                    }
                }
                break;
            case ADV_OP_SEARCH: {
                op_name = "SEARCH";
                has_found = 1;
                avl_node_t *c = root;
                while (c) {
                    tc.visits++;
                    char nid[32], pl[96];
                    snprintf(nid, sizeof(nid), "node-%d", c->key);
                    snprintf(pl, sizeof(pl), "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}", c->key, value, value < c->key ? "less" : (value > c->key ? "greater" : "equal"));
                    trace_add(&tc, "COMPARE", nid, pl);
                    if (c->key == value) {
                        found_v = 1;
                        has_res = 1;
                        res_v = value;
                        trace_add(&tc, "VISIT_NODE", nid, "{\"found\":true}");
                        trace_add(&tc, "OPERATION_COMPLETE", nid, "{\"found\":true}");
                        snprintf(msg, sizeof(msg), "Found %d in AVL Tree (BF = %d, depth height balanced)", value, avl_bf(c));
                        break;
                    }
                    c = (value < c->key) ? c->left : c->right;
                }
                if (!found_v) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                    snprintf(msg, sizeof(msg), "Key %d not found in AVL Tree", value);
                }
                break;
            }
            case ADV_OP_DELETE:
            default: {
                op_name = "DELETE";
                if (!root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}");
                    snprintf(msg, sizeof(msg), "Cannot delete %d: AVL Tree is empty", value);
                } else {
                    int del = 0;
                    root = avl_delete_rec(root, value, &tc, &ctx, &del);
                    if (!del) {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                        snprintf(msg, sizeof(msg), "Delete skipped: %d does not exist in AVL Tree", value);
                    } else {
                        has_res = 1;
                        res_v = value;
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"deleted\"}");
                        snprintf(
                            msg,
                            sizeof(msg),
                            ctx.rotation_kind[0] ? "Deleted %d and rebalanced via %s rotation" : "Deleted %d cleanly while keeping |BF| <= 1",
                            value,
                            ctx.rotation_kind
                        );
                    }
                }
                break;
            }
        }
        format_avl_state(
            root,
            ctx.before_rot_nodes,
            ctx.rotation_kind,
            has_found,
            found_v,
            has_res,
            res_v,
            final_state,
            sizeof(final_state)
        );
        avl_free(root);
    } else if (impl_type == ADV_TREE_SPLAY) {
        sp_node_t *root = NULL;
        char rot_kind[16] = "", before_rot[8192] = "";
        int dup_dummy = 0;
        if (serialized_state && serialized_state[0] != '\0') {
            const char *sp = serialized_state;
            root = sp_parse_paren(&sp, NULL);
        } else {
            for (int i = 0; i < safe_cnt; i++) {
                root = sp_insert_op(root, initial_values[i], &tc, rot_kind, sizeof(rot_kind), before_rot, sizeof(before_rot), &dup_dummy, 1);
            }
        }
        format_splay_state(root, "", "", 0, 0, 0, 0, initial_state, sizeof(initial_state));

        int has_found = 0, found_v = 0, has_res = 0, res_v = 0;
        memset(rot_kind, 0, sizeof(rot_kind));
        memset(before_rot, 0, sizeof(before_rot));

        switch ((adv_tree_op_t)operation_type) {
            case ADV_OP_CREATE:
                op_name = "CREATE";
                sp_free(root);
                root = NULL;
                trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}");
                snprintf(msg, sizeof(msg), "Initialized empty Splay Tree (root = NULL)");
                break;
            case ADV_OP_INSERT: {
                op_name = "INSERT";
                int dup = 0;
                root = sp_insert_op(root, value, &tc, rot_kind, sizeof(rot_kind), before_rot, sizeof(before_rot), &dup, 0);
                if (dup) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}");
                    snprintf(msg, sizeof(msg), "Duplicate key %d rejected (existing %d splayed to root)", value, value);
                } else {
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"inserted\"}");
                    snprintf(msg, sizeof(msg), "Inserted %d and splayed it directly to Splay root", value);
                }
                break;
            }
            case ADV_OP_SEARCH: {
                op_name = "SEARCH";
                has_found = 1;
                if (!root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}");
                    snprintf(msg, sizeof(msg), "Cannot search %d: Splay Tree is empty", value);
                    break;
                }
                sp_node_t *c = root, *last = root;
                while (c) {
                    last = c;
                    tc.visits++;
                    char nid[32], pl[96];
                    snprintf(nid, sizeof(nid), "node-%d", c->key);
                    snprintf(pl, sizeof(pl), "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}", c->key, value, value < c->key ? "less" : (value > c->key ? "greater" : "equal"));
                    trace_add(&tc, "COMPARE", nid, pl);
                    if (c->key == value) {
                        found_v = 1;
                        has_res = 1;
                        res_v = value;
                        break;
                    }
                    c = (value < c->key) ? c->left : c->right;
                }
                sp_splay(&root, last, &tc, rot_kind, sizeof(rot_kind), before_rot, sizeof(before_rot), 0);
                if (found_v) {
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"found\":true}");
                    snprintf(msg, sizeof(msg), "Found %d and splayed it to root", value);
                } else {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                    snprintf(msg, sizeof(msg), "Key %d not found; splayed last visited node %d to root", value, root->key);
                }
                break;
            }
            case ADV_OP_DELETE:
            default: {
                op_name = "DELETE";
                if (!root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}");
                    snprintf(msg, sizeof(msg), "Cannot delete %d: Splay Tree is empty", value);
                    break;
                }
                sp_node_t *c = root, *last = root;
                int found = 0;
                while (c) {
                    last = c;
                    tc.visits++;
                    if (c->key == value) {
                        found = 1;
                        break;
                    }
                    c = (value < c->key) ? c->left : c->right;
                }
                sp_splay(&root, last, &tc, rot_kind, sizeof(rot_kind), before_rot, sizeof(before_rot), 0);
                if (!found) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                    snprintf(msg, sizeof(msg), "Delete skipped: %d missing (last node %d splayed)", value, root->key);
                } else {
                    has_res = 1;
                    res_v = value;
                    sp_node_t *L = root->left;
                    sp_node_t *R = root->right;
                    if (L) L->parent = NULL;
                    if (R) R->parent = NULL;
                    char nid[32], pl_r[64];
                    snprintf(nid, sizeof(nid), "node-%d", value);
                    snprintf(pl_r, sizeof(pl_r), "{\"freed_value\":%d}", value);
                    trace_add(&tc, "RELEASE_NODE", nid, pl_r);
                    free(root);
                    if (!L) {
                        root = R;
                    } else {
                        sp_node_t *mx = L;
                        while (mx->right) mx = mx->right;
                        sp_splay(&L, mx, &tc, rot_kind, sizeof(rot_kind), before_rot, sizeof(before_rot), 0);
                        L->right = R;
                        if (R) R->parent = L;
                        root = L;
                    }
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"deleted\"}");
                    snprintf(msg, sizeof(msg), "Splayed %d to root, removed it, and joined subtrees", value);
                }
                break;
            }
        }
        format_splay_state(
            root,
            before_rot,
            rot_kind,
            has_found,
            found_v,
            has_res,
            res_v,
            final_state,
            sizeof(final_state)
        );
        sp_free(root);
    } else if (impl_type == ADV_TREE_BTREE || impl_type == ADV_TREE_BPLUS) {
        int is_bplus = (impl_type == ADV_TREE_BPLUS);
        int min_keys = 1; /* ceil(3/2)-1 = 1, ceil(4/2)-1 = 1 */
        g_mw_id = 1;
        mw_node_t *root = NULL;

        if (serialized_state && serialized_state[0] != '\0') {
            const char *sp = serialized_state;
            mw_node_t *prev_leaf = NULL;
            root = mw_parse_rec(&sp, &prev_leaf);
        } else {
            int dup_ign = 0;
            for (int i = 0; i < safe_cnt; i++) {
                dup_ign = 0;
                root = is_bplus
                    ? bplus_insert_top(root, initial_values[i], safe_order, &tc, &dup_ign, 1)
                    : btree_insert_top(root, initial_values[i], safe_order, &tc, &dup_ign, 1);
            }
        }

        int empty_scan[1] = {0};
        format_mw_state(root, is_bplus, safe_order, 0, 0, empty_scan, 0, initial_state, sizeof(initial_state));

        int has_found = 0, found_v = 0;
        int scan_vals[MAX_SER_KEYS] = {0}, scan_cnt = 0;

        switch ((adv_tree_op_t)operation_type) {
            case ADV_OP_CREATE:
                op_name = "CREATE";
                mw_free(root);
                root = NULL;
                trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}");
                snprintf(msg, sizeof(msg), "Initialized empty %s (Order %d, max keys = %d)", is_bplus ? "B+ Tree" : "B-Tree", safe_order, safe_order - 1);
                break;
            case ADV_OP_INSERT: {
                op_name = "INSERT";
                int dup = 0;
                root = is_bplus
                    ? bplus_insert_top(root, value, safe_order, &tc, &dup, 0)
                    : btree_insert_top(root, value, safe_order, &tc, &dup, 0);
                if (dup) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}");
                    snprintf(msg, sizeof(msg), "Duplicate key %d ignored in %s", value, is_bplus ? "B+ Tree" : "B-Tree");
                } else {
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"inserted\"}");
                    snprintf(msg, sizeof(msg), "Inserted %d into Order-%d %s cleanly", value, safe_order, is_bplus ? "B+ Tree" : "B-Tree");
                }
                break;
            }
            case ADV_OP_SEARCH:
                op_name = "SEARCH";
                has_found = 1;
                if (!root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}");
                    snprintf(msg, sizeof(msg), "Cannot search %d: tree is empty", value);
                } else {
                    found_v = is_bplus ? bplus_search_key(root, value, &tc, 0) : btree_search_key(root, value, &tc, 0);
                    if (found_v) {
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"found\":true}");
                        snprintf(msg, sizeof(msg), "Found key %d in %s", value, is_bplus ? "B+ Tree leaf" : "B-Tree");
                    } else {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                        snprintf(msg, sizeof(msg), "Key %d not found in %s", value, is_bplus ? "B+ Tree" : "B-Tree");
                    }
                }
                break;
            case ADV_OP_DELETE: {
                op_name = "DELETE";
                if (!root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}");
                    snprintf(msg, sizeof(msg), "Cannot delete %d: tree is empty", value);
                } else {
                    int del = 0;
                    if (is_bplus) bplus_delete_rec(root, value, min_keys, &tc, &del);
                    else btree_delete_rec(root, value, min_keys, &tc, &del);
                    if (!del) {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                        snprintf(msg, sizeof(msg), "Key %d not found for deletion", value);
                    } else {
                        if (root->n == 0) {
                            mw_node_t *old = root;
                            root = old->is_leaf ? NULL : old->children[0];
                            free(old);
                        }
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"deleted\"}");
                        snprintf(msg, sizeof(msg), "Deleted %d from Order-%d %s with underflow repair", value, safe_order, is_bplus ? "B+ Tree" : "B-Tree");
                    }
                }
                break;
            }
            case ADV_OP_RANGE_SCAN:
            default:
                op_name = "RANGE_SCAN";
                if (!is_bplus || !root) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_or_unsupported\"}");
                    snprintf(msg, sizeof(msg), "Range scan requires a non-empty B+ Tree");
                } else {
                    const mw_node_t *c = root;
                    while (c && !c->is_leaf) {
                        int i = 0;
                        while (i < c->n && value >= c->keys[i]) i++;
                        c = c->children[i];
                    }
                    while (c) {
                        char nid[32], pl[96];
                        snprintf(nid, sizeof(nid), "mnode-%d", c->id);
                        snprintf(pl, sizeof(pl), "{\"leaf_id\":\"mnode-%d\",\"next_id\":%s}", c->id, c->next ? "\"next\"" : "null");
                        trace_add(&tc, "LEAF_LINK_STEP", nid, pl);
                        for (int i = 0; i < c->n; i++) {
                            if (c->keys[i] >= value && scan_cnt < MAX_SER_KEYS) {
                                scan_vals[scan_cnt++] = c->keys[i];
                                tc.visits++;
                            }
                        }
                        c = c->next;
                    }
                    trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"scanned\"}");
                    snprintf(msg, sizeof(msg), "Linked-leaf scan from %d collected %d key(s) along next pointers", value, scan_cnt);
                }
                break;
        }
        format_mw_state(
            root,
            is_bplus,
            safe_order,
            has_found,
            found_v,
            scan_vals,
            scan_cnt,
            final_state,
            sizeof(final_state)
        );
        mw_free(root);
    } else {
        /* E. TRIE IMPLEMENTATION */
        g_trie_id = 1;
        trie_node_t *root = trie_new('\0');
        const char *seed_str = (serialized_state && serialized_state[0] != '\0') ? serialized_state : initial_words;
        if (seed_str && seed_str[0] != '\0') {
            char copy[1024];
            snprintf(copy, sizeof(copy), "%s", seed_str);
            char *tok = strtok(copy, ",");
            while (tok) {
                char nw[32];
                if (normalize_word(tok, nw, sizeof(nw))) {
                    trie_node_t *c = root;
                    for (int i = 0; nw[i] != '\0'; i++) {
                        int idx = nw[i] - 'a';
                        if (!c->children[idx]) c->children[idx] = trie_new(nw[i]);
                        c = c->children[idx];
                    }
                    c->is_end = 1;
                }
                tok = strtok(NULL, ",");
            }
        }
        format_trie_state(root, 0, 0, 0, 0, initial_state, sizeof(initial_state));

        int has_found = 0, found_v = 0, has_prefix = 0, prefix_v = 0;
        char target[32] = "";
        int valid_word = normalize_word(word, target, sizeof(target));

        switch ((adv_tree_op_t)operation_type) {
            case ADV_OP_CREATE:
                op_name = "CREATE";
                trie_free(root);
                g_trie_id = 1;
                root = trie_new('\0');
                trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}");
                snprintf(msg, sizeof(msg), "Initialized empty Trie (root sentinel ready)");
                break;
            case ADV_OP_INSERT:
                op_name = "INSERT";
                if (!valid_word) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_word\"}");
                    snprintf(msg, sizeof(msg), "Enter an alphabetic word (a-z) to insert into Trie");
                } else {
                    trie_node_t *c = root;
                    for (int i = 0; target[i] != '\0'; i++) {
                        int idx = target[i] - 'a';
                        if (!c->children[idx]) {
                            c->children[idx] = trie_new(target[i]);
                            tc.allocations++;
                            char nid[32], pl[64];
                            snprintf(nid, sizeof(nid), "tnode-%d", c->children[idx]->id);
                            snprintf(pl, sizeof(pl), "{\"char\":\"%c\",\"step_char\":%d}", target[i], i);
                            trace_add(&tc, "ALLOCATE_CHAR", nid, pl);
                        } else {
                            tc.visits++;
                            char nid[32], pl[64];
                            snprintf(nid, sizeof(nid), "tnode-%d", c->children[idx]->id);
                            snprintf(pl, sizeof(pl), "{\"char\":\"%c\",\"shared\":true}", target[i]);
                            trace_add(&tc, "VISIT_NODE", nid, pl);
                        }
                        c = c->children[idx];
                    }
                    if (c->is_end) {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_word\"}");
                        snprintf(msg, sizeof(msg), "Word '%s' is already stored in Trie", target);
                    } else {
                        c->is_end = 1;
                        char nid[32], pl[64];
                        snprintf(nid, sizeof(nid), "tnode-%d", c->id);
                        snprintf(pl, sizeof(pl), "{\"word\":\"%s\"}", target);
                        trace_add(&tc, "MARK_END", nid, pl);
                        trace_add(&tc, "OPERATION_COMPLETE", nid, pl);
                        snprintf(msg, sizeof(msg), "Inserted word '%s' into Trie", target);
                    }
                }
                break;
            case ADV_OP_SEARCH:
                op_name = "SEARCH";
                has_found = 1;
                if (!valid_word) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_word\"}");
                    snprintf(msg, sizeof(msg), "Enter an alphabetic word (a-z) to search");
                } else {
                    trie_node_t *c = root;
                    int ok = 1;
                    for (int i = 0; target[i] != '\0'; i++) {
                        int idx = target[i] - 'a';
                        if (!c->children[idx]) {
                            ok = 0;
                            break;
                        }
                        c = c->children[idx];
                        tc.visits++;
                        char nid[32], pl[64];
                        snprintf(nid, sizeof(nid), "tnode-%d", c->id);
                        snprintf(pl, sizeof(pl), "{\"char\":\"%c\"}", target[i]);
                        trace_add(&tc, "VISIT_NODE", nid, pl);
                    }
                    if (ok && c->is_end) {
                        found_v = 1;
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"found\":true}");
                        snprintf(msg, sizeof(msg), "Exact match! '%s' exists with terminal end marker", target);
                    } else {
                        is_valid = 0;
                        found_v = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                        snprintf(
                            msg,
                            sizeof(msg),
                            ok ? "'%s' exists only as a shared prefix (is_end = false)" : "Word '%s' not found in Trie",
                            target
                        );
                    }
                }
                break;
            case ADV_OP_PREFIX_SEARCH:
                op_name = "PREFIX_SEARCH";
                has_prefix = 1;
                if (!valid_word) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_word\"}");
                    snprintf(msg, sizeof(msg), "Enter an alphabetic prefix (a-z)");
                } else {
                    trie_node_t *c = root;
                    int ok = 1;
                    for (int i = 0; target[i] != '\0'; i++) {
                        int idx = target[i] - 'a';
                        if (!c->children[idx]) {
                            ok = 0;
                            break;
                        }
                        c = c->children[idx];
                        tc.visits++;
                        char nid[32], pl[64];
                        snprintf(nid, sizeof(nid), "tnode-%d", c->id);
                        snprintf(pl, sizeof(pl), "{\"char\":\"%c\"}", target[i]);
                        trace_add(&tc, "VISIT_NODE", nid, pl);
                    }
                    prefix_v = ok;
                    if (ok) {
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"prefix_match\":true}");
                        snprintf(msg, sizeof(msg), "Prefix '%s' matched in Trie", target);
                    } else {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"prefix_not_found\"}");
                        snprintf(msg, sizeof(msg), "No word starts with prefix '%s'", target);
                    }
                }
                break;
            case ADV_OP_DELETE:
            default:
                op_name = "DELETE";
                if (!valid_word) {
                    is_valid = 0;
                    trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_word\"}");
                    snprintf(msg, sizeof(msg), "Enter an alphabetic word (a-z) to delete");
                } else {
                    int del = 0;
                    trie_delete_rec(root, target, 0, &tc, &del);
                    if (!del) {
                        is_valid = 0;
                        trace_add(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}");
                        snprintf(msg, sizeof(msg), "Delete skipped: '%s' is not a complete word in Trie", target);
                    } else {
                        trace_add(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"deleted\"}");
                        snprintf(msg, sizeof(msg), "Deleted '%s' (unmarked terminal node & pruned unused suffix nodes)", target);
                    }
                }
                break;
        }
        format_trie_state(root, has_found, found_v, has_prefix, prefix_v, final_state, sizeof(final_state));
        trie_free(root);
    }

    char *result_buffer = (char *)malloc(MAX_BUFFER_SIZE);
    if (!result_buffer) return NULL;

    char events_joined[MAX_BUFFER_SIZE - 52000] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) strncat(events_joined, ",", sizeof(events_joined) - strlen(events_joined) - 1);
        strncat(events_joined, tc.events[i], sizeof(events_joined) - strlen(events_joined) - 1);
    }
    strncat(events_joined, "]", sizeof(events_joined) - strlen(events_joined) - 1);

    const char *impl_str =
        impl_type == ADV_TREE_AVL ? "avl"
        : impl_type == ADV_TREE_BTREE ? "btree"
        : impl_type == ADV_TREE_BPLUS ? "bplus"
        : impl_type == ADV_TREE_SPLAY ? "splay"
        : "trie";

    int written = snprintf(
        result_buffer,
        MAX_BUFFER_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"adv-%s-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        impl_str,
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

    if (written < 0 || written >= MAX_BUFFER_SIZE) {
        free(result_buffer);
        return NULL;
    }

    return result_buffer;
}
