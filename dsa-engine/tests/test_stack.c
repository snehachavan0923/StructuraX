#include "structurax_engine.h"
#include "stack.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_array_stack(void) {
    int init[] = {10, 20};

    // 1. Push within capacity (cap=3 -> [10, 20, 30], top_index=2)
    char *trace = structurax_stack_execute(init, 2, STACK_IMPL_ARRAY, 3, STACK_OP_PUSH, 30);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"PUSH\"") != NULL);
    assert(strstr(trace, "\"top_index\":2") != NULL);
    assert(strstr(trace, "\"is_full\":true") != NULL);
    assert(strstr(trace, "[10,20,30]") != NULL);
    structurax_free_string(trace);

    // 2. Push overflow when full
    int full_arr[] = {10, 20, 30};
    trace = structurax_stack_execute(full_arr, 3, STACK_IMPL_ARRAY, 3, STACK_OP_PUSH, 40);
    assert(trace != NULL);
    assert(strstr(trace, "\"valid\":false") != NULL);
    assert(strstr(trace, "OPERATION_ERROR") != NULL);
    assert(strstr(trace, "Overflow") != NULL);
    structurax_free_string(trace);

    // 3. Pop -> [10], result_value=20
    trace = structurax_stack_execute(init, 2, STACK_IMPL_ARRAY, 5, STACK_OP_POP, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"POP\"") != NULL);
    assert(strstr(trace, "\"result_value\":20") != NULL);
    assert(strstr(trace, "\"top_index\":0") != NULL);
    structurax_free_string(trace);

    // 4. Pop underflow on empty stack
    trace = structurax_stack_execute(NULL, 0, STACK_IMPL_ARRAY, 5, STACK_OP_POP, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"valid\":false") != NULL);
    assert(strstr(trace, "Underflow") != NULL);
    structurax_free_string(trace);

    // 5. Peek, isEmpty, isFull, Display
    trace = structurax_stack_execute(init, 2, STACK_IMPL_ARRAY, 5, STACK_OP_PEEK, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"result_value\":20") != NULL);
    structurax_free_string(trace);

    trace = structurax_stack_execute(NULL, 0, STACK_IMPL_ARRAY, 5, STACK_OP_IS_EMPTY, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"result\":true") != NULL);
    structurax_free_string(trace);
}

static void test_linked_stack(void) {
    int init[] = {10, 20, 30};

    // 1. Linked Push -> [10, 20, 30, 40]
    char *trace = structurax_stack_execute(init, 3, STACK_IMPL_LINKED, 0, STACK_OP_PUSH, 40);
    assert(trace != NULL);
    assert(strstr(trace, "\"impl\":\"linked_list\"") != NULL);
    assert(strstr(trace, "ALLOCATE_NODE") != NULL);
    assert(strstr(trace, "SET_NEXT") != NULL);
    assert(strstr(trace, "UPDATE_TOP") != NULL);
    assert(strstr(trace, "[10,20,30,40]") != NULL);
    structurax_free_string(trace);

    // 2. Linked Pop -> frees 30, leaves [10, 20]
    trace = structurax_stack_execute(init, 3, STACK_IMPL_LINKED, 0, STACK_OP_POP, 0);
    assert(trace != NULL);
    assert(strstr(trace, "RELEASE_NODE") != NULL);
    assert(strstr(trace, "\"result_value\":30") != NULL);
    assert(strstr(trace, "[10,20]") != NULL);
    structurax_free_string(trace);

    // 3. Linked Underflow
    trace = structurax_stack_execute(NULL, 0, STACK_IMPL_LINKED, 0, STACK_OP_PEEK, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"valid\":false") != NULL);
    assert(strstr(trace, "Underflow") != NULL);
    structurax_free_string(trace);

    // 4. Linked isFull -> unbounded
    trace = structurax_stack_execute(init, 3, STACK_IMPL_LINKED, 0, STACK_OP_IS_FULL, 0);
    assert(trace != NULL);
    assert(strstr(trace, "\"unbounded\":true") != NULL);
    structurax_free_string(trace);
}

int main(void) {
    test_array_stack();
    test_linked_stack();
    printf("All array and linked-list stack C engine tests passed!\n");
    return 0;
}
