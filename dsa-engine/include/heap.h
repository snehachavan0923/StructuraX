#ifndef STRUCTURAX_HEAP_H
#define STRUCTURAX_HEAP_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    HEAP_IMPL_MAX = 0,
    HEAP_IMPL_MIN = 1
} heap_impl_type_t;

typedef enum {
    HEAP_OP_CREATE = 0,
    HEAP_OP_INSERT = 1,
    HEAP_OP_EXTRACT = 2,
    HEAP_OP_PEEK = 3,
    HEAP_OP_BUILD = 4,
    HEAP_OP_HEAPSORT = 5,
    HEAP_OP_DISPLAY = 6
} heap_operation_type_t;

STRUCTURAX_API char *structurax_heap_execute(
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
