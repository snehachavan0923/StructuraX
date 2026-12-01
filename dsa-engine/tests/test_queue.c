#include "structurax_engine.h"
#include "queue.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_linear_and_linked_queue(void) {
    int init[] = {10, 20};

    // Linear enqueue at rear=2 -> [10,20,30]
    char *t = structurax_queue_execute(init, NULL, 2, QUEUE_IMPL_LINEAR_ARRAY, 4, 0, 1, QUEUE_OP_ENQUEUE, 30, 0);
    assert(t != NULL);
    assert(strstr(t, "\"rear_index\":2") != NULL);
    assert(strstr(t, "[10,20,30]") != NULL);
    structurax_free_string(t);

    // Linear enqueue false overflow when rear=3 (even if front=2)
    int tail[] = {30, 40};
    t = structurax_queue_execute(tail, NULL, 2, QUEUE_IMPL_LINEAR_ARRAY, 4, 2, 3, QUEUE_OP_ENQUEUE, 50, 0);
    assert(t != NULL);
    assert(strstr(t, "\"valid\":false") != NULL);
    assert(strstr(t, "Overflow") != NULL);
    structurax_free_string(t);

    // Linked dequeue frees 10
    t = structurax_queue_execute(init, NULL, 2, QUEUE_IMPL_LINKED, 0, 0, 1, QUEUE_OP_DEQUEUE, 0, 0);
    assert(t != NULL);
    assert(strstr(t, "RELEASE_NODE") != NULL);
    assert(strstr(t, "\"result_value\":10") != NULL);
    structurax_free_string(t);
}

static void test_circular_deque_priority(void) {
    // Circular wraparound: cap=4, front=2, active=[30,40] (slots 2,3 occupied; slots 0,1 free)
    // Enqueue 50 -> wraps rear to index 0!
    int circ[] = {30, 40};
    char *t = structurax_queue_execute(circ, NULL, 2, QUEUE_IMPL_CIRCULAR, 4, 2, 3, QUEUE_OP_ENQUEUE, 50, 0);
    assert(t != NULL);
    assert(strstr(t, "\"rear_index\":0") != NULL);
    assert(strstr(t, "\"wraparound\":true") != NULL);
    assert(strstr(t, "[50,null,30,40]") != NULL);
    structurax_free_string(t);

    // Deque insert front with wraparound (front=0 -> front=3)
    int dq[] = {10, 20};
    t = structurax_queue_execute(dq, NULL, 2, QUEUE_IMPL_DEQUE, 4, 0, 1, QUEUE_OP_INSERT_FRONT, 5, 0);
    assert(t != NULL);
    assert(strstr(t, "\"front_index\":3") != NULL);
    assert(strstr(t, "\"wraparound\":true") != NULL);
    assert(strstr(t, "[5,10,20]") != NULL);
    structurax_free_string(t);

    // Priority Queue insert (lower priority number = higher priority)
    int pv[] = {100, 300};
    int pp[] = {1, 4};
    t = structurax_queue_execute(pv, pp, 2, QUEUE_IMPL_PRIORITY, 5, 0, 1, QUEUE_OP_ENQUEUE, 200, 2);
    assert(t != NULL);
    assert(strstr(t, "[100,200,300]") != NULL);
    assert(strstr(t, "[1,2,4]") != NULL);
    structurax_free_string(t);
}

int main(void) {
    test_linear_and_linked_queue();
    test_circular_deque_priority();
    printf("All linear, linked, circular, deque, and priority queue C tests passed!\n");
    return 0;
}
