#include "graph.h"
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define GRAPH_MAX_V STRUCTURAX_GRAPH_MAX_VERTICES
#define GRAPH_MAX_EVENTS 160
#define GRAPH_EVENT_LEN 768
#define GRAPH_BUF_SIZE 196608

typedef struct {
    char events[GRAPH_MAX_EVENTS][GRAPH_EVENT_LEN];
    int event_count;
    int visits;
    int allocations;
    int steps;
} graph_trace_t;

typedef struct {
    int directed;
    int weighted;
    int active[GRAPH_MAX_V];
    int edge_exists[GRAPH_MAX_V][GRAPH_MAX_V];
    int weights[GRAPH_MAX_V][GRAPH_MAX_V];
} graph_model_t;

static void safe_append(char *dst, size_t dst_sz, const char *src) {
    if (!dst || !src || dst_sz == 0) return;
    size_t cur = strlen(dst);
    if (cur + 1 >= dst_sz) return;
    snprintf(dst + cur, dst_sz - cur, "%s", src);
}

static void fmt_int_list(const int *arr, int count, char *out, size_t sz) {
    snprintf(out, sz, "[");
    for (int i = 0; i < count; i++) {
        char tmp[24];
        snprintf(tmp, sizeof(tmp), "%s%d", i == 0 ? "" : ",", arr[i]);
        safe_append(out, sz, tmp);
    }
    safe_append(out, sz, "]");
}

static void trace_emit(
    graph_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json,
    const char *pointers_json
) {
    if (!tc || tc->event_count >= GRAPH_MAX_EVENTS) return;
    tc->steps++;
    char nid_buf[64];
    if (node_id && node_id[0] != '\0') {
        snprintf(nid_buf, sizeof(nid_buf), "\"%s\"", node_id);
    } else {
        snprintf(nid_buf, sizeof(nid_buf), "null");
    }
    snprintf(
        tc->events[tc->event_count],
        GRAPH_EVENT_LEN,
        "{\"step\":%d,\"event_type\":\"%s\",\"node_id\":%s,\"payload\":%s,\"pointers\":%s,"
        "\"counters\":{\"visits\":%d,\"allocations\":%d}}",
        tc->steps,
        event_type,
        nid_buf,
        payload_json ? payload_json : "{}",
        pointers_json ? pointers_json : "{}",
        tc->visits,
        tc->allocations
    );
    tc->event_count++;
}

static void graph_init(graph_model_t *g, int directed, int weighted) {
    memset(g, 0, sizeof(*g));
    g->directed = directed ? 1 : 0;
    g->weighted = weighted ? 1 : 0;
}

static void graph_parse_serialized(graph_model_t *g, const char *ser, int directed, int weighted) {
    graph_init(g, directed, weighted);
    if (!ser || ser[0] == '\0') return;

    char copy[4096];
    snprintf(copy, sizeof(copy), "%s", ser);

    char *tok = strtok(copy, ";");
    while (tok) {
        if (strncmp(tok, "D=", 2) == 0) {
            g->directed = atoi(tok + 2) ? 1 : 0;
        } else if (strncmp(tok, "W=", 2) == 0) {
            g->weighted = atoi(tok + 2) ? 1 : 0;
        } else if (strncmp(tok, "V=", 2) == 0) {
            const char *p = tok + 2;
            while (*p != '\0') {
                while (*p == ',' || *p == ' ') p++;
                if (*p == '\0') break;
                int v = (int)strtol(p, (char **)&p, 10);
                if (v >= 0 && v < GRAPH_MAX_V) {
                    g->active[v] = 1;
                }
                while (*p != '\0' && *p != ',') p++;
            }
        } else if (strncmp(tok, "E=", 2) == 0) {
            const char *p = tok + 2;
            while (*p != '\0') {
                while (*p == ',' || *p == ' ') p++;
                if (*p == '\0') break;
                int u = -1, v = -1, w = 1;
                int consumed = 0;
                if (sscanf(p, "%d-%d:%d%n", &u, &v, &w, &consumed) == 3 && consumed > 0) {
                    /* weight parsed directly */
                } else if (sscanf(p, "%d-%d%n", &u, &v, &consumed) == 2 && consumed > 0) {
                    w = 1;
                } else {
                    break;
                }
                if (u >= 0 && u < GRAPH_MAX_V && v >= 0 && v < GRAPH_MAX_V) {
                    g->active[u] = 1;
                    g->active[v] = 1;
                    int eff_w = g->weighted ? w : 1;
                    g->edge_exists[u][v] = 1;
                    g->weights[u][v] = eff_w;
                    if (!g->directed) {
                        g->edge_exists[v][u] = 1;
                        g->weights[v][u] = eff_w;
                    }
                }
                p += consumed;
                while (*p != '\0' && *p != ',') p++;
            }
        }
        tok = strtok(NULL, ";");
    }
}

static void graph_serialize(const graph_model_t *g, char *out, size_t sz) {
    snprintf(out, sz, "D=%d;W=%d;V=", g->directed, g->weighted);
    int first_v = 1;
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (g->active[i]) {
            char tmp[16];
            snprintf(tmp, sizeof(tmp), "%s%d", first_v ? "" : ",", i);
            safe_append(out, sz, tmp);
            first_v = 0;
        }
    }
    safe_append(out, sz, ";E=");
    int first_e = 1;
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (!g->active[i]) continue;
        int j_start = g->directed ? 0 : i;
        for (int j = j_start; j < GRAPH_MAX_V; j++) {
            if (!g->active[j] || !g->edge_exists[i][j]) continue;
            char tmp[40];
            snprintf(tmp, sizeof(tmp), "%s%d-%d:%d", first_e ? "" : ",", i, j, g->weights[i][j]);
            safe_append(out, sz, tmp);
            first_e = 0;
        }
    }
}

static int collect_active_vertices(const graph_model_t *g, int *out_ids) {
    int cnt = 0;
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (g->active[i]) out_ids[cnt++] = i;
    }
    return cnt;
}

static int count_unique_edges(const graph_model_t *g) {
    int ecnt = 0;
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (!g->active[i]) continue;
        int j_start = g->directed ? 0 : i;
        for (int j = j_start; j < GRAPH_MAX_V; j++) {
            if (g->active[j] && g->edge_exists[i][j]) ecnt++;
        }
    }
    return ecnt;
}

typedef struct {
    int has_trav;
    int trav[GRAPH_MAX_V];
    int trav_cnt;
    int has_cycle_flag;
    int has_cycle;
    int cycle_path[GRAPH_MAX_V + 2];
    int cycle_len;
    int has_components;
    int comp_id[GRAPH_MAX_V];
    int comp_cnt;
    int has_dijkstra;
    int dist[GRAPH_MAX_V];
    int pred[GRAPH_MAX_V];
    int source;
} graph_algo_result_t;

static void format_graph_state(
    const graph_model_t *g,
    const graph_algo_result_t *res,
    char *out,
    size_t sz
) {
    int vids[GRAPH_MAX_V];
    int vcnt = collect_active_vertices(g, vids);
    int ecnt = count_unique_edges(g);

    char ser[2048];
    graph_serialize(g, ser, sizeof(ser));

    char v_ids_json[128];
    fmt_int_list(vids, vcnt, v_ids_json, sizeof(v_ids_json));

    char verts_json[4096] = "[";
    for (int idx = 0; idx < vcnt; idx++) {
        int u = vids[idx];
        int in_deg = 0, out_deg = 0;
        for (int k = 0; k < GRAPH_MAX_V; k++) {
            if (!g->active[k]) continue;
            if (g->edge_exists[u][k]) out_deg++;
            if (g->edge_exists[k][u]) in_deg++;
        }
        int deg = g->directed ? (in_deg + out_deg) : out_deg;
        if (!g->directed && g->edge_exists[u][u]) deg++;

        char dist_str[32] = "null";
        char pred_str[32] = "null";
        if (res && res->has_dijkstra) {
            if (res->dist[u] < INT_MAX) snprintf(dist_str, sizeof(dist_str), "%d", res->dist[u]);
            if (res->pred[u] >= 0) snprintf(pred_str, sizeof(pred_str), "%d", res->pred[u]);
        }
        int cid = (res && res->has_components) ? res->comp_id[u] : -1;

        char item[256];
        snprintf(
            item,
            sizeof(item),
            "%s{\"id\":\"v-%d\",\"index\":%d,\"label\":\"V%d\","
            "\"in_degree\":%d,\"out_degree\":%d,\"degree\":%d,"
            "\"component\":%d,\"dist\":%s,\"pred\":%s}",
            idx == 0 ? "" : ",",
            u,
            u,
            u,
            in_deg,
            out_deg,
            deg,
            cid,
            dist_str,
            pred_str
        );
        safe_append(verts_json, sizeof(verts_json), item);
    }
    safe_append(verts_json, sizeof(verts_json), "]");

    char edges_json[8192] = "[";
    int first_e = 1;
    for (int i = 0; i < vcnt; i++) {
        int u = vids[i];
        int j_start = g->directed ? 0 : i;
        for (int j = j_start; j < vcnt; j++) {
            int v = vids[j];
            if (!g->edge_exists[u][v]) continue;
            char item[128];
            snprintf(
                item,
                sizeof(item),
                "%s{\"id\":\"e-%d-%d\",\"from\":%d,\"to\":%d,\"weight\":%d}",
                first_e ? "" : ",",
                u,
                v,
                u,
                v,
                g->weights[u][v]
            );
            safe_append(edges_json, sizeof(edges_json), item);
            first_e = 0;
        }
    }
    safe_append(edges_json, sizeof(edges_json), "]");

    /* Adjacency Matrix */
    char matrix_json[4096];
    snprintf(matrix_json, sizeof(matrix_json), "{\"labels\":%s,\"rows\":[", v_ids_json);
    for (int i = 0; i < vcnt; i++) {
        int u = vids[i];
        safe_append(matrix_json, sizeof(matrix_json), i == 0 ? "[" : ",[");
        for (int j = 0; j < vcnt; j++) {
            int v = vids[j];
            char cell[24];
            if (!g->edge_exists[u][v]) {
                snprintf(cell, sizeof(cell), "%s%s", j == 0 ? "" : ",", g->weighted ? "null" : "0");
            } else {
                snprintf(cell, sizeof(cell), "%s%d", j == 0 ? "" : ",", g->weights[u][v]);
            }
            safe_append(matrix_json, sizeof(matrix_json), cell);
        }
        safe_append(matrix_json, sizeof(matrix_json), "]");
    }
    safe_append(matrix_json, sizeof(matrix_json), "]}");

    /* Adjacency List */
    char adj_list_json[8192] = "[";
    for (int i = 0; i < vcnt; i++) {
        int u = vids[i];
        char head[64];
        snprintf(head, sizeof(head), "%s{\"vertex\":%d,\"neighbors\":[", i == 0 ? "" : ",", u);
        safe_append(adj_list_json, sizeof(adj_list_json), head);
        int first_nb = 1;
        for (int j = 0; j < vcnt; j++) {
            int v = vids[j];
            if (!g->edge_exists[u][v]) continue;
            char nb[64];
            snprintf(
                nb,
                sizeof(nb),
                "%s{\"to\":%d,\"weight\":%d}",
                first_nb ? "" : ",",
                v,
                g->weights[u][v]
            );
            safe_append(adj_list_json, sizeof(adj_list_json), nb);
            first_nb = 0;
        }
        safe_append(adj_list_json, sizeof(adj_list_json), "]}");
    }
    safe_append(adj_list_json, sizeof(adj_list_json), "]");

    char extra[4096] = "";
    if (res && res->has_trav) {
        char tb[256];
        fmt_int_list(res->trav, res->trav_cnt, tb, sizeof(tb));
        safe_append(extra, sizeof(extra), ",\"traversal_order\":");
        safe_append(extra, sizeof(extra), tb);
    }
    if (res && res->has_cycle_flag) {
        char cb[256], cpath[256];
        fmt_int_list(res->cycle_path, res->cycle_len, cpath, sizeof(cpath));
        snprintf(
            cb,
            sizeof(cb),
            ",\"has_cycle\":%s,\"cycle_path\":%s",
            res->has_cycle ? "true" : "false",
            cpath
        );
        safe_append(extra, sizeof(extra), cb);
    }
    if (res && res->has_components) {
        char comps_json[2048];
        snprintf(comps_json, sizeof(comps_json), ",\"component_count\":%d,\"components\":[", res->comp_cnt);
        for (int c = 0; c < res->comp_cnt; c++) {
            safe_append(comps_json, sizeof(comps_json), c == 0 ? "[" : ",[");
            int fc = 1;
            for (int i = 0; i < vcnt; i++) {
                int u = vids[i];
                if (res->comp_id[u] == c) {
                    char tmp[16];
                    snprintf(tmp, sizeof(tmp), "%s%d", fc ? "" : ",", u);
                    safe_append(comps_json, sizeof(comps_json), tmp);
                    fc = 0;
                }
            }
            safe_append(comps_json, sizeof(comps_json), "]");
        }
        safe_append(comps_json, sizeof(comps_json), "]");
        safe_append(extra, sizeof(extra), comps_json);
    }
    if (res && res->has_dijkstra) {
        char db[512];
        snprintf(db, sizeof(db), ",\"source\":%d,\"distances\":{", res->source);
        for (int i = 0; i < vcnt; i++) {
            int u = vids[i];
            char entry[64];
            if (res->dist[u] < INT_MAX) {
                snprintf(entry, sizeof(entry), "%s\"v-%d\":%d", i == 0 ? "" : ",", u, res->dist[u]);
            } else {
                snprintf(entry, sizeof(entry), "%s\"v-%d\":null", i == 0 ? "" : ",", u);
            }
            safe_append(db, sizeof(db), entry);
        }
        safe_append(db, sizeof(db), "},\"predecessors\":{");
        for (int i = 0; i < vcnt; i++) {
            int u = vids[i];
            char entry[64];
            if (res->pred[u] >= 0) {
                snprintf(entry, sizeof(entry), "%s\"v-%d\":%d", i == 0 ? "" : ",", u, res->pred[u]);
            } else {
                snprintf(entry, sizeof(entry), "%s\"v-%d\":null", i == 0 ? "" : ",", u);
            }
            safe_append(db, sizeof(db), entry);
        }
        safe_append(db, sizeof(db), "}");
        safe_append(extra, sizeof(extra), db);
    }

    snprintf(
        out,
        sz,
        "{\"impl\":\"graph\",\"size\":%d,\"edge_count\":%d,"
        "\"directed\":%s,\"weighted\":%s,\"serialized\":\"%s\","
        "\"nodes\":%s,\"vertices\":%s,\"edges\":%s,"
        "\"adj_matrix\":%s,\"adj_list\":%s%s}",
        vcnt,
        ecnt,
        g->directed ? "true" : "false",
        g->weighted ? "true" : "false",
        ser,
        v_ids_json,
        verts_json,
        edges_json,
        matrix_json,
        adj_list_json,
        extra
    );
}

/* =========================================================================
 * GRAPH ALGORITHMS (BFS, DFS, CYCLE DETECTION, CONNECTED COMPONENTS, DIJKSTRA)
 * ========================================================================= */

static void run_bfs(const graph_model_t *g, int src, graph_trace_t *tc, graph_algo_result_t *res) {
    int visited[GRAPH_MAX_V];
    int queue[GRAPH_MAX_V * 2];
    int front = 0, rear = 0;
    memset(visited, 0, sizeof(visited));
    res->has_trav = 1;
    res->trav_cnt = 0;

    visited[src] = 1;
    queue[rear++] = src;

    {
        char nid[32], qstr[128], vstr[128], pl[320];
        snprintf(nid, sizeof(nid), "v-%d", src);
        fmt_int_list(queue + front, rear - front, qstr, sizeof(qstr));
        fmt_int_list(res->trav, res->trav_cnt, vstr, sizeof(vstr));
        snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"queue\":%s,\"visited\":%s}", src, qstr, vstr);
        trace_emit(tc, "ENQUEUE_FRONTIER", nid, pl, "{}");
    }

    while (front < rear) {
        int u = queue[front++];
        tc->visits++;
        res->trav[res->trav_cnt++] = u;

        char nid[32], qstr[128], vstr[128], pl[320];
        snprintf(nid, sizeof(nid), "v-%d", u);
        fmt_int_list(queue + front, rear - front, qstr, sizeof(qstr));
        fmt_int_list(res->trav, res->trav_cnt, vstr, sizeof(vstr));
        snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"queue\":%s,\"visited\":%s}", u, qstr, vstr);
        trace_emit(tc, "DEQUEUE_FRONTIER", nid, pl, "{}");

        for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
            if (!g->active[nb] || !g->edge_exists[u][nb]) continue;
            char e_pl[192], edge_ptr[96];
            snprintf(
                e_pl,
                sizeof(e_pl),
                "{\"from\":%d,\"to\":%d,\"already_visited\":%s}",
                u,
                nb,
                visited[nb] ? "true" : "false"
            );
            snprintf(edge_ptr, sizeof(edge_ptr), "{\"edge\":\"e-%d-%d\"}", u, nb);
            trace_emit(tc, "CHECK_EDGE", nid, e_pl, edge_ptr);

            if (!visited[nb]) {
                visited[nb] = 1;
                queue[rear++] = nb;
                char nbid[32], nq[128], nv[128], enq_pl[320];
                snprintf(nbid, sizeof(nbid), "v-%d", nb);
                fmt_int_list(queue + front, rear - front, nq, sizeof(nq));
                fmt_int_list(res->trav, res->trav_cnt, nv, sizeof(nv));
                snprintf(enq_pl, sizeof(enq_pl), "{\"vertex\":%d,\"queue\":%s,\"visited\":%s}", nb, nq, nv);
                trace_emit(tc, "ENQUEUE_FRONTIER", nbid, enq_pl, edge_ptr);
            }
        }
    }
}

static void dfs_rec(
    const graph_model_t *g,
    int u,
    int *visited,
    int *stack,
    int *sp,
    graph_trace_t *tc,
    graph_algo_result_t *res
) {
    visited[u] = 1;
    stack[(*sp)++] = u;
    res->trav[res->trav_cnt++] = u;
    tc->visits++;

    char nid[32], sstr[128], vstr[128], pl[320];
    snprintf(nid, sizeof(nid), "v-%d", u);
    fmt_int_list(stack, *sp, sstr, sizeof(sstr));
    fmt_int_list(res->trav, res->trav_cnt, vstr, sizeof(vstr));
    snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"stack\":%s,\"visited\":%s}", u, sstr, vstr);
    trace_emit(tc, "PUSH_STACK", nid, pl, "{}");
    trace_emit(tc, "VISIT_VERTEX", nid, pl, "{}");

    for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
        if (!g->active[nb] || !g->edge_exists[u][nb]) continue;
        char e_pl[192], eptr[96];
        snprintf(
            e_pl,
            sizeof(e_pl),
            "{\"from\":%d,\"to\":%d,\"already_visited\":%s}",
            u,
            nb,
            visited[nb] ? "true" : "false"
        );
        snprintf(eptr, sizeof(eptr), "{\"edge\":\"e-%d-%d\"}", u, nb);
        trace_emit(tc, "CHECK_EDGE", nid, e_pl, eptr);

        if (!visited[nb]) {
            dfs_rec(g, nb, visited, stack, sp, tc, res);
        }
    }

    (*sp)--;
    fmt_int_list(stack, *sp, sstr, sizeof(sstr));
    fmt_int_list(res->trav, res->trav_cnt, vstr, sizeof(vstr));
    snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"stack\":%s,\"visited\":%s}", u, sstr, vstr);
    trace_emit(tc, "POP_STACK", nid, pl, "{}");
}

static void run_dfs(const graph_model_t *g, int src, graph_trace_t *tc, graph_algo_result_t *res) {
    int visited[GRAPH_MAX_V];
    int stack[GRAPH_MAX_V];
    int sp = 0;
    memset(visited, 0, sizeof(visited));
    res->has_trav = 1;
    res->trav_cnt = 0;
    dfs_rec(g, src, visited, stack, &sp, tc, res);
}

static int cycle_directed_rec(
    const graph_model_t *g,
    int u,
    int *color,
    int *parent_arr,
    graph_trace_t *tc,
    graph_algo_result_t *res
) {
    color[u] = 1;
    tc->visits++;
    char nid[32], pl[160];
    snprintf(nid, sizeof(nid), "v-%d", u);
    snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"state\":\"visiting\"}", u);
    trace_emit(tc, "VISIT_VERTEX", nid, pl, "{}");

    for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
        if (!g->active[nb] || !g->edge_exists[u][nb]) continue;
        char e_pl[192], eptr[96];
        snprintf(e_pl, sizeof(e_pl), "{\"from\":%d,\"to\":%d,\"target_color\":%d}", u, nb, color[nb]);
        snprintf(eptr, sizeof(eptr), "{\"edge\":\"e-%d-%d\"}", u, nb);
        trace_emit(tc, "CHECK_EDGE", nid, e_pl, eptr);

        if (color[nb] == 1) {
            res->has_cycle = 1;
            int rev[GRAPH_MAX_V];
            int rlen = 0;
            int cur = u;
            while (cur >= 0 && rlen < GRAPH_MAX_V) {
                rev[rlen++] = cur;
                if (cur == nb) break;
                cur = parent_arr[cur];
            }
            res->cycle_len = 0;
            for (int k = rlen - 1; k >= 0; k--) {
                res->cycle_path[res->cycle_len++] = rev[k];
            }
            res->cycle_path[res->cycle_len++] = nb;
            char cpath[128], cpl[256];
            fmt_int_list(res->cycle_path, res->cycle_len, cpath, sizeof(cpath));
            snprintf(
                cpl,
                sizeof(cpl),
                "{\"from\":%d,\"to\":%d,\"kind\":\"directed_back_edge\",\"cycle\":%s}",
                u,
                nb,
                cpath
            );
            trace_emit(tc, "DETECT_CYCLE", nid, cpl, eptr);
            return 1;
        }
        if (color[nb] == 0) {
            parent_arr[nb] = u;
            if (cycle_directed_rec(g, nb, color, parent_arr, tc, res)) return 1;
        }
    }

    color[u] = 2;
    return 0;
}

static int cycle_undirected_rec(
    const graph_model_t *g,
    int u,
    int parent,
    int *visited,
    int *parent_arr,
    graph_trace_t *tc,
    graph_algo_result_t *res
) {
    visited[u] = 1;
    parent_arr[u] = parent;
    tc->visits++;
    char nid[32], pl[160];
    snprintf(nid, sizeof(nid), "v-%d", u);
    snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"parent\":%d}", u, parent);
    trace_emit(tc, "VISIT_VERTEX", nid, pl, "{}");

    for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
        if (!g->active[nb] || !g->edge_exists[u][nb]) continue;
        char e_pl[192], eptr[96];
        snprintf(e_pl, sizeof(e_pl), "{\"from\":%d,\"to\":%d,\"parent\":%d}", u, nb, parent);
        snprintf(eptr, sizeof(eptr), "{\"edge\":\"e-%d-%d\"}", u, nb);
        trace_emit(tc, "CHECK_EDGE", nid, e_pl, eptr);

        if (!visited[nb]) {
            if (cycle_undirected_rec(g, nb, u, visited, parent_arr, tc, res)) return 1;
        } else if (nb != parent || nb == u) {
            res->has_cycle = 1;
            int rev[GRAPH_MAX_V];
            int rlen = 0;
            int cur = u;
            while (cur >= 0 && rlen < GRAPH_MAX_V) {
                rev[rlen++] = cur;
                if (cur == nb) break;
                cur = parent_arr[cur];
            }
            res->cycle_len = 0;
            for (int k = rlen - 1; k >= 0; k--) {
                res->cycle_path[res->cycle_len++] = rev[k];
            }
            res->cycle_path[res->cycle_len++] = nb;
            char cpath[128], cpl[256];
            fmt_int_list(res->cycle_path, res->cycle_len, cpath, sizeof(cpath));
            snprintf(
                cpl,
                sizeof(cpl),
                "{\"from\":%d,\"to\":%d,\"kind\":\"%s\",\"cycle\":%s}",
                u,
                nb,
                nb == u ? "self_loop" : "undirected_cycle",
                cpath
            );
            trace_emit(tc, "DETECT_CYCLE", nid, cpl, eptr);
            return 1;
        }
    }
    return 0;
}

static void run_cycle_detect(const graph_model_t *g, graph_trace_t *tc, graph_algo_result_t *res) {
    res->has_cycle_flag = 1;
    res->has_cycle = 0;
    res->cycle_len = 0;

    int parent_arr[GRAPH_MAX_V];
    for (int i = 0; i < GRAPH_MAX_V; i++) parent_arr[i] = -1;

    if (g->directed) {
        int color[GRAPH_MAX_V];
        memset(color, 0, sizeof(color));
        for (int u = 0; u < GRAPH_MAX_V; u++) {
            if (g->active[u] && color[u] == 0) {
                if (cycle_directed_rec(g, u, color, parent_arr, tc, res)) return;
            }
        }
    } else {
        int visited[GRAPH_MAX_V];
        memset(visited, 0, sizeof(visited));
        for (int u = 0; u < GRAPH_MAX_V; u++) {
            if (g->active[u] && !visited[u]) {
                if (cycle_undirected_rec(g, u, -1, visited, parent_arr, tc, res)) return;
            }
        }
    }
}

static void run_connected_components(
    const graph_model_t *g,
    graph_trace_t *tc,
    graph_algo_result_t *res
) {
    res->has_components = 1;
    res->comp_cnt = 0;
    for (int i = 0; i < GRAPH_MAX_V; i++) res->comp_id[i] = -1;

    int visited[GRAPH_MAX_V];
    memset(visited, 0, sizeof(visited));

    for (int s = 0; s < GRAPH_MAX_V; s++) {
        if (!g->active[s] || visited[s]) continue;
        int cid = res->comp_cnt++;
        int queue[GRAPH_MAX_V];
        int front = 0, rear = 0;
        visited[s] = 1;
        queue[rear++] = s;

        while (front < rear) {
            int u = queue[front++];
            tc->visits++;
            res->comp_id[u] = cid;
            char nid[32], pl[128];
            snprintf(nid, sizeof(nid), "v-%d", u);
            snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"component\":%d}", u, cid);
            trace_emit(tc, "ASSIGN_COMPONENT", nid, pl, "{}");

            for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
                if (!g->active[nb]) continue;
                int connected = g->edge_exists[u][nb] || (!g->directed && g->edge_exists[nb][u]) || (g->directed && g->edge_exists[nb][u]);
                if (connected && !visited[nb]) {
                    visited[nb] = 1;
                    queue[rear++] = nb;
                }
            }
        }
    }
}

static int fmt_dijkstra_map(
    const graph_model_t *g,
    const int *arr,
    int is_dist,
    char *out,
    size_t sz
) {
    snprintf(out, sz, "{");
    int first = 1;
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (!g->active[i]) continue;
        char entry[48];
        if (is_dist) {
            if (arr[i] < INT_MAX) snprintf(entry, sizeof(entry), "%s\"v-%d\":%d", first ? "" : ",", i, arr[i]);
            else snprintf(entry, sizeof(entry), "%s\"v-%d\":null", first ? "" : ",", i);
        } else {
            if (arr[i] >= 0) snprintf(entry, sizeof(entry), "%s\"v-%d\":%d", first ? "" : ",", i, arr[i]);
            else snprintf(entry, sizeof(entry), "%s\"v-%d\":null", first ? "" : ",", i);
        }
        safe_append(out, sz, entry);
        first = 0;
    }
    safe_append(out, sz, "}");
    return 0;
}

static int run_dijkstra(
    const graph_model_t *g,
    int src,
    graph_trace_t *tc,
    graph_algo_result_t *res,
    char *err_msg,
    size_t err_sz
) {
    for (int i = 0; i < GRAPH_MAX_V; i++) {
        if (!g->active[i]) continue;
        for (int j = 0; j < GRAPH_MAX_V; j++) {
            if (g->active[j] && g->edge_exists[i][j] && g->weights[i][j] < 0) {
                trace_emit(tc, "OPERATION_ERROR", NULL, "{\"error\":\"negative_weight\"}", "{}");
                snprintf(
                    err_msg,
                    err_sz,
                    "Dijkstra requires non-negative weights (found edge %d->%d weight %d)",
                    i,
                    j,
                    g->weights[i][j]
                );
                return 0;
            }
        }
    }

    int settled[GRAPH_MAX_V];
    memset(settled, 0, sizeof(settled));
    res->has_dijkstra = 1;
    res->source = src;
    res->has_trav = 1;
    res->trav_cnt = 0;

    for (int i = 0; i < GRAPH_MAX_V; i++) {
        res->dist[i] = INT_MAX;
        res->pred[i] = -1;
    }
    res->dist[src] = 0;

    for (int step = 0; step < GRAPH_MAX_V; step++) {
        int u = -1;
        int best = INT_MAX;
        for (int i = 0; i < GRAPH_MAX_V; i++) {
            if (g->active[i] && !settled[i] && res->dist[i] < best) {
                best = res->dist[i];
                u = i;
            }
        }
        if (u < 0) break;

        settled[u] = 1;
        res->trav[res->trav_cnt++] = u;
        tc->visits++;

        {
            char nid[32], dmap[256], pmap[256], pl[600];
            snprintf(nid, sizeof(nid), "v-%d", u);
            fmt_dijkstra_map(g, res->dist, 1, dmap, sizeof(dmap));
            fmt_dijkstra_map(g, res->pred, 0, pmap, sizeof(pmap));
            snprintf(
                pl,
                sizeof(pl),
                "{\"vertex\":%d,\"dist\":%d,\"distances\":%s,\"predecessors\":%s}",
                u,
                res->dist[u],
                dmap,
                pmap
            );
            trace_emit(tc, "VISIT_VERTEX", nid, pl, "{}");
        }

        for (int nb = 0; nb < GRAPH_MAX_V; nb++) {
            if (!g->active[nb] || !g->edge_exists[u][nb]) continue;
            int w = g->weights[u][nb];
            char nid[32], eptr[96], cpl[192];
            snprintf(nid, sizeof(nid), "v-%d", u);
            snprintf(eptr, sizeof(eptr), "{\"edge\":\"e-%d-%d\"}", u, nb);
            snprintf(cpl, sizeof(cpl), "{\"from\":%d,\"to\":%d,\"weight\":%d}", u, nb, w);
            trace_emit(tc, "CHECK_EDGE", nid, cpl, eptr);

            if (!settled[nb] && res->dist[u] != INT_MAX && res->dist[u] + w < res->dist[nb]) {
                res->dist[nb] = res->dist[u] + w;
                res->pred[nb] = u;
                char nbid[32], dmap[256], pmap[256], rpl[640];
                snprintf(nbid, sizeof(nbid), "v-%d", nb);
                fmt_dijkstra_map(g, res->dist, 1, dmap, sizeof(dmap));
                fmt_dijkstra_map(g, res->pred, 0, pmap, sizeof(pmap));
                snprintf(
                    rpl,
                    sizeof(rpl),
                    "{\"from\":%d,\"to\":%d,\"weight\":%d,\"new_dist\":%d,\"distances\":%s,\"predecessors\":%s}",
                    u,
                    nb,
                    w,
                    res->dist[nb],
                    dmap,
                    pmap
                );
                trace_emit(tc, "RELAX_EDGE", nbid, rpl, eptr);
            }
        }
    }
    return 1;
}

/* =========================================================================
 * PUBLIC ENTRYPOINT
 * ========================================================================= */

STRUCTURAX_API char *structurax_graph_execute(
    const char *serialized_state,
    int directed,
    int weighted,
    int operation_type,
    int vertex_u,
    int vertex_v,
    int weight
) {
    graph_model_t g;
    graph_parse_serialized(&g, serialized_state, directed, weighted);

    graph_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    graph_algo_result_t res;
    memset(&res, 0, sizeof(res));

    char initial_state[24576];
    char final_state[24576];
    format_graph_state(&g, NULL, initial_state, sizeof(initial_state));

    int is_valid = 1;
    const char *op_name = "CREATE";
    char msg[256] = "Graph operation complete";

    switch ((graph_op_t)operation_type) {
        case GRAPH_OP_CREATE:
            op_name = "CREATE";
            graph_init(&g, directed, weighted);
            if (vertex_u > 0) {
                int cap = vertex_u > GRAPH_MAX_V ? GRAPH_MAX_V : vertex_u;
                for (int i = 0; i < cap; i++) {
                    g.active[i] = 1;
                    tc.allocations++;
                }
            }
            trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{}");
            snprintf(
                msg,
                sizeof(msg),
                "Initialized %s %s graph (%d vertices)",
                g.directed ? "directed" : "undirected",
                g.weighted ? "weighted" : "unweighted",
                vertex_u > 0 ? (vertex_u > GRAPH_MAX_V ? GRAPH_MAX_V : vertex_u) : 0
            );
            break;

        case GRAPH_OP_ADD_VERTEX: {
            op_name = "ADD_VERTEX";
            int target = vertex_u;
            if (target < 0) {
                for (int i = 0; i < GRAPH_MAX_V; i++) {
                    if (!g.active[i]) {
                        target = i;
                        break;
                    }
                }
                if (target < 0) {
                    is_valid = 0;
                    trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"max_vertices\"}", "{}");
                    snprintf(msg, sizeof(msg), "Cannot add vertex: capacity limit (%d) reached", GRAPH_MAX_V);
                    break;
                }
            }
            if (target >= GRAPH_MAX_V) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_vertex\"}", "{}");
                snprintf(msg, sizeof(msg), "Vertex V%d out of valid bounds (0..%d)", target, GRAPH_MAX_V - 1);
            } else if (g.active[target]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_vertex\"}", "{}");
                snprintf(msg, sizeof(msg), "Vertex V%d already exists", target);
            } else {
                g.active[target] = 1;
                tc.allocations++;
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "v-%d", target);
                snprintf(pl, sizeof(pl), "{\"vertex\":%d,\"label\":\"V%d\"}", target, target);
                trace_emit(&tc, "ADD_VERTEX", nid, pl, "{}");
                trace_emit(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                snprintf(msg, sizeof(msg), "Added vertex V%d cleanly", target);
            }
            break;
        }

        case GRAPH_OP_REMOVE_VERTEX: {
            op_name = "REMOVE_VERTEX";
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_vertex\"}", "{}");
                snprintf(msg, sizeof(msg), "Cannot remove V%d: vertex not found", vertex_u);
            } else {
                for (int i = 0; i < GRAPH_MAX_V; i++) {
                    g.edge_exists[vertex_u][i] = 0;
                    g.edge_exists[i][vertex_u] = 0;
                    g.weights[vertex_u][i] = 0;
                    g.weights[i][vertex_u] = 0;
                }
                g.active[vertex_u] = 0;
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "v-%d", vertex_u);
                snprintf(pl, sizeof(pl), "{\"vertex\":%d}", vertex_u);
                trace_emit(&tc, "REMOVE_VERTEX", nid, pl, "{}");
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(msg, sizeof(msg), "Removed vertex V%d and incident edges", vertex_u);
            }
            break;
        }

        case GRAPH_OP_ADD_EDGE: {
            op_name = "ADD_EDGE";
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u] ||
                vertex_v < 0 || vertex_v >= GRAPH_MAX_V || !g.active[vertex_v]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_vertex\"}", "{}");
                snprintf(msg, sizeof(msg), "Invalid or inactive endpoints V%d -> V%d", vertex_u, vertex_v);
            } else if (g.weighted && weight < 0) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"negative_weight\"}", "{}");
                snprintf(msg, sizeof(msg), "Negative edge weight %d rejected on weighted graph", weight);
            } else if (g.edge_exists[vertex_u][vertex_v]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"duplicate_edge\"}", "{}");
                snprintf(msg, sizeof(msg), "Duplicate edge V%d %s V%d already exists", vertex_u, g.directed ? "->" : "--", vertex_v);
            } else {
                int eff_w = g.weighted ? weight : 1;
                g.edge_exists[vertex_u][vertex_v] = 1;
                g.weights[vertex_u][vertex_v] = eff_w;
                if (!g.directed) {
                    g.edge_exists[vertex_v][vertex_u] = 1;
                    g.weights[vertex_v][vertex_u] = eff_w;
                }
                tc.allocations++;
                char nid[32], pl[128], ptr[96];
                snprintf(nid, sizeof(nid), "v-%d", vertex_u);
                snprintf(pl, sizeof(pl), "{\"from\":%d,\"to\":%d,\"weight\":%d,\"directed\":%s}", vertex_u, vertex_v, eff_w, g.directed ? "true" : "false");
                snprintf(ptr, sizeof(ptr), "{\"edge\":\"e-%d-%d\"}", vertex_u, vertex_v);
                trace_emit(&tc, "ADD_EDGE", nid, pl, ptr);
                trace_emit(&tc, "OPERATION_COMPLETE", nid, pl, ptr);
                if (g.weighted) {
                    snprintf(msg, sizeof(msg), "Added %s edge V%d -> V%d (weight %d)", g.directed ? "directed" : "undirected", vertex_u, vertex_v, eff_w);
                } else {
                    snprintf(msg, sizeof(msg), "Added %s edge V%d %s V%d", g.directed ? "directed" : "undirected", vertex_u, g.directed ? "->" : "--", vertex_v);
                }
            }
            break;
        }

        case GRAPH_OP_REMOVE_EDGE: {
            op_name = "REMOVE_EDGE";
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u] ||
                vertex_v < 0 || vertex_v >= GRAPH_MAX_V || !g.active[vertex_v]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_vertex\"}", "{}");
                snprintf(msg, sizeof(msg), "Invalid vertex for edge removal (V%d, V%d)", vertex_u, vertex_v);
            } else if (!g.edge_exists[vertex_u][vertex_v]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"edge_not_found\"}", "{}");
                snprintf(msg, sizeof(msg), "Edge V%d -> V%d does not exist", vertex_u, vertex_v);
            } else {
                g.edge_exists[vertex_u][vertex_v] = 0;
                g.weights[vertex_u][vertex_v] = 0;
                if (!g.directed) {
                    g.edge_exists[vertex_v][vertex_u] = 0;
                    g.weights[vertex_v][vertex_u] = 0;
                }
                char nid[32], pl[96];
                snprintf(nid, sizeof(nid), "v-%d", vertex_u);
                snprintf(pl, sizeof(pl), "{\"from\":%d,\"to\":%d}", vertex_u, vertex_v);
                trace_emit(&tc, "REMOVE_EDGE", nid, pl, "{}");
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(msg, sizeof(msg), "Removed edge V%d %s V%d", vertex_u, g.directed ? "->" : "--", vertex_v);
            }
            break;
        }

        case GRAPH_OP_BFS: {
            op_name = "BFS";
            int vids[GRAPH_MAX_V], vcnt = collect_active_vertices(&g, vids);
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_source\"}", "{}");
                snprintf(msg, sizeof(msg), "Invalid BFS source vertex V%d", vertex_u);
            } else {
                run_bfs(&g, vertex_u, &tc, &res);
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"bfs_complete\"}", "{}");
                if (res.trav_cnt < vcnt) {
                    snprintf(msg, sizeof(msg), "BFS from V%d visited %d/%d vertices (%d unreachable)", vertex_u, res.trav_cnt, vcnt, vcnt - res.trav_cnt);
                } else {
                    snprintf(msg, sizeof(msg), "BFS from V%d visited all %d vertices", vertex_u, vcnt);
                }
            }
            break;
        }

        case GRAPH_OP_DFS: {
            op_name = "DFS";
            int vids[GRAPH_MAX_V], vcnt = collect_active_vertices(&g, vids);
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_source\"}", "{}");
                snprintf(msg, sizeof(msg), "Invalid DFS source vertex V%d", vertex_u);
            } else {
                run_dfs(&g, vertex_u, &tc, &res);
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"dfs_complete\"}", "{}");
                if (res.trav_cnt < vcnt) {
                    snprintf(msg, sizeof(msg), "DFS from V%d visited %d/%d vertices (%d unreachable)", vertex_u, res.trav_cnt, vcnt, vcnt - res.trav_cnt);
                } else {
                    snprintf(msg, sizeof(msg), "DFS from V%d visited all %d vertices", vertex_u, vcnt);
                }
            }
            break;
        }

        case GRAPH_OP_CYCLE_DETECT: {
            op_name = "CYCLE_DETECT";
            int vids[GRAPH_MAX_V], vcnt = collect_active_vertices(&g, vids);
            if (vcnt == 0) {
                res.has_cycle_flag = 1;
                res.has_cycle = 0;
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"has_cycle\":false}", "{}");
                snprintf(msg, sizeof(msg), "Empty graph has no cycles");
            } else {
                run_cycle_detect(&g, &tc, &res);
                trace_emit(&tc, "OPERATION_COMPLETE", NULL, res.has_cycle ? "{\"has_cycle\":true}" : "{\"has_cycle\":false}", "{}");
                if (res.has_cycle) {
                    snprintf(msg, sizeof(msg), "Cycle detected in %s graph!", g.directed ? "directed" : "undirected");
                } else {
                    snprintf(msg, sizeof(msg), "No cycle detected (%s acyclic)", g.directed ? "DAG" : "forest");
                }
            }
            break;
        }

        case GRAPH_OP_CONNECTED_COMPONENTS: {
            op_name = "CONNECTED_COMPONENTS";
            run_connected_components(&g, &tc, &res);
            trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"components_complete\"}", "{}");
            snprintf(
                msg,
                sizeof(msg),
                "Found %d %sconnected component(s)",
                res.comp_cnt,
                g.directed ? "weakly " : ""
            );
            break;
        }

        case GRAPH_OP_DIJKSTRA:
        default: {
            op_name = "DIJKSTRA";
            if (vertex_u < 0 || vertex_u >= GRAPH_MAX_V || !g.active[vertex_u]) {
                is_valid = 0;
                trace_emit(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"invalid_source\"}", "{}");
                snprintf(msg, sizeof(msg), "Invalid Dijkstra source vertex V%d", vertex_u);
            } else {
                if (!run_dijkstra(&g, vertex_u, &tc, &res, msg, sizeof(msg))) {
                    is_valid = 0;
                } else {
                    int vids[GRAPH_MAX_V], vcnt = collect_active_vertices(&g, vids);
                    trace_emit(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"dijkstra_complete\"}", "{}");
                    if (res.trav_cnt < vcnt) {
                        snprintf(msg, sizeof(msg), "Dijkstra from V%d settled %d/%d vertices (%d unreachable INF)", vertex_u, res.trav_cnt, vcnt, vcnt - res.trav_cnt);
                    } else {
                        snprintf(msg, sizeof(msg), "Dijkstra from V%d computed shortest paths to all %d vertices", vertex_u, vcnt);
                    }
                }
            }
            break;
        }
    }

    format_graph_state(&g, &res, final_state, sizeof(final_state));

    char *result_buf = (char *)malloc(GRAPH_BUF_SIZE);
    if (!result_buf) return NULL;

    char events_joined[GRAPH_BUF_SIZE - 56000] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) safe_append(events_joined, sizeof(events_joined), ",");
        safe_append(events_joined, sizeof(events_joined), tc.events[i]);
    }
    safe_append(events_joined, sizeof(events_joined), "]");

    int written = snprintf(
        result_buf,
        GRAPH_BUF_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"graph-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        op_name,
        tc.steps,
        op_name,
        initial_state,
        final_state,
        events_joined,
        is_valid ? "true" : "false",
        msg,
        tc.visits,
        tc.allocations,
        tc.steps
    );

    if (written < 0 || written >= GRAPH_BUF_SIZE) {
        free(result_buf);
        return NULL;
    }

    return result_buf;
}
