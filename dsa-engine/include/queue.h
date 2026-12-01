#ifndef STRUCTURAX_QUEUE_H
#define STRUCTURAX_QUEUE_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    QUEUE_IMPL_LINEAR_ARRAY = 0,
    QUEUE_IMPL_LINKED = 1,
    QUEUE_IMPL_CIRCULAR = 2,
    QUEUE_IMPL_DEQUE = 3,
    QUEUE_IMPL_PRIORITY = 4
} queue_impl_type_t;

typedef enum {
    QUEUE_OP_CREATE = 0,
    QUEUE_OP_ENQUEUE = 1,
    QUEUE_OP_DEQUEUE = 2,
    QUEUE_OP_PEEK_FRONT = 3,
    QUEUE_OP_PEEK_REAR = 4,
    QUEUE_OP_IS_EMPTY = 5,
    QUEUE_OP_IS_FULL = 6,
    QUEUE_OP_DISPLAY = 7,
    QUEUE_OP_INSERT_FRONT = 8,
    QUEUE_OP_DELETE_REAR = 9
} queue_operation_type_t;

typedef struct queue_ll_node {
    int id;
    int value;
    struct queue_ll_node *next;
} queue_ll_node_t;

STRUCTURAX_API char *structurax_queue_execute(
    const int *initial_values,
    const int *initial_priorities,
    int initial_count,
    int impl_type,
    int capacity,
    int front_index,
    int rear_index,
    int operation_type,
    int value,
    int priority
);

#ifdef __cplusplus
}
#endif

#endif
