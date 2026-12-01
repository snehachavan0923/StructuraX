#ifndef STRUCTURAX_ADVANCED_TREES_H
#define STRUCTURAX_ADVANCED_TREES_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    ADV_TREE_AVL = 0,
    ADV_TREE_BTREE = 1,
    ADV_TREE_BPLUS = 2,
    ADV_TREE_SPLAY = 3,
    ADV_TREE_TRIE = 4
} adv_tree_type_t;

typedef enum {
    ADV_OP_CREATE = 0,
    ADV_OP_INSERT = 1,
    ADV_OP_SEARCH = 2,
    ADV_OP_DELETE = 3,
    ADV_OP_PREFIX_SEARCH = 4,
    ADV_OP_RANGE_SCAN = 5
} adv_tree_op_t;

STRUCTURAX_API char *structurax_advanced_tree_execute(
    const int *initial_values,
    int initial_count,
    const char *initial_words,
    const char *serialized_state,
    int impl_type,
    int order,
    int operation_type,
    int value,
    const char *word
);

#ifdef __cplusplus
}
#endif

#endif
