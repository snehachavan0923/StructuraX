#include "tree.h"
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
    // 1. Insert root into empty tree
    char *t1 = structurax_tree_execute(NULL, 0, TREE_OP_INSERT, 50);
    assert_contains(t1, "\"valid\":true");
    assert_contains(t1, "\"preorder\":[50]");
    assert_contains(t1, "\"height\":0");
    structurax_free_string(t1);

    // 2. Duplicate insert rejection
    int base[] = {50, 30, 70, 20, 40, 60, 80};
    char *t_dup = structurax_tree_execute(base, 7, TREE_OP_INSERT, 30);
    assert_contains(t_dup, "\"valid\":false");
    assert_contains(t_dup, "duplicate_key");
    structurax_free_string(t_dup);

    // 3. Search existing & missing
    char *t_found = structurax_tree_execute(base, 7, TREE_OP_SEARCH, 40);
    assert_contains(t_found, "\"valid\":true");
    assert_contains(t_found, "\"found\":true");
    structurax_free_string(t_found);

    char *t_miss = structurax_tree_execute(base, 7, TREE_OP_SEARCH, 99);
    assert_contains(t_miss, "\"valid\":false");
    assert_contains(t_miss, "\"found\":false");
    structurax_free_string(t_miss);

    // 4. Delete leaf (20), one-child, and two-children (30 -> replaced by 40, root 50 -> 60)
    char *t_del_leaf = structurax_tree_execute(base, 7, TREE_OP_DELETE, 20);
    assert_contains(t_del_leaf, "\"delete_case\":\"leaf\"");
    assert_contains(t_del_leaf, "\"inorder\":[30,40,50,60,70,80]");
    structurax_free_string(t_del_leaf);

    int one_child[] = {50, 30, 20};
    char *t_del_one = structurax_tree_execute(one_child, 3, TREE_OP_DELETE, 30);
    assert_contains(t_del_one, "\"delete_case\":\"one_child\"");
    assert_contains(t_del_one, "\"inorder\":[20,50]");
    structurax_free_string(t_del_one);

    char *t_del_two = structurax_tree_execute(base, 7, TREE_OP_DELETE, 50);
    assert_contains(t_del_two, "\"delete_case\":\"two_children\"");
    assert_contains(t_del_two, "\"root\":\"node-60\"");
    assert_contains(t_del_two, "\"inorder\":[20,30,40,60,70,80]");
    structurax_free_string(t_del_two);

    // 5. All four traversals
    char *t_pre = structurax_tree_execute(base, 7, TREE_OP_PREORDER, 0);
    assert_contains(t_pre, "\"traversal_order\":[50,30,20,40,70,60,80]");
    structurax_free_string(t_pre);

    char *t_in = structurax_tree_execute(base, 7, TREE_OP_INORDER, 0);
    assert_contains(t_in, "\"traversal_order\":[20,30,40,50,60,70,80]");
    structurax_free_string(t_in);

    char *t_post = structurax_tree_execute(base, 7, TREE_OP_POSTORDER, 0);
    assert_contains(t_post, "\"traversal_order\":[20,40,30,60,80,70,50]");
    structurax_free_string(t_post);

    char *t_lvl = structurax_tree_execute(base, 7, TREE_OP_LEVELORDER, 0);
    assert_contains(t_lvl, "\"traversal_order\":[50,30,70,20,40,60,80]");
    structurax_free_string(t_lvl);

    printf("All tree C unit tests passed!\n");
    return 0;
}
