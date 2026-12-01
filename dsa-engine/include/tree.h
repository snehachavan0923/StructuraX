#ifndef STRUCTURAX_TREE_H
#define STRUCTURAX_TREE_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    TREE_OP_CREATE = 0,
    TREE_OP_INSERT = 1,
    TREE_OP_SEARCH = 2,
    TREE_OP_DELETE = 3,
    TREE_OP_PREORDER = 4,
    TREE_OP_INORDER = 5,
    TREE_OP_POSTORDER = 6,
    TREE_OP_LEVELORDER = 7
} tree_operation_type_t;

typedef struct tree_node {
    int id;
    int value;
    struct tree_node *left;
    struct tree_node *right;
} tree_node_t;

STRUCTURAX_API char *structurax_tree_execute(
    const int *initial_values,
    int initial_count,
    int operation_type,
    int value
);

#ifdef __cplusplus
}
#endif

#endif
