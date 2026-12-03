#ifndef STRUCTURAX_HASH_TABLE_H
#define STRUCTURAX_HASH_TABLE_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

#define STRUCTURAX_HASH_MIN_CAP 5
#define STRUCTURAX_HASH_MAX_CAP 19

typedef enum {
    HASH_IMPL_CHAINING = 0,
    HASH_IMPL_LINEAR = 1,
    HASH_IMPL_QUADRATIC = 2,
    HASH_IMPL_DOUBLE = 3
} hash_impl_t;

typedef enum {
    HASH_OP_CREATE = 0,
    HASH_OP_INSERT = 1,
    HASH_OP_SEARCH = 2,
    HASH_OP_DELETE = 3,
    HASH_OP_REHASH = 4
} hash_op_t;

/*
 * Executes a native C11 hash table operation across Separate Chaining,
 * Linear Probing, Quadratic Probing, or Double Hashing and returns a
 * malloc'd Schema 1.0.0 ExecutionTrace JSON string (caller frees via
 * structurax_free_string).
 */
STRUCTURAX_API char *structurax_hash_execute(
    const int *initial_values,
    int initial_count,
    const char *serialized_state,
    int impl_type,
    int capacity,
    int operation_type,
    int key,
    int value
);

#ifdef __cplusplus
}
#endif

#endif
