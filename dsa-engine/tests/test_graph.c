#include "graph.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void test_create_and_edit_undirected_weighted(void) {
    char *t1 = structurax_graph_execute(NULL, 0, 1, GRAPH_OP_CREATE, 3, 0, 0);
    assert(t1 != NULL);
    assert(strstr(t1, "\"schema_version\":\"1.0.0\"") != NULL);
    assert(strstr(t1, "\"directed\":false") != NULL);
    assert(strstr(t1, "\"weighted\":true") != NULL);
    assert(strstr(t1, "\"size\":3") != NULL);
    structurax_free_string(t1);

    /* Add edge 0-1 weight 5 in undirected weighted graph */
    char *t2 = structurax_graph_execute("D=0;W=1;V=0,1,2;E=", 0, 1, GRAPH_OP_ADD_EDGE, 0, 1, 5);
    assert(t2 != NULL);
    assert(strstr(t2, "\"valid\":true") != NULL);
    assert(strstr(t2, "\"adj_matrix\":{\"labels\":[0,1,2],\"rows\":[[null,5,null],[5,null,null],[null,null,null]]}") != NULL);
    assert(strstr(t2, "\"vertex\":0,\"neighbors\":[{\"to\":1,\"weight\":5}]") != NULL);
    assert(strstr(t2, "\"vertex\":1,\"neighbors\":[{\"to\":0,\"weight\":5}]") != NULL);
    structurax_free_string(t2);

    /* Reject duplicate edge */
    char *t3 = structurax_graph_execute("D=0;W=1;V=0,1;E=0-1:5", 0, 1, GRAPH_OP_ADD_EDGE, 1, 0, 5);
    assert(t3 != NULL);
    assert(strstr(t3, "\"valid\":false") != NULL);
    assert(strstr(t3, "\"duplicate_edge\"") != NULL);
    structurax_free_string(t3);

    /* Reject negative edge weight */
    char *t4 = structurax_graph_execute("D=0;W=1;V=0,1;E=", 0, 1, GRAPH_OP_ADD_EDGE, 0, 1, -3);
    assert(t4 != NULL);
    assert(strstr(t4, "\"valid\":false") != NULL);
    assert(strstr(t4, "\"negative_weight\"") != NULL);
    structurax_free_string(t4);

    /* Reject invalid vertex */
    char *t5 = structurax_graph_execute("D=0;W=0;V=0,1;E=", 0, 0, GRAPH_OP_ADD_EDGE, 0, 9, 1);
    assert(t5 != NULL);
    assert(strstr(t5, "\"valid\":false") != NULL);
    assert(strstr(t5, "\"invalid_vertex\"") != NULL);
    structurax_free_string(t5);

    /* Remove vertex clears incident edges */
    char *t6 = structurax_graph_execute("D=0;W=0;V=0,1,2;E=0-1:1,1-2:1", 0, 0, GRAPH_OP_REMOVE_VERTEX, 1, 0, 0);
    assert(t6 != NULL);
    assert(strstr(t6, "\"valid\":true") != NULL);
    assert(strstr(t6, "\"edge_count\":0") != NULL);
    assert(strstr(t6, "\"nodes\":[0,2]") != NULL);
    structurax_free_string(t6);
}

static void test_bfs_and_dfs_disconnected(void) {
    /* Undirected unweighted graph with isolated component {4} */
    const char *ser = "D=0;W=0;V=0,1,2,3,4;E=0-1:1,0-2:1,1-3:1";
    char *bfs = structurax_graph_execute(ser, 0, 0, GRAPH_OP_BFS, 0, 0, 0);
    assert(bfs != NULL);
    assert(strstr(bfs, "\"traversal_order\":[0,1,2,3]") != NULL);
    assert(strstr(bfs, "ENQUEUE_FRONTIER") != NULL);
    assert(strstr(bfs, "DEQUEUE_FRONTIER") != NULL);
    assert(strstr(bfs, "1 unreachable") != NULL);
    structurax_free_string(bfs);

    char *dfs = structurax_graph_execute(ser, 0, 0, GRAPH_OP_DFS, 0, 0, 0);
    assert(dfs != NULL);
    assert(strstr(dfs, "\"traversal_order\":[0,1,3,2]") != NULL);
    assert(strstr(dfs, "PUSH_STACK") != NULL);
    assert(strstr(dfs, "POP_STACK") != NULL);
    structurax_free_string(dfs);
}

static void test_cycle_detection_directed_and_undirected(void) {
    /* Directed acyclic DAG: 0->1, 0->2, 1->2 */
    char *dag = structurax_graph_execute("D=1;W=0;V=0,1,2;E=0-1:1,0-2:1,1-2:1", 1, 0, GRAPH_OP_CYCLE_DETECT, 0, 0, 0);
    assert(dag != NULL);
    assert(strstr(dag, "\"has_cycle\":false") != NULL);
    assert(strstr(dag, "DAG") != NULL);
    structurax_free_string(dag);

    /* Directed cyclic graph: 0->1->2->0 */
    char *dcyc = structurax_graph_execute("D=1;W=0;V=0,1,2;E=0-1:1,1-2:1,2-0:1", 1, 0, GRAPH_OP_CYCLE_DETECT, 0, 0, 0);
    assert(dcyc != NULL);
    assert(strstr(dcyc, "\"has_cycle\":true") != NULL);
    assert(strstr(dcyc, "DETECT_CYCLE") != NULL);
    assert(strstr(dcyc, "directed_back_edge") != NULL);
    structurax_free_string(dcyc);

    /* Undirected acyclic tree */
    char *utree = structurax_graph_execute("D=0;W=0;V=0,1,2;E=0-1:1,1-2:1", 0, 0, GRAPH_OP_CYCLE_DETECT, 0, 0, 0);
    assert(utree != NULL);
    assert(strstr(utree, "\"has_cycle\":false") != NULL);
    structurax_free_string(utree);

    /* Undirected cycle in second disconnected component {3,4,5} */
    char *ucyc = structurax_graph_execute("D=0;W=0;V=0,1,3,4,5;E=0-1:1,3-4:1,4-5:1,3-5:1", 0, 0, GRAPH_OP_CYCLE_DETECT, 0, 0, 0);
    assert(ucyc != NULL);
    assert(strstr(ucyc, "\"has_cycle\":true") != NULL);
    assert(strstr(ucyc, "undirected_cycle") != NULL);
    structurax_free_string(ucyc);
}

static void test_connected_components_and_dijkstra(void) {
    char *cc = structurax_graph_execute("D=0;W=0;V=0,1,2,3,4;E=0-1:1,2-3:1", 0, 0, GRAPH_OP_CONNECTED_COMPONENTS, 0, 0, 0);
    assert(cc != NULL);
    assert(strstr(cc, "\"component_count\":3") != NULL);
    assert(strstr(cc, "\"components\":[[0,1],[2,3],[4]]") != NULL);
    structurax_free_string(cc);

    /* Directed weighted graph: 0->1(4), 0->2(1), 2->1(2), 1->3(1), 4 isolated (INF) */
    const char *wser = "D=1;W=1;V=0,1,2,3,4;E=0-1:4,0-2:1,2-1:2,1-3:1";
    char *dijk = structurax_graph_execute(wser, 1, 1, GRAPH_OP_DIJKSTRA, 0, 0, 0);
    assert(dijk != NULL);
    assert(strstr(dijk, "\"valid\":true") != NULL);
    assert(strstr(dijk, "\"distances\":{\"v-0\":0,\"v-1\":3,\"v-2\":1,\"v-3\":4,\"v-4\":null}") != NULL);
    assert(strstr(dijk, "\"predecessors\":{\"v-0\":null,\"v-1\":2,\"v-2\":0,\"v-3\":1,\"v-4\":null}") != NULL);
    assert(strstr(dijk, "RELAX_EDGE") != NULL);
    structurax_free_string(dijk);

    /* Dijkstra rejects negative edge weights if supplied in serialized state */
    char *dneg = structurax_graph_execute("D=1;W=1;V=0,1;E=0-1:-2", 1, 1, GRAPH_OP_DIJKSTRA, 0, 0, 0);
    assert(dneg != NULL);
    assert(strstr(dneg, "\"valid\":false") != NULL);
    assert(strstr(dneg, "\"negative_weight\"") != NULL);
    structurax_free_string(dneg);
}

int main(void) {
    test_create_and_edit_undirected_weighted();
    test_bfs_and_dfs_disconnected();
    test_cycle_detection_directed_and_undirected();
    test_connected_components_and_dijkstra();
    printf("All graph C11 engine tests passed!\n");
    return 0;
}
