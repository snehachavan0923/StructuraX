#include "advanced_trees.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void assert_contains(const char *haystack, const char *needle) {
    if (!haystack || !strstr(haystack, needle)) {
        fprintf(stderr, "Assertion failed: expected '%s' in:\n%s\n", needle, haystack ? haystack : "(null)");
        assert(0);
    }
}

int main(void) {
    /* 1. AVL: LL, RR, LR, RL rotations + delete rebalance + duplicate rejection */
    int avl_ll[] = {30, 20};
    char *r_ll = structurax_advanced_tree_execute(avl_ll, 2, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_INSERT, 10, NULL);
    assert_contains(r_ll, "\"rotation\":\"LL\"");
    assert_contains(r_ll, "\"before_rotation_nodes\"");
    assert_contains(r_ll, "\"nodes\":[10,20,30]");
    structurax_free_string(r_ll);

    int avl_rr[] = {10, 20};
    char *r_rr = structurax_advanced_tree_execute(avl_rr, 2, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_INSERT, 30, NULL);
    assert_contains(r_rr, "\"rotation\":\"RR\"");
    structurax_free_string(r_rr);

    int avl_lr[] = {30, 10};
    char *r_lr = structurax_advanced_tree_execute(avl_lr, 2, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_INSERT, 20, NULL);
    assert_contains(r_lr, "\"rotation\":\"LR\"");
    assert_contains(r_lr, "\"nodes\":[10,20,30]");
    structurax_free_string(r_lr);

    int avl_rl[] = {10, 30};
    char *r_rl = structurax_advanced_tree_execute(avl_rl, 2, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_INSERT, 20, NULL);
    assert_contains(r_rl, "\"rotation\":\"RL\"");
    structurax_free_string(r_rl);

    int avl_del[] = {20, 10, 30, 40};
    char *r_avl_del = structurax_advanced_tree_execute(avl_del, 4, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_DELETE, 10, NULL);
    assert_contains(r_avl_del, "\"valid\":true");
    assert_contains(r_avl_del, "\"rotation\":\"RR\"");
    structurax_free_string(r_avl_del);

    char *r_avl_dup = structurax_advanced_tree_execute(avl_del, 4, NULL, NULL, ADV_TREE_AVL, 2, ADV_OP_INSERT, 30, NULL);
    assert_contains(r_avl_dup, "\"valid\":false");
    assert_contains(r_avl_dup, "duplicate_key");
    structurax_free_string(r_avl_dup);

    /* 2. B-Tree Order 3 & 4: splitting, cascading splits, search, delete redistribute & merge */
    int bt_base[] = {10, 20};
    char *r_bt_split = structurax_advanced_tree_execute(bt_base, 2, NULL, NULL, ADV_TREE_BTREE, 3, ADV_OP_INSERT, 30, NULL);
    assert_contains(r_bt_split, "SPLIT_NODE");
    assert_contains(r_bt_split, "\"height\":1");
    structurax_free_string(r_bt_split);

    int bt_casc[] = {10, 20, 30, 40, 50, 60};
    char *r_bt_casc = structurax_advanced_tree_execute(bt_casc, 6, NULL, NULL, ADV_TREE_BTREE, 3, ADV_OP_INSERT, 70, NULL);
    assert_contains(r_bt_casc, "\"height\":2");
    structurax_free_string(r_bt_casc);

    int bt_del_in[] = {10, 20, 30, 40, 50};
    char *r_bt_del = structurax_advanced_tree_execute(bt_del_in, 5, NULL, NULL, ADV_TREE_BTREE, 3, ADV_OP_DELETE, 10, NULL);
    assert_contains(r_bt_del, "\"valid\":true");
    assert_contains(r_bt_del, "\"nodes\":[20,30,40,50]");
    structurax_free_string(r_bt_del);

    int bt_o4[] = {10, 20, 30};
    char *r_bt_o4 = structurax_advanced_tree_execute(bt_o4, 3, NULL, NULL, ADV_TREE_BTREE, 4, ADV_OP_INSERT, 40, NULL);
    assert_contains(r_bt_o4, "SPLIT_NODE");
    assert_contains(r_bt_o4, "\"order\":4");
    structurax_free_string(r_bt_o4);

    /* 3. B+ Tree: leaf split, internal split, leaf links, range scan, deletion */
    int bp_base[] = {10, 20};
    char *r_bp_split = structurax_advanced_tree_execute(bp_base, 2, NULL, NULL, ADV_TREE_BPLUS, 3, ADV_OP_INSERT, 30, NULL);
    assert_contains(r_bp_split, "SPLIT_LEAF");
    assert_contains(r_bp_split, "\"leaf_chain\":[");
    structurax_free_string(r_bp_split);

    int bp_many[] = {10, 20, 30, 40, 50};
    char *r_bp_scan = structurax_advanced_tree_execute(bp_many, 5, NULL, NULL, ADV_TREE_BPLUS, 3, ADV_OP_RANGE_SCAN, 20, NULL);
    assert_contains(r_bp_scan, "LEAF_LINK_STEP");
    assert_contains(r_bp_scan, "\"scan_values\":[20,30,40,50]");
    structurax_free_string(r_bp_scan);

    char *r_bp_del = structurax_advanced_tree_execute(bp_many, 5, NULL, NULL, ADV_TREE_BPLUS, 3, ADV_OP_DELETE, 10, NULL);
    assert_contains(r_bp_del, "\"valid\":true");
    assert_contains(r_bp_del, "\"nodes\":[20,30,40,50]");
    structurax_free_string(r_bp_del);

    /* 4. Splay Tree: Zig, Zig-Zig, Zig-Zag, search hit & miss, delete */
    int sp_base[] = {30, 20, 10};
    char *r_sp_srch = structurax_advanced_tree_execute(sp_base, 3, NULL, NULL, ADV_TREE_SPLAY, 2, ADV_OP_SEARCH, 30, NULL);
    assert_contains(r_sp_srch, "\"valid\":true");
    assert_contains(r_sp_srch, "\"found\":true");
    assert_contains(r_sp_srch, "ROTATE_");
    structurax_free_string(r_sp_srch);

    char *r_sp_miss = structurax_advanced_tree_execute(sp_base, 3, NULL, NULL, ADV_TREE_SPLAY, 2, ADV_OP_SEARCH, 999, NULL);
    assert_contains(r_sp_miss, "\"valid\":false");
    assert_contains(r_sp_miss, "\"found\":false");
    structurax_free_string(r_sp_miss);

    char *r_sp_del = structurax_advanced_tree_execute(sp_base, 3, NULL, NULL, ADV_TREE_SPLAY, 2, ADV_OP_DELETE, 20, NULL);
    assert_contains(r_sp_del, "\"valid\":true");
    assert_contains(r_sp_del, "\"nodes\":[10,30]");
    structurax_free_string(r_sp_del);

    /* 5. Trie: insert shared prefix, duplicate reject, exact vs prefix search, delete + prune */
    char *r_tr_ins = structurax_advanced_tree_execute(NULL, 0, "cat,car", NULL, ADV_TREE_TRIE, 26, ADV_OP_INSERT, 0, "cart");
    assert_contains(r_tr_ins, "\"valid\":true");
    assert_contains(r_tr_ins, "MARK_END");
    structurax_free_string(r_tr_ins);

    char *r_tr_dup = structurax_advanced_tree_execute(NULL, 0, "cat,car", NULL, ADV_TREE_TRIE, 26, ADV_OP_INSERT, 0, "car");
    assert_contains(r_tr_dup, "\"valid\":false");
    assert_contains(r_tr_dup, "duplicate_word");
    structurax_free_string(r_tr_dup);

    char *r_tr_pre = structurax_advanced_tree_execute(NULL, 0, "cat,car", NULL, ADV_TREE_TRIE, 26, ADV_OP_PREFIX_SEARCH, 0, "ca");
    assert_contains(r_tr_pre, "\"valid\":true");
    assert_contains(r_tr_pre, "\"prefix_match\":true");
    structurax_free_string(r_tr_pre);

    char *r_tr_not_exact = structurax_advanced_tree_execute(NULL, 0, "cat,car", NULL, ADV_TREE_TRIE, 26, ADV_OP_SEARCH, 0, "ca");
    assert_contains(r_tr_not_exact, "\"valid\":false");
    assert_contains(r_tr_not_exact, "\"found\":false");
    structurax_free_string(r_tr_not_exact);

    char *r_tr_del = structurax_advanced_tree_execute(NULL, 0, "cat,car", NULL, ADV_TREE_TRIE, 26, ADV_OP_DELETE, 0, "car");
    assert_contains(r_tr_del, "UNMARK_END");
    assert_contains(r_tr_del, "PRUNE_NODE");
    assert_contains(r_tr_del, "\"words\":[\"cat\"]");
    structurax_free_string(r_tr_del);

    /* Final word deletion & empty Trie */
    char *r_tr_last = structurax_advanced_tree_execute(NULL, 0, "cat", NULL, ADV_TREE_TRIE, 26, ADV_OP_DELETE, 0, "cat");
    assert_contains(r_tr_last, "\"size\":0");
    assert_contains(r_tr_last, "\"words\":[]");
    structurax_free_string(r_tr_last);

    /* Splay Zig-Zag explicit test: serialized chain 30(10(_,20(_,_)),_) -> access 20 */
    char *r_sp_zz = structurax_advanced_tree_execute(NULL, 0, NULL, "30(10(_,20(_,_)),_)", ADV_TREE_SPLAY, 2, ADV_OP_SEARCH, 20, NULL);
    assert_contains(r_sp_zz, "ROTATE_ZIG_ZAG");
    assert_contains(r_sp_zz, "\"rotation\":\"ZIG_ZAG\"");
    structurax_free_string(r_sp_zz);

    /* B-Tree merge underflow test: serialized Order 3 tree [20I([10L]|[30L])] delete 10 */
    char *r_bt_merge = structurax_advanced_tree_execute(NULL, 0, NULL, "[20I([10L]|[30L])]", ADV_TREE_BTREE, 3, ADV_OP_DELETE, 10, NULL);
    assert_contains(r_bt_merge, "MERGE_NODES");
    assert_contains(r_bt_merge, "\"nodes\":[20,30]");
    structurax_free_string(r_bt_merge);

    printf("All advanced trees C unit tests passed!\n");
    return 0;
}
