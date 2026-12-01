#include "heap.h"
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
    // 1. Empty underflow extract & peek
    char *empty_ext = structurax_heap_execute(NULL, 0, HEAP_IMPL_MAX, 7, HEAP_OP_EXTRACT, 0);
    assert_contains(empty_ext, "\"valid\":false");
    assert_contains(empty_ext, "underflow");
    structurax_free_string(empty_ext);

    // 2. Single-element extract leaves empty
    int single[] = {42};
    char *one_ext = structurax_heap_execute(single, 1, HEAP_IMPL_MIN, 7, HEAP_OP_EXTRACT, 0);
    assert_contains(one_ext, "\"valid\":true");
    assert_contains(one_ext, "\"result_value\":42");
    assert_contains(one_ext, "\"is_empty\":true");
    structurax_free_string(one_ext);

    // 3. Max heap insert sift up + duplicate value + overflow
    int max_base[] = {50, 30, 40, 10, 20};
    char *ins_max = structurax_heap_execute(max_base, 5, HEAP_IMPL_MAX, 7, HEAP_OP_INSERT, 60);
    assert_contains(ins_max, "\"valid\":true");
    assert_contains(ins_max, "\"nodes\":[60,30,50,10,20,40]");
    structurax_free_string(ins_max);

    int full_arr[] = {50, 30, 40};
    char *ovf = structurax_heap_execute(full_arr, 3, HEAP_IMPL_MAX, 3, HEAP_OP_INSERT, 99);
    assert_contains(ovf, "\"valid\":false");
    assert_contains(ovf, "overflow");
    structurax_free_string(ovf);

    // 4. Min heap build bottom-up with duplicates
    int raw[] = {30, 10, 20, 10, 5};
    char *built_min = structurax_heap_execute(raw, 5, HEAP_IMPL_MIN, 10, HEAP_OP_BUILD, 0);
    assert_contains(built_min, "\"valid\":true");
    assert_contains(built_min, "\"nodes\":[5,10,20,30,10]");
    structurax_free_string(built_min);

    // 5. Heap sort (Max heap produces ascending array)
    int sort_in[] = {4, 10, 3, 5, 1};
    char *sorted = structurax_heap_execute(sort_in, 5, HEAP_IMPL_MAX, 10, HEAP_OP_HEAPSORT, 0);
    assert_contains(sorted, "\"valid\":true");
    assert_contains(sorted, "\"nodes\":[1,3,4,5,10]");
    assert_contains(sorted, "\"sorted_from\":0");
    structurax_free_string(sorted);

    printf("All heap C unit tests passed!\n");
    return 0;
}
