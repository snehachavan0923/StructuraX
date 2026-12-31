#include "segment_tree.h"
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
    /* 1. Prompt demo data: [180, 300, 120, 480, 240, 360, 60] */
    int week[] = {180, 300, 120, 480, 240, 360, 60};

    /* Build */
    char *r_build = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_BUILD, 0, 0, 0, 0);
    assert_contains(r_build, "\"valid\":true");
    assert_contains(r_build, "\"total_minutes\":1740");
    assert_contains(r_build, "BUILD_NODE");
    structurax_free_string(r_build);

    /* Full-range sum [0..6] = 1740 */
    char *r_full = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_RANGE_SUM, 0, 6, 0, 0);
    assert_contains(r_full, "\"valid\":true");
    assert_contains(r_full, "\"result_minutes\":1740");
    structurax_free_string(r_full);

    /* Partial-range sum Monday..Friday [0..4] = 1320 minutes (22 hours) */
    char *r_partial = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_RANGE_SUM, 0, 4, 0, 0);
    assert_contains(r_partial, "\"valid\":true");
    assert_contains(r_partial, "\"result_minutes\":1320");
    assert_contains(r_partial, "QUERY_HIT");
    structurax_free_string(r_partial);

    /* Single-element range [3..3] = 480 */
    char *r_single_range = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_RANGE_SUM, 3, 3, 0, 0);
    assert_contains(r_single_range, "\"valid\":true");
    assert_contains(r_single_range, "\"result_minutes\":480");
    structurax_free_string(r_single_range);

    /* Point update: Thursday (index 3) from 480 -> 180; total becomes 1440 */
    char *r_upd = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_POINT_UPDATE, 0, 0, 3, 180);
    assert_contains(r_upd, "\"valid\":true");
    assert_contains(r_upd, "\"total_minutes\":1440");
    assert_contains(r_upd, "UPDATE_LEAF");
    assert_contains(r_upd, "UPDATE_PARENT");
    structurax_free_string(r_upd);

    /* Updated week Monday..Friday [0..4] = 1020 minutes (17 hours) */
    int week_updated[] = {180, 300, 120, 180, 240, 360, 60};
    char *r_upd_q = structurax_segment_tree_execute(week_updated, 7, SEG_TREE_OP_RANGE_SUM, 0, 4, 0, 0);
    assert_contains(r_upd_q, "\"valid\":true");
    assert_contains(r_upd_q, "\"result_minutes\":1020");
    structurax_free_string(r_upd_q);

    /* Single-element array */
    int single[] = {95};
    char *r_one = structurax_segment_tree_execute(single, 1, SEG_TREE_OP_RANGE_SUM, 0, 0, 0, 0);
    assert_contains(r_one, "\"valid\":true");
    assert_contains(r_one, "\"result_minutes\":95");
    structurax_free_string(r_one);

    /* Zero values */
    int zeros[] = {0, 0, 150, 0, 45};
    char *r_zero = structurax_segment_tree_execute(zeros, 5, SEG_TREE_OP_RANGE_SUM, 0, 3, 0, 0);
    assert_contains(r_zero, "\"valid\":true");
    assert_contains(r_zero, "\"result_minutes\":150");
    structurax_free_string(r_zero);

    /* Invalid range handling (left > right and out-of-bounds) */
    char *r_inv_order = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_RANGE_SUM, 4, 2, 0, 0);
    assert_contains(r_inv_order, "\"valid\":false");
    assert_contains(r_inv_order, "invalid_range");
    structurax_free_string(r_inv_order);

    char *r_inv_oob = structurax_segment_tree_execute(week, 7, SEG_TREE_OP_RANGE_SUM, 0, 99, 0, 0);
    assert_contains(r_inv_oob, "\"valid\":false");
    assert_contains(r_inv_oob, "invalid_range");
    structurax_free_string(r_inv_oob);

    /* Invalid negative duration */
    int neg[] = {60, -10, 30};
    char *r_neg = structurax_segment_tree_execute(neg, 3, SEG_TREE_OP_BUILD, 0, 0, 0, 0);
    assert_contains(r_neg, "\"valid\":false");
    assert_contains(r_neg, "negative_duration");
    structurax_free_string(r_neg);

    /* Empty input handling */
    char *r_empty_build = structurax_segment_tree_execute(NULL, 0, SEG_TREE_OP_BUILD, 0, 0, 0, 0);
    assert_contains(r_empty_build, "\"valid\":true");
    assert_contains(r_empty_build, "\"size\":0");
    assert_contains(r_empty_build, "\"total_minutes\":0");
    structurax_free_string(r_empty_build);

    char *r_empty_query = structurax_segment_tree_execute(NULL, 0, SEG_TREE_OP_RANGE_SUM, 0, 0, 0, 0);
    assert_contains(r_empty_query, "\"valid\":false");
    assert_contains(r_empty_query, "empty_array");
    structurax_free_string(r_empty_query);

    /* Large input (4096 elements) */
    int *large = (int *)malloc(4096 * sizeof(int));
    assert(large != NULL);
    long long expected_sum = 0;
    for (int i = 0; i < 4096; i++) {
        large[i] = (i % 120) + 10;
        if (i >= 100 && i <= 3500) expected_sum += large[i];
    }
    char *r_large = structurax_segment_tree_execute(large, 4096, SEG_TREE_OP_RANGE_SUM, 100, 3500, 0, 0);
    char exp_buf[64];
    snprintf(exp_buf, sizeof(exp_buf), "\"result_minutes\":%lld", expected_sum);
    assert_contains(r_large, "\"valid\":true");
    assert_contains(r_large, exp_buf);
    structurax_free_string(r_large);
    free(large);

    /* Benchmark verification (8, 64, 512, 4096) with checksum match */
    char *r_bench = structurax_segment_tree_benchmark(NULL, 0, 200);
    assert_contains(r_bench, "\"size\":8");
    assert_contains(r_bench, "\"size\":64");
    assert_contains(r_bench, "\"size\":512");
    assert_contains(r_bench, "\"size\":4096");
    assert_contains(r_bench, "\"checksum_match\":true");
    structurax_free_string(r_bench);

    printf("All Segment Tree C11 unit tests passed!\n");
    return 0;
}
