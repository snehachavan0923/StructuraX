#include "tree.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_TREE_NODES 31
#define MAX_BUFFER_SIZE 65536
#define MAX_EVENTS 160

typedef struct {
    char events[MAX_EVENTS][512];
    int event_count;
    int visits;
    int allocations;
    int steps;
} tree_trace_t;

static void trace_add_event(
    tree_trace_t *tc,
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

static tree_node_t *create_node(int id, int value) {
    tree_node_t *node = (tree_node_t *)malloc(sizeof(tree_node_t));
    if (!node) return NULL;
    node->id = id;
    node->value = value;
    node->left = NULL;
    node->right = NULL;
    return node;
}

static void free_tree(tree_node_t *root) {
    if (!root) return;
    free_tree(root->left);
    free_tree(root->right);
    free(root);
}

static tree_node_t *bst_insert_silent(tree_node_t *root, int id, int value, int *inserted) {
    if (!root) {
        *inserted = 1;
        return create_node(id, value);
    }
    if (value == root->value) {
        *inserted = 0;
        return root;
    }
    if (value < root->value) {
        root->left = bst_insert_silent(root->left, id, value, inserted);
    } else {
        root->right = bst_insert_silent(root->right, id, value, inserted);
    }
    return root;
}

static int tree_size(const tree_node_t *root) {
    if (!root) return 0;
    return 1 + tree_size(root->left) + tree_size(root->right);
}

static int tree_height_edges(const tree_node_t *root) {
    if (!root) return -1;
    int lh = tree_height_edges(root->left);
    int rh = tree_height_edges(root->right);
    return (lh > rh ? lh : rh) + 1;
}

static void collect_preorder(const tree_node_t *root, int *arr, int *idx) {
    if (!root) return;
    arr[(*idx)++] = root->value;
    collect_preorder(root->left, arr, idx);
    collect_preorder(root->right, arr, idx);
}

static void collect_inorder(const tree_node_t *root, int *arr, int *idx) {
    if (!root) return;
    collect_inorder(root->left, arr, idx);
    arr[(*idx)++] = root->value;
    collect_inorder(root->right, arr, idx);
}

static void collect_postorder(const tree_node_t *root, int *arr, int *idx) {
    if (!root) return;
    collect_postorder(root->left, arr, idx);
    collect_postorder(root->right, arr, idx);
    arr[(*idx)++] = root->value;
}

static void collect_levelorder(const tree_node_t *root, int *arr, int *idx) {
    if (!root) return;
    const tree_node_t *q[MAX_TREE_NODES + 4];
    int head = 0, tail = 0;
    q[tail++] = root;
    while (head < tail) {
        const tree_node_t *curr = q[head++];
        arr[(*idx)++] = curr->value;
        if (curr->left && tail < MAX_TREE_NODES + 4) q[tail++] = curr->left;
        if (curr->right && tail < MAX_TREE_NODES + 4) q[tail++] = curr->right;
    }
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

static void append_tree_node_json(
    const tree_node_t *node,
    int parent_val,
    int depth,
    int array_index,
    char *out,
    size_t out_size,
    int *first_flag
) {
    if (!node) return;
    int degree = (node->left != NULL ? 1 : 0) + (node->right != NULL ? 1 : 0);

    char left_buf[32], right_buf[32], parent_buf[32];
    if (node->left) snprintf(left_buf, sizeof(left_buf), "\"node-%d\"", node->left->value);
    else snprintf(left_buf, sizeof(left_buf), "null");

    if (node->right) snprintf(right_buf, sizeof(right_buf), "\"node-%d\"", node->right->value);
    else snprintf(right_buf, sizeof(right_buf), "null");

    if (parent_val != -999999) snprintf(parent_buf, sizeof(parent_buf), "\"node-%d\"", parent_val);
    else snprintf(parent_buf, sizeof(parent_buf), "null");

    char entry[256];
    snprintf(
        entry,
        sizeof(entry),
        "%s{\"id\":\"node-%d\",\"value\":%d,\"left_id\":%s,\"right_id\":%s,"
        "\"parent_id\":%s,\"depth\":%d,\"array_index\":%d,\"degree\":%d}",
        *first_flag ? "" : ",",
        node->value,
        node->value,
        left_buf,
        right_buf,
        parent_buf,
        depth,
        array_index,
        degree
    );
    *first_flag = 0;
    strncat(out, entry, out_size - strlen(out) - 1);

    if (node->left) {
        append_tree_node_json(node->left, node->value, depth + 1, array_index * 2 + 1, out, out_size, first_flag);
    }
    if (node->right) {
        append_tree_node_json(node->right, node->value, depth + 1, array_index * 2 + 2, out, out_size, first_flag);
    }
}

static void format_tree_state(
    const tree_node_t *root,
    const int *traversal_vals,
    int traversal_count,
    int has_found,
    int found_val,
    int has_result,
    int result_val,
    const char *delete_case,
    char *out,
    size_t out_size
) {
    int count = tree_size(root);
    int height = tree_height_edges(root);
    int pre[MAX_TREE_NODES] = {0}, ino[MAX_TREE_NODES] = {0}, post[MAX_TREE_NODES] = {0}, lvl[MAX_TREE_NODES] = {0};
    int pc = 0, ic = 0, poc = 0, lc = 0;
    collect_preorder(root, pre, &pc);
    collect_inorder(root, ino, &ic);
    collect_postorder(root, post, &poc);
    collect_levelorder(root, lvl, &lc);

    char pre_buf[512], ino_buf[512], post_buf[512], lvl_buf[512], trav_buf[512];
    format_int_array(pre, pc, pre_buf, sizeof(pre_buf));
    format_int_array(ino, ic, ino_buf, sizeof(ino_buf));
    format_int_array(post, poc, post_buf, sizeof(post_buf));
    format_int_array(lvl, lc, lvl_buf, sizeof(lvl_buf));
    format_int_array(traversal_vals, traversal_count, trav_buf, sizeof(trav_buf));

    char tree_nodes_buf[8192] = "[";
    int first = 1;
    append_tree_node_json(root, -999999, 0, 0, tree_nodes_buf, sizeof(tree_nodes_buf), &first);
    strncat(tree_nodes_buf, "]", sizeof(tree_nodes_buf) - strlen(tree_nodes_buf) - 1);

    char root_buf[64];
    if (root) snprintf(root_buf, sizeof(root_buf), "\"node-%d\"", root->value);
    else snprintf(root_buf, sizeof(root_buf), "null");

    char extra[160] = "";
    if (has_found) {
        char fbuf[48];
        snprintf(fbuf, sizeof(fbuf), ",\"found\":%s", found_val ? "true" : "false");
        strncat(extra, fbuf, sizeof(extra) - strlen(extra) - 1);
    }
    if (has_result) {
        char rbuf[48];
        snprintf(rbuf, sizeof(rbuf), ",\"result_value\":%d", result_val);
        strncat(extra, rbuf, sizeof(extra) - strlen(extra) - 1);
    }
    if (delete_case && delete_case[0] != '\0') {
        char dbuf[64];
        snprintf(dbuf, sizeof(dbuf), ",\"delete_case\":\"%s\"", delete_case);
        strncat(extra, dbuf, sizeof(extra) - strlen(extra) - 1);
    }

    snprintf(
        out,
        out_size,
        "{\"size\":%d,\"height\":%d,\"levels\":%d,\"root\":%s%s,"
        "\"nodes\":%s,\"preorder\":%s,\"inorder\":%s,\"postorder\":%s,"
        "\"levelorder\":%s,\"traversal_order\":%s,\"tree_nodes\":%s}",
        count,
        height,
        root ? (height + 1) : 0,
        root_buf,
        extra,
        pre_buf,
        pre_buf,
        ino_buf,
        post_buf,
        lvl_buf,
        trav_buf,
        tree_nodes_buf
    );
}

static void emit_preorder(const tree_node_t *node, tree_trace_t *tc, int *order, int *count) {
    if (!node) return;
    char nid[32], pl[128];
    snprintf(nid, sizeof(nid), "node-%d", node->value);
    tc->visits++;
    order[(*count)++] = node->value;
    snprintf(pl, sizeof(pl), "{\"value\":%d,\"order\":\"preorder\",\"step_rank\":%d}", node->value, *count);
    trace_add_event(tc, "TRAVERSE_STEP", nid, pl, "{}");
    emit_preorder(node->left, tc, order, count);
    emit_preorder(node->right, tc, order, count);
}

static void emit_inorder(const tree_node_t *node, tree_trace_t *tc, int *order, int *count) {
    if (!node) return;
    char nid[32], pl_v[96];
    snprintf(nid, sizeof(nid), "node-%d", node->value);
    if (node->left) {
        snprintf(pl_v, sizeof(pl_v), "{\"value\":%d,\"direction\":\"go_left\"}", node->value);
        trace_add_event(tc, "VISIT_NODE", nid, pl_v, "{}");
        emit_inorder(node->left, tc, order, count);
    }
    tc->visits++;
    order[(*count)++] = node->value;
    char pl_t[128];
    snprintf(pl_t, sizeof(pl_t), "{\"value\":%d,\"order\":\"inorder\",\"step_rank\":%d}", node->value, *count);
    trace_add_event(tc, "TRAVERSE_STEP", nid, pl_t, "{}");
    if (node->right) {
        emit_inorder(node->right, tc, order, count);
    }
}

static void emit_postorder(const tree_node_t *node, tree_trace_t *tc, int *order, int *count) {
    if (!node) return;
    char nid[32], pl_v[96];
    snprintf(nid, sizeof(nid), "node-%d", node->value);
    if (node->left || node->right) {
        snprintf(pl_v, sizeof(pl_v), "{\"value\":%d,\"direction\":\"visit_children\"}", node->value);
        trace_add_event(tc, "VISIT_NODE", nid, pl_v, "{}");
    }
    emit_postorder(node->left, tc, order, count);
    emit_postorder(node->right, tc, order, count);
    tc->visits++;
    order[(*count)++] = node->value;
    char pl_t[128];
    snprintf(pl_t, sizeof(pl_t), "{\"value\":%d,\"order\":\"postorder\",\"step_rank\":%d}", node->value, *count);
    trace_add_event(tc, "TRAVERSE_STEP", nid, pl_t, "{}");
}

static tree_node_t *bst_delete_traced(
    tree_node_t *root,
    int key,
    tree_trace_t *tc,
    int *deleted_flag,
    char *delete_case,
    size_t case_size
) {
    if (!root) {
        return NULL;
    }

    char nid[32], pl[160];
    snprintf(nid, sizeof(nid), "node-%d", root->value);
    tc->visits++;
    snprintf(
        pl,
        sizeof(pl),
        "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}",
        root->value,
        key,
        key < root->value ? "less" : (key > root->value ? "greater" : "equal")
    );
    trace_add_event(tc, "COMPARE", nid, pl, "{}");

    if (key < root->value) {
        root->left = bst_delete_traced(root->left, key, tc, deleted_flag, delete_case, case_size);
        return root;
    }
    if (key > root->value) {
        root->right = bst_delete_traced(root->right, key, tc, deleted_flag, delete_case, case_size);
        return root;
    }

    *deleted_flag = 1;
    // Case 1: Leaf node
    if (root->left == NULL && root->right == NULL) {
        if (delete_case[0] == '\0') snprintf(delete_case, case_size, "leaf");
        char pl_rel[96];
        snprintf(pl_rel, sizeof(pl_rel), "{\"freed_value\":%d,\"case\":\"leaf\"}", root->value);
        trace_add_event(tc, "RELEASE_NODE", nid, pl_rel, "{}");
        free(root);
        return NULL;
    }

    // Case 2: One child (right only or left only)
    if (root->left == NULL || root->right == NULL) {
        if (delete_case[0] == '\0') snprintf(delete_case, case_size, "one_child");
        tree_node_t *child = root->left ? root->left : root->right;
        char pl_link[128], pl_rel[96];
        snprintf(
            pl_link,
            sizeof(pl_link),
            "{\"deleted\":%d,\"promoted_child\":%d,\"side\":\"%s\"}",
            root->value,
            child->value,
            root->left ? "left" : "right"
        );
        trace_add_event(tc, "SET_CHILD", nid, pl_link, "{}");
        snprintf(pl_rel, sizeof(pl_rel), "{\"freed_value\":%d,\"case\":\"one_child\"}", root->value);
        trace_add_event(tc, "RELEASE_NODE", nid, pl_rel, "{}");
        free(root);
        return child;
    }

    // Case 3: Two children -> find inorder successor (smallest in right subtree)
    snprintf(delete_case, case_size, "two_children");
    tree_node_t *succ = root->right;
    while (succ->left != NULL) {
        tc->visits++;
        char snid[32], spl[96];
        snprintf(snid, sizeof(snid), "node-%d", succ->value);
        snprintf(spl, sizeof(spl), "{\"value\":%d,\"action\":\"find_successor\"}", succ->value);
        trace_add_event(tc, "VISIT_NODE", snid, spl, "{}");
        succ = succ->left;
    }
    tc->visits++;
    char snid[32], spl[96];
    snprintf(snid, sizeof(snid), "node-%d", succ->value);
    snprintf(spl, sizeof(spl), "{\"value\":%d,\"action\":\"successor_found\"}", succ->value);
    trace_add_event(tc, "VISIT_NODE", snid, spl, "{}");

    int succ_val = succ->value;
    char pl_rep[128];
    snprintf(pl_rep, sizeof(pl_rep), "{\"old_value\":%d,\"successor\":%d}", root->value, succ_val);
    trace_add_event(tc, "REPLACE_VALUE", nid, pl_rep, "{}");
    root->value = succ_val;

    int dummy = 0;
    char sub_case[32] = "";
    root->right = bst_delete_traced(root->right, succ_val, tc, &dummy, sub_case, sizeof(sub_case));
    return root;
}

STRUCTURAX_API char *structurax_tree_execute(
    const int *initial_values,
    int initial_count,
    int operation_type,
    int value
) {
    tree_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    int safe_count = initial_count;
    if (safe_count < 0) safe_count = 0;
    if (safe_count > MAX_TREE_NODES) safe_count = MAX_TREE_NODES;

    tree_node_t *root = NULL;
    int next_id = 1;
    for (int i = 0; i < safe_count; i++) {
        int inserted = 0;
        root = bst_insert_silent(root, next_id++, initial_values ? initial_values[i] : 0, &inserted);
    }

    char initial_state[12288];
    int empty_trav[1] = {0};
    format_tree_state(root, empty_trav, 0, 0, 0, 0, 0, "", initial_state, sizeof(initial_state));

    const char *op_name = "UNKNOWN";
    int is_valid = 1;
    char validation_msg[256] = "Tree operation completed successfully";
    int trav_order[MAX_TREE_NODES] = {0};
    int trav_count = 0;
    int has_found = 0;
    int found_val = 0;
    int has_result = 0;
    int result_val = 0;
    char delete_case[32] = "";

    switch ((tree_operation_type_t)operation_type) {
        case TREE_OP_CREATE: {
            op_name = "CREATE";
            free_tree(root);
            root = NULL;
            trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created_empty\"}", "{}");
            snprintf(validation_msg, sizeof(validation_msg), "Initialized empty Binary Search Tree (root = NULL)");
            break;
        }

        case TREE_OP_INSERT: {
            op_name = "INSERT";
            int current_sz = tree_size(root);
            if (current_sz >= MAX_TREE_NODES) {
                is_valid = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Tree limit reached (%d nodes max for studio clarity)", MAX_TREE_NODES);
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"capacity_limit\"}", "{}");
                break;
            }

            if (root == NULL) {
                root = create_node(next_id++, value);
                tc.allocations++;
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "node-%d", value);
                snprintf(pl, sizeof(pl), "{\"value\":%d,\"parent\":null,\"side\":\"root\"}", value);
                trace_add_event(&tc, "ALLOCATE_NODE", nid, pl, "{}");
                trace_add_event(&tc, "SET_CHILD", nid, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Inserted %d as BST root node", value);
            } else {
                tree_node_t *curr = root;
                tree_node_t *parent = NULL;
                int duplicate = 0;
                while (curr != NULL) {
                    tc.visits++;
                    char nid[32], pl[160];
                    snprintf(nid, sizeof(nid), "node-%d", curr->value);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}",
                        curr->value,
                        value,
                        value < curr->value ? "less" : (value > curr->value ? "greater" : "equal")
                    );
                    trace_add_event(&tc, "COMPARE", nid, pl, "{}");
                    parent = curr;
                    if (value == curr->value) {
                        duplicate = 1;
                        break;
                    }
                    curr = (value < curr->value) ? curr->left : curr->right;
                }

                if (duplicate) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Duplicate key %d ignored: standard BST keys must be unique", value);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_key\"}", "{}");
                } else if (parent != NULL) {
                    tree_node_t *node = create_node(next_id++, value);
                    tc.allocations++;
                    const char *side = (value < parent->value) ? "left" : "right";
                    if (value < parent->value) parent->left = node;
                    else parent->right = node;

                    char nid[32], pl[160];
                    snprintf(nid, sizeof(nid), "node-%d", value);
                    snprintf(
                        pl,
                        sizeof(pl),
                        "{\"value\":%d,\"parent\":%d,\"side\":\"%s\"}",
                        value,
                        parent->value,
                        side
                    );
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl, "{}");
                    trace_add_event(&tc, "SET_CHILD", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(
                        validation_msg,
                        sizeof(validation_msg),
                        "Inserted %d as %s child of %d",
                        value,
                        side,
                        parent->value
                    );
                }
            }
            break;
        }

        case TREE_OP_SEARCH: {
            op_name = "SEARCH";
            has_found = 1;
            if (!root) {
                is_valid = 0;
                found_val = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Cannot search for %d: BST is empty (root == NULL)", value);
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}", "{}");
                break;
            }

            tree_node_t *curr = root;
            while (curr != NULL) {
                tc.visits++;
                char nid[32], pl[160];
                snprintf(nid, sizeof(nid), "node-%d", curr->value);
                const char *cmp = value < curr->value ? "less" : (value > curr->value ? "greater" : "equal");
                snprintf(pl, sizeof(pl), "{\"current\":%d,\"target\":%d,\"comparison\":\"%s\"}", curr->value, value, cmp);
                trace_add_event(&tc, "COMPARE", nid, pl, "{}");

                if (value == curr->value) {
                    found_val = 1;
                    has_result = 1;
                    result_val = curr->value;
                    trace_add_event(&tc, "VISIT_NODE", nid, "{\"found\":true}", "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, "{\"found\":true}", "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Found %d in BST after %d node comparison(s)", value, tc.visits);
                    break;
                }
                curr = (value < curr->value) ? curr->left : curr->right;
            }

            if (!found_val) {
                is_valid = 0;
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Value %d not found in BST (reached NULL after %d comparisons)", value, tc.visits);
            }
            break;
        }

        case TREE_OP_DELETE: {
            op_name = "DELETE";
            if (!root) {
                is_valid = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Cannot delete %d: BST is empty (root == NULL)", value);
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"empty_tree\"}", "{}");
                break;
            }

            int deleted = 0;
            root = bst_delete_traced(root, value, &tc, &deleted, delete_case, sizeof(delete_case));
            if (!deleted) {
                is_valid = 0;
                snprintf(validation_msg, sizeof(validation_msg), "Delete skipped: %d does not exist in BST", value);
                trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"not_found\"}", "{}");
            } else {
                has_result = 1;
                result_val = value;
                char pl_done[128];
                snprintf(pl_done, sizeof(pl_done), "{\"deleted\":%d,\"case\":\"%s\"}", value, delete_case);
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl_done, "{}");
                snprintf(
                    validation_msg,
                    sizeof(validation_msg),
                    "Deleted %d using BST %s case",
                    value,
                    strcmp(delete_case, "two_children") == 0
                        ? "two-children (inorder successor)"
                        : (strcmp(delete_case, "one_child") == 0 ? "one-child promotion" : "leaf removal")
                );
            }
            break;
        }

        case TREE_OP_PREORDER: {
            op_name = "PREORDER";
            if (!root) {
                trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"empty\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Preorder traversal on empty tree: []");
            } else {
                emit_preorder(root, &tc, trav_order, &trav_count);
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"order\":\"preorder\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Preorder (Root -> Left -> Right) visited %d node(s)", trav_count);
            }
            break;
        }

        case TREE_OP_INORDER: {
            op_name = "INORDER";
            if (!root) {
                trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"empty\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Inorder traversal on empty tree: []");
            } else {
                emit_inorder(root, &tc, trav_order, &trav_count);
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"order\":\"inorder\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Inorder (Left -> Root -> Right) visited %d node(s) in sorted order", trav_count);
            }
            break;
        }

        case TREE_OP_POSTORDER: {
            op_name = "POSTORDER";
            if (!root) {
                trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"empty\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Postorder traversal on empty tree: []");
            } else {
                emit_postorder(root, &tc, trav_order, &trav_count);
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"order\":\"postorder\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Postorder (Left -> Right -> Root) visited %d node(s)", trav_count);
            }
            break;
        }

        case TREE_OP_LEVELORDER:
        default: {
            op_name = "LEVELORDER";
            if (!root) {
                trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"empty\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Level-order traversal on empty tree: []");
            } else {
                const tree_node_t *q[MAX_TREE_NODES + 4];
                int head = 0, tail = 0;
                q[tail++] = root;
                while (head < tail) {
                    const tree_node_t *curr = q[head++];
                    tc.visits++;
                    trav_order[trav_count++] = curr->value;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "node-%d", curr->value);
                    snprintf(pl, sizeof(pl), "{\"value\":%d,\"order\":\"levelorder\",\"step_rank\":%d}", curr->value, trav_count);
                    trace_add_event(&tc, "TRAVERSE_STEP", nid, pl, "{}");
                    if (curr->left && tail < MAX_TREE_NODES + 4) q[tail++] = curr->left;
                    if (curr->right && tail < MAX_TREE_NODES + 4) q[tail++] = curr->right;
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"order\":\"levelorder\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Level-order (BFS) visited %d node(s) top-to-bottom", trav_count);
            }
            break;
        }
    }

    char final_state[12288];
    format_tree_state(
        root,
        trav_order,
        trav_count,
        has_found,
        found_val,
        has_result,
        result_val,
        delete_case,
        final_state,
        sizeof(final_state)
    );

    free_tree(root);

    char *result_buffer = (char *)malloc(MAX_BUFFER_SIZE);
    if (!result_buffer) return NULL;

    char events_joined[MAX_BUFFER_SIZE - 26000] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) strncat(events_joined, ",", sizeof(events_joined) - strlen(events_joined) - 1);
        strncat(events_joined, tc.events[i], sizeof(events_joined) - strlen(events_joined) - 1);
    }
    strncat(events_joined, "]", sizeof(events_joined) - strlen(events_joined) - 1);

    int written = snprintf(
        result_buffer,
        MAX_BUFFER_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"tree-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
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
