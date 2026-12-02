#ifndef STRUCTURAX_GRAPH_H
#define STRUCTURAX_GRAPH_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

#define STRUCTURAX_GRAPH_MAX_VERTICES 12

typedef enum {
    GRAPH_OP_CREATE = 0,
    GRAPH_OP_ADD_VERTEX = 1,
    GRAPH_OP_REMOVE_VERTEX = 2,
    GRAPH_OP_ADD_EDGE = 3,
    GRAPH_OP_REMOVE_EDGE = 4,
    GRAPH_OP_BFS = 5,
    GRAPH_OP_DFS = 6,
    GRAPH_OP_CYCLE_DETECT = 7,
    GRAPH_OP_CONNECTED_COMPONENTS = 8,
    GRAPH_OP_DIJKSTRA = 9
} graph_op_t;

/*
 * Executes a native C11 graph operation and returns a malloc'd Schema 1.0.0
 * ExecutionTrace JSON string (caller frees via structurax_free_string).
 *
 * serialized_state format: "D=<0|1>;W=<0|1>;V=0,1,2;E=0-1:4,1-2:2"
 * Pass NULL or "" to initialize from empty state.
 */
STRUCTURAX_API char *structurax_graph_execute(
    const char *serialized_state,
    int directed,
    int weighted,
    int operation_type,
    int vertex_u,
    int vertex_v,
    int weight
);

#ifdef __cplusplus
}
#endif

#endif
