#include "queue.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_QUEUE_CAP 32
#define MAX_BUFFER_SIZE 65536
#define MAX_EVENTS 128

typedef struct {
    char events[MAX_EVENTS][512];
    int event_count;
    int visits;
    int allocations;
    int steps;
} queue_trace_t;

static void trace_add_event(
    queue_trace_t *tc,
    const char *event_type,
    const char *node_id,
    const char *payload_json,
    const char *pointers_json
) {
    if (tc->event_count >= MAX_EVENTS) return;
    tc->steps++;
    char node_field[64];
    if (node_id != NULL) {
        snprintf(node_field, sizeof(node_field), "\"%s\"", node_id);
    } else {
        snprintf(node_field, sizeof(node_field), "null");
    }

    snprintf(
        tc->events[tc->event_count],
        sizeof(tc->events[tc->event_count]),
        "{\"step\":%d,\"event_type\":\"%s\",\"node_id\":%s,\"payload\":%s,\"pointers\":%s,"
        "\"counters\":{\"visits\":%d,\"allocations\":%d}}",
        tc->steps,
        event_type,
        node_field,
        payload_json ? payload_json : "{}",
        pointers_json ? pointers_json : "{}",
        tc->visits,
        tc->allocations
    );
    tc->event_count++;
}

static void format_int_array(const int *arr, int count, char *out, size_t out_size) {
    snprintf(out, out_size, "[");
    for (int i = 0; i < count; i++) {
        char item[32];
        snprintf(item, sizeof(item), "%s%d", i == 0 ? "" : ",", arr[i]);
        strncat(out, item, out_size - strlen(out) - 1);
    }
    strncat(out, "]", out_size - strlen(out) - 1);
}

static void format_slots_array(
    const int *slots,
    const int *occupied,
    int capacity,
    char *out,
    size_t out_size
) {
    snprintf(out, out_size, "[");
    for (int i = 0; i < capacity; i++) {
        char item[32];
        if (occupied[i]) {
            snprintf(item, sizeof(item), "%s%d", i == 0 ? "" : ",", slots[i]);
        } else {
            snprintf(item, sizeof(item), "%snull", i == 0 ? "" : ",");
        }
        strncat(out, item, out_size - strlen(out) - 1);
    }
    strncat(out, "]", out_size - strlen(out) - 1);
}

static const char *impl_name(int impl_type) {
    switch ((queue_impl_type_t)impl_type) {
        case QUEUE_IMPL_LINEAR_ARRAY: return "linear_array";
        case QUEUE_IMPL_LINKED: return "linked_list";
        case QUEUE_IMPL_CIRCULAR: return "circular";
        case QUEUE_IMPL_DEQUE: return "deque";
        case QUEUE_IMPL_PRIORITY: return "priority";
        default: return "linear_array";
    }
}

static void format_queue_state(
    const int *active_vals,
    const int *active_prios,
    int size,
    const int *slots,
    const int *occupied,
    int capacity,
    int front_idx,
    int rear_idx,
    int impl_type,
    int has_result,
    int result_val,
    char *out,
    size_t out_size
) {
    char nodes_buf[1024];
    char prios_buf[1024];
    char slots_buf[1024];
    format_int_array(active_vals, size, nodes_buf, sizeof(nodes_buf));
    format_int_array(active_prios, size, prios_buf, sizeof(prios_buf));
    if (impl_type != QUEUE_IMPL_LINKED && capacity > 0) {
        format_slots_array(slots, occupied, capacity, slots_buf, sizeof(slots_buf));
    } else {
        snprintf(slots_buf, sizeof(slots_buf), "[]");
    }

    int is_empty = (size == 0);
    int is_full = 0;
    if (impl_type == QUEUE_IMPL_LINEAR_ARRAY) {
        is_full = (size > 0 && rear_idx >= capacity - 1);
    } else if (impl_type == QUEUE_IMPL_CIRCULAR || impl_type == QUEUE_IMPL_DEQUE || impl_type == QUEUE_IMPL_PRIORITY) {
        is_full = (size >= capacity);
    }

    char res_field[64] = "";
    if (has_result) {
        snprintf(res_field, sizeof(res_field), ",\"result_value\":%d", result_val);
    }

    snprintf(
        out,
        out_size,
        "{\"size\":%d,\"capacity\":%d,\"front_index\":%d,\"rear_index\":%d,"
        "\"impl\":\"%s\",\"is_empty\":%s,\"is_full\":%s%s,"
        "\"nodes\":%s,\"priorities\":%s,\"slots\":%s}",
        size,
        impl_type == QUEUE_IMPL_LINKED ? 0 : capacity,
        front_idx,
        rear_idx,
        impl_name(impl_type),
        is_empty ? "true" : "false",
        is_full ? "true" : "false",
        res_field,
        nodes_buf,
        prios_buf,
        slots_buf
    );
}

static void ll_free_all(queue_ll_node_t *front) {
    queue_ll_node_t *curr = front;
    while (curr != NULL) {
        queue_ll_node_t *next = curr->next;
        free(curr);
        curr = next;
    }
}

char *structurax_queue_execute(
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
) {
    (void)rear_index;
    queue_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    if (impl_type < QUEUE_IMPL_LINEAR_ARRAY || impl_type > QUEUE_IMPL_PRIORITY) {
        impl_type = QUEUE_IMPL_LINEAR_ARRAY;
    }

    int safe_cap = capacity;
    if (safe_cap < 1) safe_cap = 5;
    if (safe_cap > MAX_QUEUE_CAP) safe_cap = MAX_QUEUE_CAP;

    int safe_count = initial_count;
    if (safe_count < 0) safe_count = 0;
    if (safe_count > MAX_QUEUE_CAP) safe_count = MAX_QUEUE_CAP;
    if (impl_type != QUEUE_IMPL_LINKED && safe_count > safe_cap) {
        safe_count = safe_cap;
    }

    int active_vals[MAX_QUEUE_CAP] = {0};
    int active_prios[MAX_QUEUE_CAP] = {0};
    int slots[MAX_QUEUE_CAP] = {0};
    int occupied[MAX_QUEUE_CAP] = {0};

    for (int i = 0; i < safe_count; i++) {
        active_vals[i] = initial_values ? initial_values[i] : 0;
        active_prios[i] = initial_priorities ? initial_priorities[i] : (i + 1);
    }

    int front = -1;
    int rear = -1;

    if (impl_type == QUEUE_IMPL_LINEAR_ARRAY) {
        if (safe_count > 0) {
            front = (front_index >= 0 && front_index + safe_count <= safe_cap) ? front_index : 0;
            rear = front + safe_count - 1;
            for (int i = 0; i < safe_count; i++) {
                slots[front + i] = active_vals[i];
                occupied[front + i] = 1;
            }
        } else if (front_index >= 0 && front_index <= safe_cap) {
            front = -1;
            rear = -1;
        }
    } else if (impl_type == QUEUE_IMPL_CIRCULAR || impl_type == QUEUE_IMPL_DEQUE) {
        if (safe_count > 0) {
            front = (front_index >= 0 && front_index < safe_cap) ? front_index : 0;
            for (int i = 0; i < safe_count; i++) {
                int idx = (front + i) % safe_cap;
                slots[idx] = active_vals[i];
                occupied[idx] = 1;
            }
            rear = (front + safe_count - 1) % safe_cap;
        }
    } else if (impl_type == QUEUE_IMPL_PRIORITY) {
        // Keep sorted by priority ascending (FIFO for ties)
        for (int i = 0; i < safe_count - 1; i++) {
            for (int j = 0; j < safe_count - i - 1; j++) {
                if (active_prios[j] > active_prios[j + 1]) {
                    int tv = active_vals[j]; active_vals[j] = active_vals[j + 1]; active_vals[j + 1] = tv;
                    int tp = active_prios[j]; active_prios[j] = active_prios[j + 1]; active_prios[j + 1] = tp;
                }
            }
        }
        if (safe_count > 0) {
            front = 0;
            rear = safe_count - 1;
            for (int i = 0; i < safe_count; i++) {
                slots[i] = active_vals[i];
                occupied[i] = 1;
            }
        }
    } else {
        // LINKED LIST
        if (safe_count > 0) {
            front = 0;
            rear = safe_count - 1;
        }
    }

    char initial_state[4096];
    format_queue_state(
        active_vals,
        active_prios,
        safe_count,
        slots,
        occupied,
        safe_cap,
        front,
        rear,
        impl_type,
        0,
        0,
        initial_state,
        sizeof(initial_state)
    );

    const char *op_name = "UNKNOWN";
    int is_valid = 1;
    char validation_msg[256] = "Queue operation completed successfully";
    int has_result = 0;
    int result_val = 0;

    if (impl_type == QUEUE_IMPL_LINEAR_ARRAY) {
        switch ((queue_operation_type_t)operation_type) {
            case QUEUE_OP_CREATE: {
                op_name = "CREATE";
                front = -1; rear = -1; safe_count = 0;
                memset(occupied, 0, sizeof(occupied));
                trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":-1,\"rear\":-1,\"action\":\"init_linear\"}", "{\"front\":-1,\"rear\":-1}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty linear array queue (front = -1, rear = -1, cap = %d)", safe_cap);
                break;
            }
            case QUEUE_OP_ENQUEUE: {
                op_name = "ENQUEUE";
                if (rear >= safe_cap - 1 && safe_count > 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Linear Queue Overflow: rear (%d) reached max index (%d)%s", rear, safe_cap - 1, front > 0 ? " despite unused vacated front slots" : "");
                    char pl[160];
                    snprintf(pl, sizeof(pl), "{\"error\":\"overflow\",\"rear\":%d,\"front\":%d,\"capacity\":%d}", rear, front, safe_cap);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, pl, "{}");
                } else {
                    if (front == -1) {
                        front = 0;
                        rear = 0;
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":0,\"action\":\"first_enqueue\"}", "{\"front\":0,\"rear\":0}");
                    } else {
                        rear++;
                    }
                    char pl_r[128];
                    snprintf(pl_r, sizeof(pl_r), "{\"rear\":%d,\"action\":\"increment_rear\"}", rear);
                    trace_add_event(&tc, "UPDATE_REAR", NULL, pl_r, "{}");

                    slots[rear] = value;
                    occupied[rear] = 1;
                    active_vals[safe_count++] = value;
                    tc.allocations++;

                    char nid[32];
                    char pl_s[128];
                    snprintf(nid, sizeof(nid), "slot-%d", rear);
                    snprintf(pl_s, sizeof(pl_s), "{\"index\":%d,\"value\":%d,\"action\":\"store_rear\"}", rear, value);
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_s, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_s, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Enqueued %d at rear index %d (front = %d, rear = %d)", value, rear, front, rear);
                }
                break;
            }
            case QUEUE_OP_DEQUEUE: {
                op_name = "DEQUEUE";
                if (front == -1 || safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: cannot dequeue when queue is empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = slots[front];
                    tc.visits++;
                    char nid[32];
                    char pl_v[128];
                    snprintf(nid, sizeof(nid), "slot-%d", front);
                    snprintf(pl_v, sizeof(pl_v), "{\"index\":%d,\"value\":%d,\"action\":\"read_front\"}", front, result_val);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl_v, "{}");

                    occupied[front] = 0;
                    for (int i = 0; i < safe_count - 1; i++) active_vals[i] = active_vals[i + 1];
                    safe_count--;

                    if (front == rear) {
                        front = -1;
                        rear = -1;
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":-1,\"rear\":-1,\"action\":\"reset_empty\"}", "{}");
                    } else {
                        front++;
                        char pl_f[128];
                        snprintf(pl_f, sizeof(pl_f), "{\"front\":%d,\"rear\":%d,\"action\":\"advance_front\"}", front, rear);
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, pl_f, "{}");
                    }
                    char pl_done[128];
                    snprintf(pl_done, sizeof(pl_done), "{\"status\":\"dequeued\",\"dequeued_value\":%d}", result_val);
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl_done, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Dequeued %d from front (new front = %d, rear = %d)", result_val, front, rear);
                }
                break;
            }
            case QUEUE_OP_PEEK_FRONT: {
                op_name = "PEEK_FRONT";
                if (safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: queue is empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = slots[front];
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "slot-%d", front);
                    snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d,\"end\":\"front\"}", front, result_val);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Front element is %d at index %d", result_val, front);
                }
                break;
            }
            case QUEUE_OP_PEEK_REAR: {
                op_name = "PEEK_REAR";
                if (safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: queue is empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = slots[rear];
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "slot-%d", rear);
                    snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d,\"end\":\"rear\"}", rear, result_val);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Rear element is %d at index %d", result_val, rear);
                }
                break;
            }
            case QUEUE_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (safe_count == 0);
                char pl[128];
                snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s}", empty ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Linear queue is empty (front == -1)" : "Queue is not empty (%d items)", safe_count);
                break;
            }
            case QUEUE_OP_IS_FULL: {
                op_name = "IS_FULL";
                int full = (safe_count > 0 && rear >= safe_cap - 1);
                char pl[128];
                snprintf(pl, sizeof(pl), "{\"check\":\"is_full\",\"result\":%s}", full ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), full ? "Linear queue is FULL (rear == MAX - 1)" : "Linear queue is not full");
                break;
            }
            case QUEUE_OP_DISPLAY:
            default: {
                op_name = "DISPLAY";
                if (safe_count == 0) {
                    trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                } else {
                    for (int i = front; i <= rear; i++) {
                        tc.visits++;
                        char nid[32], pl[128];
                        snprintf(nid, sizeof(nid), "slot-%d", i);
                        snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d}", i, slots[i]);
                        trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    }
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d linear array queue element(s)", safe_count);
                break;
            }
        }
    } else if (impl_type == QUEUE_IMPL_LINKED) {
        queue_ll_node_t *ll_front = NULL;
        queue_ll_node_t *ll_rear = NULL;
        int next_id = 0;
        for (int i = 0; i < safe_count; i++) {
            queue_ll_node_t *n = (queue_ll_node_t *)malloc(sizeof(queue_ll_node_t));
            if (!n) { ll_free_all(ll_front); return NULL; }
            n->id = next_id++;
            n->value = active_vals[i];
            n->next = NULL;
            if (!ll_front) { ll_front = n; ll_rear = n; }
            else { ll_rear->next = n; ll_rear = n; }
        }

        switch ((queue_operation_type_t)operation_type) {
            case QUEUE_OP_CREATE: {
                op_name = "CREATE";
                ll_free_all(ll_front);
                ll_front = NULL; ll_rear = NULL;
                safe_count = 0; front = -1; rear = -1;
                trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"action\":\"init_linked\"}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty linked queue (front = NULL, rear = NULL)");
                break;
            }
            case QUEUE_OP_ENQUEUE: {
                op_name = "ENQUEUE";
                queue_ll_node_t *n = (queue_ll_node_t *)malloc(sizeof(queue_ll_node_t));
                if (!n) { ll_free_all(ll_front); return NULL; }
                n->id = next_id++;
                n->value = value;
                n->next = NULL;
                tc.allocations++;

                char nid[32], pl[128];
                snprintf(nid, sizeof(nid), "node-%d", n->id);
                snprintf(pl, sizeof(pl), "{\"value\":%d,\"action\":\"malloc_node\"}", value);
                trace_add_event(&tc, "ALLOCATE_NODE", nid, pl, "{}");

                if (ll_rear == NULL) {
                    ll_front = n;
                    ll_rear = n;
                    trace_add_event(&tc, "UPDATE_FRONT", nid, "{\"action\":\"first_enqueue\"}", "{}");
                    trace_add_event(&tc, "UPDATE_REAR", nid, "{\"action\":\"first_enqueue\"}", "{}");
                } else {
                    ll_rear->next = n;
                    trace_add_event(&tc, "SET_NEXT", nid, "{\"action\":\"link_rear_next\"}", "{}");
                    ll_rear = n;
                    trace_add_event(&tc, "UPDATE_REAR", nid, "{\"action\":\"move_rear\"}", "{}");
                }
                if (safe_count < MAX_QUEUE_CAP) active_vals[safe_count++] = value;
                front = 0; rear = safe_count - 1;
                trace_add_event(&tc, "OPERATION_COMPLETE", nid, "{\"status\":\"enqueued\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Allocated node %d and linked at rear of queue", value);
                break;
            }
            case QUEUE_OP_DEQUEUE: {
                op_name = "DEQUEUE";
                if (ll_front == NULL) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: front pointer is NULL");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = ll_front->value;
                    tc.visits++;
                    char nid[32], pl[128];
                    snprintf(nid, sizeof(nid), "node-%d", ll_front->id);
                    snprintf(pl, sizeof(pl), "{\"value\":%d,\"action\":\"hold_temp\"}", result_val);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");

                    queue_ll_node_t *victim = ll_front;
                    ll_front = ll_front->next;
                    for (int i = 0; i < safe_count - 1; i++) active_vals[i] = active_vals[i + 1];
                    safe_count--;

                    trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"action\":\"advance_front\"}", "{}");
                    if (ll_front == NULL) {
                        ll_rear = NULL;
                        front = -1; rear = -1;
                        trace_add_event(&tc, "UPDATE_REAR", NULL, "{\"action\":\"reset_rear_null\"}", "{}");
                    } else {
                        front = 0; rear = safe_count - 1;
                    }

                    char pl_free[128];
                    snprintf(pl_free, sizeof(pl_free), "{\"freed_value\":%d}", result_val);
                    trace_add_event(&tc, "RELEASE_NODE", nid, pl_free, "{}");
                    free(victim);
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"dequeued\"}", "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Advanced front and freed dequeued node %d", result_val);
                }
                break;
            }
            case QUEUE_OP_PEEK_FRONT: {
                op_name = "PEEK_FRONT";
                if (!ll_front) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: front is NULL");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = ll_front->value; tc.visits++;
                    char pl[64]; snprintf(pl, sizeof(pl), "{\"value\":%d,\"end\":\"front\"}", result_val);
                    trace_add_event(&tc, "PEEK_VALUE", "node-0", pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", "node-0", pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Front node value is %d", result_val);
                }
                break;
            }
            case QUEUE_OP_PEEK_REAR: {
                op_name = "PEEK_REAR";
                if (!ll_rear) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: rear is NULL");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = ll_rear->value; tc.visits++;
                    char pl[64]; snprintf(pl, sizeof(pl), "{\"value\":%d,\"end\":\"rear\"}", result_val);
                    trace_add_event(&tc, "PEEK_VALUE", "rear", pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", "rear", pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Rear node value is %d", result_val);
                }
                break;
            }
            case QUEUE_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (ll_front == NULL);
                char pl[64]; snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s}", empty ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Linked queue is empty (front == NULL)" : "Linked queue has %d node(s)", safe_count);
                break;
            }
            case QUEUE_OP_IS_FULL: {
                op_name = "IS_FULL";
                trace_add_event(&tc, "CHECK_STATUS", NULL, "{\"check\":\"is_full\",\"result\":false,\"unbounded\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"check\":\"is_full\",\"result\":false,\"unbounded\":true}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Linked queue allocates dynamically via malloc() (no fixed limit)");
                break;
            }
            case QUEUE_OP_DISPLAY:
            default: {
                op_name = "DISPLAY";
                queue_ll_node_t *c = ll_front;
                if (!c) trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                while (c) {
                    tc.visits++;
                    char nid[32], pl[64];
                    snprintf(nid, sizeof(nid), "node-%d", c->id);
                    snprintf(pl, sizeof(pl), "{\"value\":%d}", c->value);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    c = c->next;
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d linked queue node(s)", safe_count);
                break;
            }
        }
        ll_free_all(ll_front);
    } else if (impl_type == QUEUE_IMPL_CIRCULAR || impl_type == QUEUE_IMPL_DEQUE) {
        switch ((queue_operation_type_t)operation_type) {
            case QUEUE_OP_CREATE: {
                op_name = "CREATE";
                front = -1; rear = -1; safe_count = 0;
                memset(occupied, 0, sizeof(occupied));
                trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":-1,\"rear\":-1,\"action\":\"init_circular\"}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty %s (front = -1, rear = -1, cap = %d)", impl_type == QUEUE_IMPL_DEQUE ? "deque" : "circular queue", safe_cap);
                break;
            }
            case QUEUE_OP_ENQUEUE: {
                op_name = "ENQUEUE";
                if (safe_count >= safe_cap) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "%s Overflow: all %d circular slots occupied", impl_type == QUEUE_IMPL_DEQUE ? "Deque" : "Circular Queue", safe_cap);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"overflow\"}", "{}");
                } else {
                    int wrapped = 0;
                    if (front == -1) {
                        front = 0;
                        rear = 0;
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":0,\"action\":\"first_enqueue\"}", "{}");
                    } else {
                        int prev_rear = rear;
                        rear = (rear + 1) % safe_cap;
                        wrapped = (rear <= prev_rear);
                    }
                    char pl_r[128];
                    snprintf(pl_r, sizeof(pl_r), "{\"rear\":%d,\"wraparound\":%s,\"action\":\"modulo_rear\"}", rear, wrapped ? "true" : "false");
                    trace_add_event(&tc, "UPDATE_REAR", NULL, pl_r, "{}");

                    slots[rear] = value;
                    occupied[rear] = 1;
                    active_vals[safe_count++] = value;
                    tc.allocations++;

                    char nid[32], pl_s[128];
                    snprintf(nid, sizeof(nid), "slot-%d", rear);
                    snprintf(pl_s, sizeof(pl_s), "{\"index\":%d,\"value\":%d,\"wraparound\":%s}", rear, value, wrapped ? "true" : "false");
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_s, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_s, "{}");
                    if (wrapped) {
                        snprintf(validation_msg, sizeof(validation_msg), "Wrapped rear around to index %d via modulo! Enqueued %d", rear, value);
                    } else {
                        snprintf(validation_msg, sizeof(validation_msg), "Enqueued %d at rear index %d", value, rear);
                    }
                }
                break;
            }
            case QUEUE_OP_INSERT_FRONT: {
                op_name = "INSERT_FRONT";
                if (safe_count >= safe_cap) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Deque Overflow: all %d slots occupied", safe_cap);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"overflow\"}", "{}");
                } else {
                    int wrapped = 0;
                    if (front == -1) {
                        front = 0; rear = 0;
                        trace_add_event(&tc, "UPDATE_REAR", NULL, "{\"rear\":0,\"action\":\"first_insert\"}", "{}");
                    } else {
                        int prev_front = front;
                        front = (front - 1 + safe_cap) % safe_cap;
                        wrapped = (front > prev_front);
                    }
                    char pl_f[128];
                    snprintf(pl_f, sizeof(pl_f), "{\"front\":%d,\"wraparound\":%s,\"action\":\"retreat_front\"}", front, wrapped ? "true" : "false");
                    trace_add_event(&tc, "UPDATE_FRONT", NULL, pl_f, "{}");

                    slots[front] = value;
                    occupied[front] = 1;
                    for (int i = safe_count; i > 0; i--) active_vals[i] = active_vals[i - 1];
                    active_vals[0] = value;
                    safe_count++;
                    tc.allocations++;

                    char nid[32], pl_s[128];
                    snprintf(nid, sizeof(nid), "slot-%d", front);
                    snprintf(pl_s, sizeof(pl_s), "{\"index\":%d,\"value\":%d,\"wraparound\":%s}", front, value, wrapped ? "true" : "false");
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_s, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_s, "{}");
                    if (wrapped) {
                        snprintf(validation_msg, sizeof(validation_msg), "Wrapped front backward to index %d! Inserted %d at front", front, value);
                    } else {
                        snprintf(validation_msg, sizeof(validation_msg), "Inserted %d at front index %d", value, front);
                    }
                }
                break;
            }
            case QUEUE_OP_DEQUEUE: {
                op_name = "DEQUEUE";
                if (safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: empty circular buffer");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = slots[front];
                    tc.visits++;
                    char nid[32], pl_v[128];
                    snprintf(nid, sizeof(nid), "slot-%d", front);
                    snprintf(pl_v, sizeof(pl_v), "{\"index\":%d,\"value\":%d,\"action\":\"read_front\"}", front, result_val);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl_v, "{}");

                    occupied[front] = 0;
                    for (int i = 0; i < safe_count - 1; i++) active_vals[i] = active_vals[i + 1];
                    safe_count--;

                    if (safe_count == 0) {
                        front = -1; rear = -1;
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"front\":-1,\"rear\":-1,\"action\":\"reset_empty\"}", "{}");
                    } else {
                        int prev_f = front;
                        front = (front + 1) % safe_cap;
                        int wrapped = (front < prev_f);
                        char pl_f[128];
                        snprintf(pl_f, sizeof(pl_f), "{\"front\":%d,\"wraparound\":%s,\"action\":\"modulo_front\"}", front, wrapped ? "true" : "false");
                        trace_add_event(&tc, "UPDATE_FRONT", NULL, pl_f, "{}");
                    }
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"dequeued\"}", "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Dequeued %d from front (slot freed; new front = %d, rear = %d)", result_val, front, rear);
                }
                break;
            }
            case QUEUE_OP_DELETE_REAR: {
                op_name = "DELETE_REAR";
                if (safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Deque Underflow: cannot delete rear from empty deque");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = slots[rear];
                    tc.visits++;
                    char nid[32], pl_v[128];
                    snprintf(nid, sizeof(nid), "slot-%d", rear);
                    snprintf(pl_v, sizeof(pl_v), "{\"index\":%d,\"value\":%d,\"action\":\"read_rear\"}", rear, result_val);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl_v, "{}");

                    occupied[rear] = 0;
                    safe_count--;
                    if (safe_count == 0) {
                        front = -1; rear = -1;
                        trace_add_event(&tc, "UPDATE_REAR", NULL, "{\"front\":-1,\"rear\":-1,\"action\":\"reset_empty\"}", "{}");
                    } else {
                        int prev_r = rear;
                        rear = (rear - 1 + safe_cap) % safe_cap;
                        int wrapped = (rear > prev_r);
                        char pl_r[128];
                        snprintf(pl_r, sizeof(pl_r), "{\"rear\":%d,\"wraparound\":%s,\"action\":\"retreat_rear\"}", rear, wrapped ? "true" : "false");
                        trace_add_event(&tc, "UPDATE_REAR", NULL, pl_r, "{}");
                    }
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"deleted_rear\"}", "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Deleted %d from rear (new front = %d, rear = %d)", result_val, front, rear);
                }
                break;
            }
            case QUEUE_OP_PEEK_FRONT: {
                op_name = "PEEK_FRONT";
                if (safe_count == 0) {
                    is_valid = 0; snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = slots[front]; tc.visits++;
                    char nid[32], pl[64];
                    snprintf(nid, sizeof(nid), "slot-%d", front);
                    snprintf(pl, sizeof(pl), "{\"value\":%d,\"index\":%d}", result_val, front);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Front element is %d at slot %d", result_val, front);
                }
                break;
            }
            case QUEUE_OP_PEEK_REAR: {
                op_name = "PEEK_REAR";
                if (safe_count == 0) {
                    is_valid = 0; snprintf(validation_msg, sizeof(validation_msg), "Queue Underflow: empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = slots[rear]; tc.visits++;
                    char nid[32], pl[64];
                    snprintf(nid, sizeof(nid), "slot-%d", rear);
                    snprintf(pl, sizeof(pl), "{\"value\":%d,\"index\":%d}", result_val, rear);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Rear element is %d at slot %d", result_val, rear);
                }
                break;
            }
            case QUEUE_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (safe_count == 0);
                char pl[64]; snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s}", empty ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Queue is empty" : "Queue contains %d element(s)", safe_count);
                break;
            }
            case QUEUE_OP_IS_FULL: {
                op_name = "IS_FULL";
                int full = (safe_count >= safe_cap);
                char pl[64]; snprintf(pl, sizeof(pl), "{\"check\":\"is_full\",\"result\":%s}", full ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), full ? "Circular buffer is FULL" : "Circular buffer has %d free slot(s)", safe_cap - safe_count);
                break;
            }
            case QUEUE_OP_DISPLAY:
            default: {
                op_name = "DISPLAY";
                if (safe_count == 0) trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                else {
                    for (int i = 0; i < safe_count; i++) {
                        int idx = (front + i) % safe_cap;
                        tc.visits++;
                        char nid[32], pl[64];
                        snprintf(nid, sizeof(nid), "slot-%d", idx);
                        snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d}", idx, slots[idx]);
                        trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    }
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d element(s) starting from front %d", safe_count, front);
                break;
            }
        }
    } else {
        // PRIORITY QUEUE (Lower priority number = higher priority; FIFO tie-breaking)
        switch ((queue_operation_type_t)operation_type) {
            case QUEUE_OP_CREATE: {
                op_name = "CREATE";
                front = -1; rear = -1; safe_count = 0;
                memset(occupied, 0, sizeof(occupied));
                trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"action\":\"init_priority\"}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty priority queue (capacity = %d)", safe_cap);
                break;
            }
            case QUEUE_OP_ENQUEUE: {
                op_name = "ENQUEUE";
                if (safe_count >= safe_cap) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Priority Queue Overflow: capacity %d reached", safe_cap);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"overflow\"}", "{}");
                } else {
                    int insert_pos = safe_count;
                    for (int i = 0; i < safe_count; i++) {
                        tc.visits++;
                        char nid[32], pl_cmp[128];
                        snprintf(nid, sizeof(nid), "slot-%d", i);
                        snprintf(pl_cmp, sizeof(pl_cmp), "{\"index\":%d,\"existing_prio\":%d,\"new_prio\":%d}", i, active_prios[i], priority);
                        trace_add_event(&tc, "COMPARE", nid, pl_cmp, "{}");
                        if (priority < active_prios[i]) {
                            insert_pos = i;
                            break;
                        }
                    }
                    for (int j = safe_count; j > insert_pos; j--) {
                        active_vals[j] = active_vals[j - 1];
                        active_prios[j] = active_prios[j - 1];
                    }
                    active_vals[insert_pos] = value;
                    active_prios[insert_pos] = priority;
                    safe_count++;
                    front = 0; rear = safe_count - 1;
                    for (int k = 0; k < safe_count; k++) {
                        slots[k] = active_vals[k];
                        occupied[k] = 1;
                    }
                    tc.allocations++;
                    char nid[32], pl_a[128];
                    snprintf(nid, sizeof(nid), "slot-%d", insert_pos);
                    snprintf(pl_a, sizeof(pl_a), "{\"index\":%d,\"value\":%d,\"priority\":%d,\"action\":\"insert_sorted\"}", insert_pos, value, priority);
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_a, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_a, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Inserted %d (priority P%d) at sorted rank %d", value, priority, insert_pos);
                }
                break;
            }
            case QUEUE_OP_DEQUEUE: {
                op_name = "DEQUEUE";
                if (safe_count == 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Priority Queue Underflow: empty");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1;
                    result_val = active_vals[0];
                    int top_prio = active_prios[0];
                    tc.visits++;
                    char pl_v[128];
                    snprintf(pl_v, sizeof(pl_v), "{\"value\":%d,\"priority\":%d,\"action\":\"dequeue_highest_prio\"}", result_val, top_prio);
                    trace_add_event(&tc, "VISIT_NODE", "slot-0", pl_v, "{}");

                    for (int i = 0; i < safe_count - 1; i++) {
                        active_vals[i] = active_vals[i + 1];
                        active_prios[i] = active_prios[i + 1];
                        slots[i] = active_vals[i];
                    }
                    occupied[safe_count - 1] = 0;
                    safe_count--;
                    front = safe_count > 0 ? 0 : -1;
                    rear = safe_count > 0 ? safe_count - 1 : -1;
                    trace_add_event(&tc, "UPDATE_FRONT", NULL, "{\"action\":\"shift_front\"}", "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl_v, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Removed highest-priority item %d (P%d)", result_val, top_prio);
                }
                break;
            }
            case QUEUE_OP_PEEK_FRONT: {
                op_name = "PEEK_FRONT";
                if (safe_count == 0) {
                    is_valid = 0; snprintf(validation_msg, sizeof(validation_msg), "Priority Queue Underflow");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = active_vals[0]; tc.visits++;
                    char pl[64]; snprintf(pl, sizeof(pl), "{\"value\":%d,\"priority\":%d}", result_val, active_prios[0]);
                    trace_add_event(&tc, "PEEK_VALUE", "slot-0", pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", "slot-0", pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Highest priority front element is %d (P%d)", result_val, active_prios[0]);
                }
                break;
            }
            case QUEUE_OP_PEEK_REAR: {
                op_name = "PEEK_REAR";
                if (safe_count == 0) {
                    is_valid = 0; snprintf(validation_msg, sizeof(validation_msg), "Priority Queue Underflow");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\"}", "{}");
                } else {
                    has_result = 1; result_val = active_vals[safe_count - 1]; tc.visits++;
                    char pl[64]; snprintf(pl, sizeof(pl), "{\"value\":%d,\"priority\":%d}", result_val, active_prios[safe_count - 1]);
                    trace_add_event(&tc, "PEEK_VALUE", "slot-rear", pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", "slot-rear", pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Lowest priority element is %d (P%d)", result_val, active_prios[safe_count - 1]);
                }
                break;
            }
            case QUEUE_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (safe_count == 0);
                char pl[64]; snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s}", empty ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Priority queue is empty" : "Priority queue contains %d items", safe_count);
                break;
            }
            case QUEUE_OP_IS_FULL: {
                op_name = "IS_FULL";
                int full = (safe_count >= safe_cap);
                char pl[64]; snprintf(pl, sizeof(pl), "{\"check\":\"is_full\",\"result\":%s}", full ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), full ? "Priority queue is FULL" : "Priority queue has %d free slots", safe_cap - safe_count);
                break;
            }
            case QUEUE_OP_DISPLAY:
            default: {
                op_name = "DISPLAY";
                if (safe_count == 0) trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                else {
                    for (int i = 0; i < safe_count; i++) {
                        tc.visits++;
                        char nid[32], pl[96];
                        snprintf(nid, sizeof(nid), "slot-%d", i);
                        snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d,\"priority\":%d}", i, active_vals[i], active_prios[i]);
                        trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    }
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d priority queue item(s) ordered by priority", safe_count);
                break;
            }
        }
    }

    char final_state[4096];
    format_queue_state(
        active_vals,
        active_prios,
        safe_count,
        slots,
        occupied,
        safe_cap,
        front,
        rear,
        impl_type,
        has_result,
        result_val,
        final_state,
        sizeof(final_state)
    );

    char *result_buffer = (char *)malloc(MAX_BUFFER_SIZE);
    if (!result_buffer) return NULL;

    char events_joined[MAX_BUFFER_SIZE - 10240] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) strncat(events_joined, ",", sizeof(events_joined) - strlen(events_joined) - 1);
        strncat(events_joined, tc.events[i], sizeof(events_joined) - strlen(events_joined) - 1);
    }
    strncat(events_joined, "]", sizeof(events_joined) - strlen(events_joined) - 1);

    int written = snprintf(
        result_buffer,
        MAX_BUFFER_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"queue-%s-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        impl_name(impl_type),
        op_name,
        tc.steps,
        op_name,
        initial_state,
        final_state,
        events_joined,
        is_valid ? "true" : "false",
        validation_msg,
        tc.visits,
        tc.allocations,
        tc.steps
    );

    if (written < 0 || written >= MAX_BUFFER_SIZE) {
        free(result_buffer);
        return NULL;
    }

    return result_buffer;
}
