#include "stack.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_STACK_CAPACITY 64
#define MAX_BUFFER_SIZE 65536
#define MAX_EVENTS 128

typedef struct {
    char events[MAX_EVENTS][512];
    int event_count;
    int visits;
    int allocations;
    int steps;
} stack_trace_t;

static void trace_add_event(
    stack_trace_t *tc,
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

static void format_stack_state(
    const int *bottom_to_top,
    int size,
    int capacity,
    int impl_type,
    int has_result,
    int result_val,
    char *out,
    size_t out_size
) {
    char nodes_buf[2048];
    format_int_array(bottom_to_top, size, nodes_buf, sizeof(nodes_buf));
    int top_index = size - 1;
    int is_empty = (size == 0);
    int is_full = (impl_type == STACK_IMPL_ARRAY && size >= capacity);

    char res_field[64] = "";
    if (has_result) {
        snprintf(res_field, sizeof(res_field), ",\"result_value\":%d", result_val);
    }

    snprintf(
        out,
        out_size,
        "{\"size\":%d,\"capacity\":%d,\"top_index\":%d,\"impl\":\"%s\","
        "\"is_empty\":%s,\"is_full\":%s%s,\"nodes\":%s}",
        size,
        impl_type == STACK_IMPL_ARRAY ? capacity : 0,
        top_index,
        impl_type == STACK_IMPL_ARRAY ? "array" : "linked_list",
        is_empty ? "true" : "false",
        is_full ? "true" : "false",
        res_field,
        nodes_buf
    );
}

static void ll_free_all(stack_ll_node_t *top) {
    stack_ll_node_t *curr = top;
    while (curr != NULL) {
        stack_ll_node_t *next = curr->next;
        free(curr);
        curr = next;
    }
}

char *structurax_stack_execute(
    const int *initial_values,
    int initial_count,
    int impl_type,
    int capacity,
    int operation_type,
    int value
) {
    stack_trace_t tc;
    memset(&tc, 0, sizeof(tc));

    if (impl_type != STACK_IMPL_ARRAY && impl_type != STACK_IMPL_LINKED) {
        impl_type = STACK_IMPL_ARRAY;
    }

    int safe_cap = capacity;
    if (safe_cap < 1) safe_cap = 5;
    if (safe_cap > MAX_STACK_CAPACITY) safe_cap = MAX_STACK_CAPACITY;

    int safe_count = initial_count;
    if (safe_count < 0) safe_count = 0;
    if (safe_count > MAX_STACK_CAPACITY) safe_count = MAX_STACK_CAPACITY;
    if (impl_type == STACK_IMPL_ARRAY && safe_count > safe_cap) {
        safe_count = safe_cap;
    }

    int arr_buf[MAX_STACK_CAPACITY];
    for (int i = 0; i < safe_count; i++) {
        arr_buf[i] = initial_values ? initial_values[i] : 0;
    }

    char initial_state[3072];
    format_stack_state(
        arr_buf,
        safe_count,
        safe_cap,
        impl_type,
        0,
        0,
        initial_state,
        sizeof(initial_state)
    );

    const char *op_name = "UNKNOWN";
    int is_valid = 1;
    char validation_msg[256] = "Stack operation completed successfully";
    int has_result = 0;
    int result_val = 0;

    if (impl_type == STACK_IMPL_ARRAY) {
        int top = safe_count - 1;

        switch ((stack_operation_type_t)operation_type) {
            case STACK_OP_CREATE: {
                op_name = "CREATE";
                top = -1;
                safe_count = 0;
                trace_add_event(&tc, "UPDATE_TOP", NULL, "{\"top_index\":-1,\"action\":\"init_array\"}", "{\"top\":-1}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{\"top\":-1}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty array stack (top = -1, capacity = %d)", safe_cap);
                break;
            }

            case STACK_OP_PUSH: {
                op_name = "PUSH";
                if (top >= safe_cap - 1) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Stack Overflow: top (%d) reached max index (%d)", top, safe_cap - 1);
                    char pl[160];
                    snprintf(pl, sizeof(pl), "{\"error\":\"overflow\",\"top_index\":%d,\"capacity\":%d,\"attempted\":%d}", top, safe_cap, value);
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, pl, "{}");
                } else {
                    top++;
                    char pl_top[128];
                    snprintf(pl_top, sizeof(pl_top), "{\"top_index\":%d,\"action\":\"increment_top\"}", top);
                    char ptr_top[64];
                    snprintf(ptr_top, sizeof(ptr_top), "{\"top\":%d}", top);
                    trace_add_event(&tc, "UPDATE_TOP", NULL, pl_top, ptr_top);

                    arr_buf[top] = value;
                    safe_count = top + 1;
                    tc.allocations++;
                    char nid[32];
                    char pl_val[128];
                    snprintf(nid, sizeof(nid), "slot-%d", top);
                    snprintf(pl_val, sizeof(pl_val), "{\"index\":%d,\"value\":%d,\"action\":\"store_slot\"}", top, value);
                    trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_val, ptr_top);

                    char pl_done[128];
                    snprintf(pl_done, sizeof(pl_done), "{\"status\":\"pushed\",\"value\":%d,\"top_index\":%d}", value, top);
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_done, ptr_top);
                    snprintf(validation_msg, sizeof(validation_msg), "Pushed %d at index %d (top = %d)", value, top, top);
                }
                break;
            }

            case STACK_OP_POP: {
                op_name = "POP";
                if (top < 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Stack Underflow: cannot pop when top == -1");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\",\"top_index\":-1}", "{\"top\":-1}");
                } else {
                    has_result = 1;
                    result_val = arr_buf[top];
                    tc.visits++;
                    char nid[32];
                    char pl_read[128];
                    char ptr_top[64];
                    snprintf(nid, sizeof(nid), "slot-%d", top);
                    snprintf(pl_read, sizeof(pl_read), "{\"index\":%d,\"value\":%d,\"action\":\"read_pop\"}", top, result_val);
                    snprintf(ptr_top, sizeof(ptr_top), "{\"top\":%d}", top);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl_read, ptr_top);

                    top--;
                    safe_count = top + 1;
                    char pl_top[128];
                    char ptr_after[64];
                    snprintf(pl_top, sizeof(pl_top), "{\"top_index\":%d,\"popped_value\":%d,\"action\":\"decrement_top\"}", top, result_val);
                    snprintf(ptr_after, sizeof(ptr_after), "{\"top\":%d}", top);
                    trace_add_event(&tc, "UPDATE_TOP", NULL, pl_top, ptr_after);

                    char pl_done[128];
                    snprintf(pl_done, sizeof(pl_done), "{\"status\":\"popped\",\"popped_value\":%d,\"top_index\":%d}", result_val, top);
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl_done, ptr_after);
                    snprintf(validation_msg, sizeof(validation_msg), "Popped %d from stack (new top = %d)", result_val, top);
                }
                break;
            }

            case STACK_OP_PEEK: {
                op_name = "PEEK";
                if (top < 0) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Stack Underflow: stack is empty (top == -1)");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\",\"top_index\":-1}", "{\"top\":-1}");
                } else {
                    has_result = 1;
                    result_val = arr_buf[top];
                    tc.visits++;
                    char nid[32];
                    char pl[128];
                    char ptr[64];
                    snprintf(nid, sizeof(nid), "slot-%d", top);
                    snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d}", top, result_val);
                    snprintf(ptr, sizeof(ptr), "{\"top\":%d}", top);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, ptr);
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, ptr);
                    snprintf(validation_msg, sizeof(validation_msg), "Peeked top element %d at index %d", result_val, top);
                }
                break;
            }

            case STACK_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (top < 0);
                char pl[128];
                snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s,\"top_index\":%d}", empty ? "true" : "false", top);
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Stack is empty (top == -1)" : "Stack is not empty (top == %d)", top);
                break;
            }

            case STACK_OP_IS_FULL: {
                op_name = "IS_FULL";
                int full = (top >= safe_cap - 1);
                char pl[128];
                snprintf(pl, sizeof(pl), "{\"check\":\"is_full\",\"result\":%s,\"top_index\":%d,\"capacity\":%d}", full ? "true" : "false", top, safe_cap);
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), full ? "Stack is FULL (top == capacity - 1)" : "Stack is not full (%d/%d slots used)", safe_count, safe_cap);
                break;
            }

            case STACK_OP_DISPLAY: {
                op_name = "DISPLAY";
                if (top < 0) {
                    trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{\"top\":-1}");
                } else {
                    for (int idx = top; idx >= 0; idx--) {
                        tc.visits++;
                        char nid[32];
                        char pl[128];
                        snprintf(nid, sizeof(nid), "slot-%d", idx);
                        snprintf(pl, sizeof(pl), "{\"index\":%d,\"value\":%d,\"action\":\"display_slot\"}", idx, arr_buf[idx]);
                        trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    }
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d array stack element(s) from top to bottom", safe_count);
                break;
            }
        }
    } else {
        // Linked List Stack implementation: top node is arr_buf[safe_count - 1]
        stack_ll_node_t *top_ptr = NULL;
        int next_id = 0;
        for (int i = 0; i < safe_count; i++) {
            stack_ll_node_t *node = (stack_ll_node_t *)malloc(sizeof(stack_ll_node_t));
            if (!node) {
                ll_free_all(top_ptr);
                return NULL;
            }
            node->id = next_id++;
            node->value = arr_buf[i];
            node->next = top_ptr;
            top_ptr = node;
        }

        switch ((stack_operation_type_t)operation_type) {
            case STACK_OP_CREATE: {
                op_name = "CREATE";
                ll_free_all(top_ptr);
                top_ptr = NULL;
                safe_count = 0;
                trace_add_event(&tc, "UPDATE_TOP", NULL, "{\"action\":\"init_linked\",\"top\":null}", "{\"top\":null}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"created\"}", "{\"top\":null}");
                snprintf(validation_msg, sizeof(validation_msg), "Initialized empty linked stack (top = NULL)");
                break;
            }

            case STACK_OP_PUSH: {
                op_name = "PUSH";
                stack_ll_node_t *new_node = (stack_ll_node_t *)malloc(sizeof(stack_ll_node_t));
                if (!new_node) {
                    ll_free_all(top_ptr);
                    return NULL;
                }
                new_node->id = next_id++;
                new_node->value = value;
                new_node->next = NULL;
                tc.allocations++;

                char nid[32];
                char pl_alloc[128];
                snprintf(nid, sizeof(nid), "node-%d", new_node->id);
                snprintf(pl_alloc, sizeof(pl_alloc), "{\"value\":%d,\"action\":\"malloc_node\"}", value);
                trace_add_event(&tc, "ALLOCATE_NODE", nid, pl_alloc, "{}");

                new_node->next = top_ptr;
                char pl_next[128];
                snprintf(pl_next, sizeof(pl_next), "{\"action\":\"link_to_old_top\",\"target\":%s}", top_ptr ? "\"old-top\"" : "null");
                trace_add_event(&tc, "SET_NEXT", nid, pl_next, "{}");

                top_ptr = new_node;
                if (safe_count < MAX_STACK_CAPACITY) {
                    arr_buf[safe_count++] = value;
                }
                char pl_top[128];
                snprintf(pl_top, sizeof(pl_top), "{\"action\":\"move_top_ptr\",\"value\":%d}", value);
                trace_add_event(&tc, "UPDATE_TOP", nid, pl_top, "{}");

                char pl_done[128];
                snprintf(pl_done, sizeof(pl_done), "{\"status\":\"pushed\",\"value\":%d}", value);
                trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl_done, "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Allocated node %d, linked to previous top, updated top", value);
                break;
            }

            case STACK_OP_POP: {
                op_name = "POP";
                if (top_ptr == NULL) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Stack Underflow: cannot pop when top == NULL");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\",\"top\":null}", "{\"top\":null}");
                } else {
                    has_result = 1;
                    result_val = top_ptr->value;
                    tc.visits++;
                    char nid[32];
                    snprintf(nid, sizeof(nid), "node-%d", top_ptr->id);
                    char pl_visit[128];
                    snprintf(pl_visit, sizeof(pl_visit), "{\"value\":%d,\"action\":\"hold_temp_top\"}", result_val);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl_visit, "{}");

                    stack_ll_node_t *victim = top_ptr;
                    top_ptr = top_ptr->next;
                    if (safe_count > 0) safe_count--;

                    char pl_top[128];
                    snprintf(pl_top, sizeof(pl_top), "{\"action\":\"advance_top_next\",\"popped_value\":%d}", result_val);
                    trace_add_event(&tc, "UPDATE_TOP", NULL, pl_top, "{}");

                    char pl_free[128];
                    snprintf(pl_free, sizeof(pl_free), "{\"freed_value\":%d}", result_val);
                    trace_add_event(&tc, "RELEASE_NODE", nid, pl_free, "{}");
                    free(victim);

                    char pl_done[128];
                    snprintf(pl_done, sizeof(pl_done), "{\"status\":\"popped\",\"popped_value\":%d}", result_val);
                    trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl_done, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Updated top = top->next and freed node %d", result_val);
                }
                break;
            }

            case STACK_OP_PEEK: {
                op_name = "PEEK";
                if (top_ptr == NULL) {
                    is_valid = 0;
                    snprintf(validation_msg, sizeof(validation_msg), "Stack Underflow: linked stack is empty (top == NULL)");
                    trace_add_event(&tc, "OPERATION_ERROR", NULL, "{\"error\":\"underflow\",\"top\":null}", "{}");
                } else {
                    has_result = 1;
                    result_val = top_ptr->value;
                    tc.visits++;
                    char nid[32];
                    char pl[128];
                    snprintf(nid, sizeof(nid), "node-%d", top_ptr->id);
                    snprintf(pl, sizeof(pl), "{\"value\":%d}", result_val);
                    trace_add_event(&tc, "PEEK_VALUE", nid, pl, "{}");
                    trace_add_event(&tc, "OPERATION_COMPLETE", nid, pl, "{}");
                    snprintf(validation_msg, sizeof(validation_msg), "Peeked top node value %d", result_val);
                }
                break;
            }

            case STACK_OP_IS_EMPTY: {
                op_name = "IS_EMPTY";
                int empty = (top_ptr == NULL);
                char pl[128];
                snprintf(pl, sizeof(pl), "{\"check\":\"is_empty\",\"result\":%s}", empty ? "true" : "false");
                trace_add_event(&tc, "CHECK_STATUS", NULL, pl, "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, pl, "{}");
                snprintf(validation_msg, sizeof(validation_msg), empty ? "Linked stack is empty (top == NULL)" : "Linked stack is not empty");
                break;
            }

            case STACK_OP_IS_FULL: {
                op_name = "IS_FULL";
                trace_add_event(&tc, "CHECK_STATUS", NULL, "{\"check\":\"is_full\",\"result\":false,\"unbounded\":true}", "{}");
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"check\":\"is_full\",\"result\":false,\"unbounded\":true}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Linked stack grows dynamically via malloc() until heap exhaustion");
                break;
            }

            case STACK_OP_DISPLAY: {
                op_name = "DISPLAY";
                stack_ll_node_t *curr = top_ptr;
                if (curr == NULL) {
                    trace_add_event(&tc, "VISIT_NODE", NULL, "{\"empty\":true}", "{}");
                }
                while (curr != NULL) {
                    tc.visits++;
                    char nid[32];
                    char pl[128];
                    snprintf(nid, sizeof(nid), "node-%d", curr->id);
                    snprintf(pl, sizeof(pl), "{\"value\":%d,\"action\":\"display_node\"}", curr->value);
                    trace_add_event(&tc, "VISIT_NODE", nid, pl, "{}");
                    curr = curr->next;
                }
                trace_add_event(&tc, "OPERATION_COMPLETE", NULL, "{\"status\":\"displayed\"}", "{}");
                snprintf(validation_msg, sizeof(validation_msg), "Displayed %d linked stack node(s) from top to bottom", safe_count);
                break;
            }
        }

        ll_free_all(top_ptr);
    }

    char final_state[3072];
    format_stack_state(
        arr_buf,
        safe_count,
        safe_cap,
        impl_type,
        has_result,
        result_val,
        final_state,
        sizeof(final_state)
    );

    char *result_buffer = (char *)malloc(MAX_BUFFER_SIZE);
    if (!result_buffer) return NULL;

    char events_joined[MAX_BUFFER_SIZE - 8192] = "[";
    for (int i = 0; i < tc.event_count; i++) {
        if (i > 0) strncat(events_joined, ",", sizeof(events_joined) - strlen(events_joined) - 1);
        strncat(events_joined, tc.events[i], sizeof(events_joined) - strlen(events_joined) - 1);
    }
    strncat(events_joined, "]", sizeof(events_joined) - strlen(events_joined) - 1);

    int written = snprintf(
        result_buffer,
        MAX_BUFFER_SIZE,
        "{\"schema_version\":\"1.0.0\","
        "\"operation_id\":\"stack-%s-%s-%d\","
        "\"operation\":\"%s\","
        "\"initial_state\":%s,"
        "\"final_state\":%s,"
        "\"events\":%s,"
        "\"validation\":{\"valid\":%s,\"message\":\"%s\"},"
        "\"counters\":{\"visits\":%d,\"allocations\":%d,\"steps\":%d}}",
        impl_type == STACK_IMPL_ARRAY ? "arr" : "ll",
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
