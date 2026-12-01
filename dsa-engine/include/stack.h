#ifndef STRUCTURAX_STACK_H
#define STRUCTURAX_STACK_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    STACK_IMPL_ARRAY = 0,
    STACK_IMPL_LINKED = 1
} stack_impl_type_t;

typedef enum {
    STACK_OP_CREATE = 0,
    STACK_OP_PUSH = 1,
    STACK_OP_POP = 2,
    STACK_OP_PEEK = 3,
    STACK_OP_IS_EMPTY = 4,
    STACK_OP_IS_FULL = 5,
    STACK_OP_DISPLAY = 6
} stack_operation_type_t;

typedef struct stack_ll_node {
    int id;
    int value;
    struct stack_ll_node *next;
} stack_ll_node_t;

STRUCTURAX_API char *structurax_stack_execute(
    const int *initial_values,
    int initial_count,
    int impl_type,
    int capacity,
    int operation_type,
    int value
);

#ifdef __cplusplus
}
#endif

#endif
