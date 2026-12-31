from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import get_optional_principal, get_optional_student
from app.core.database import get_session
from app.core.security import AuthenticatedPrincipal
from app.models.student import Student
from app.repositories.student_repository import record_execution_log, record_student_activity
from app.schemas.execution import (
    DebuggingCheckRequest,
    DebuggingCheckResponse,
    ExecutionRunRequest,
    PredictionCheckRequest,
    PredictionCheckResponse,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from app.schemas.study_hours import (
    BenchmarkMeasurementOut,
    ComplexityComparisonRow,
    StudyBenchmarkResponse,
)
from app.schemas.trace import ExecutionTrace
from app.services.engine_service import EngineService

router = APIRouter(prefix="/execution", tags=["execution"])

engine_service = EngineService()


def get_engine_service() -> EngineService:
    return engine_service


@router.post("/run", response_model=ExecutionTrace)
def run_execution(
    request: ExecutionRunRequest,
    service: Annotated[EngineService, Depends(get_engine_service)],
    current_student: Annotated[Student | None, Depends(get_optional_student)],
    session: Annotated[Session, Depends(get_session)],
) -> ExecutionTrace:
    topic = request.topic.lower().replace("-", "_")
    trace = _dispatch_execution(topic, request, service)
    if current_student is not None:
        record_execution_log(
            session,
            student_id=current_student.id,
            topic_id=topic,
            operation=trace.operation,
            input_state={
                "operation": request.operation,
                "current_list": request.current_list,
                "impl_mode": request.impl_mode,
            },
            output_state=trace.final_state,
            event_count=len(trace.events),
            is_valid=trace.validation.valid,
        )
        record_student_activity(
            session,
            student_id=current_student.id,
            activity_type="operation_executed",
            topic_id=topic,
            description=f"Executed {trace.operation}",
            stage_or_operation=trace.operation,
        )
    return trace


def _dispatch_execution(
    topic: str,
    request: ExecutionRunRequest,
    service: EngineService,
) -> ExecutionTrace:
    try:
        if topic in ("doubly_linked_list", "doubly"):
            return service.run_dll_operation(
                initial_values=request.current_list,
                operation_type=request.operation,
                value=request.value,
                position=request.position,
                target_value=request.target_value,
            )
        if topic in ("circular_linked_list", "circular_lists", "circular"):
            return service.run_cll_operation(
                initial_values=request.current_list,
                operation_type=request.operation,
                value=request.value,
                position=request.position,
            )
        if topic in (
            "polynomial",
            "polynomial_arithmetic",
            "polynomial_linked_list",
            "polynomial_applications",
            "polynomial_linked_lists",
        ):
            if len(request.coeffs1) != len(request.exps1):
                raise ValueError("coeffs1 and exps1 must have the same length")
            if len(request.coeffs2) != len(request.exps2):
                raise ValueError("coeffs2 and exps2 must have the same length")
            return service.run_poly_operation(
                coeffs1=request.coeffs1,
                exps1=request.exps1,
                coeffs2=request.coeffs2,
                exps2=request.exps2,
                operation_type=request.operation,
            )
        if topic in ("stacks", "stack", "stack_operations"):
            impl_type = 1 if request.impl_mode.lower() in ("linked", "linked_list") else 0
            return service.run_stack_operation(
                initial_values=request.current_list,
                impl_type=impl_type,
                capacity=request.capacity,
                operation_type=request.operation,
                value=request.value,
            )
        if topic in ("queues", "queue", "queue_operations"):
            mode = request.impl_mode.lower()
            impl_map = {
                "linear": 0,
                "linear_array": 0,
                "simple": 0,
                "array": 0,
                "linked": 1,
                "linked_list": 1,
                "circular": 2,
                "circular_queue": 2,
                "deque": 3,
                "double_ended": 3,
                "priority": 4,
                "priority_queue": 4,
            }
            impl_type = impl_map.get(mode, 0)
            return service.run_queue_operation(
                initial_values=request.current_list,
                initial_priorities=request.initial_priorities,
                impl_type=impl_type,
                capacity=request.capacity,
                front_index=request.front_index,
                rear_index=request.rear_index,
                operation_type=request.operation,
                value=request.value,
                priority=request.priority,
            )
        if topic in ("trees", "tree", "binary-search-tree", "binary_search_tree"):
            return service.run_tree_operation(
                initial_values=request.current_list,
                operation_type=request.operation,
                value=request.value,
            )
        if topic in ("heaps", "heap", "min-max-heap", "min_max_heap"):
            impl_type = 1 if request.impl_mode.lower() in ("min", "min_heap") else 0
            return service.run_heap_operation(
                initial_values=request.current_list,
                impl_type=impl_type,
                capacity=request.capacity,
                operation_type=request.operation,
                value=request.value,
            )
        if topic in ("advanced-trees", "advanced_trees", "avl-trees", "avl", "advanced_tree"):
            mode = request.impl_mode.lower()
            adv_map = {
                "avl": 0,
                "btree": 1,
                "b_tree": 1,
                "b-tree": 1,
                "bplus": 2,
                "b_plus": 2,
                "b+tree": 2,
                "splay": 3,
                "trie": 4,
            }
            impl_type = adv_map.get(mode, 0)
            return service.run_advanced_tree_operation(
                initial_values=request.current_list,
                initial_words=request.initial_words,
                serialized_state=request.serialized_state,
                impl_type=impl_type,
                order=request.order,
                operation_type=request.operation,
                value=request.value,
                word=request.word,
            )
        if topic in ("graphs", "graph", "graph-traversals", "graph_traversals"):
            u = (
                request.source_vertex
                if request.source_vertex is not None
                else (request.vertex_u if request.vertex_u is not None else request.value)
            )
            v = (
                request.target_vertex
                if request.target_vertex is not None
                else (request.vertex_v if request.vertex_v is not None else request.position)
            )
            mode_l = request.impl_mode.lower()
            is_dir = request.directed or (
                "directed" in mode_l and "undirected" not in mode_l
            )
            is_wgt = request.weighted or (
                "weighted" in mode_l and "unweighted" not in mode_l
            )
            return service.run_graph_operation(
                serialized_state=request.serialized_state,
                directed=is_dir,
                weighted=is_wgt,
                operation_type=request.operation,
                vertex_u=u,
                vertex_v=v,
                weight=request.weight,
            )
        if topic in ("hashing", "hash", "hash-tables", "hash_tables"):
            mode = request.impl_mode.lower()
            hash_map = {
                "chaining": 0,
                "separate_chaining": 0,
                "open_hashing": 0,
                "linear": 1,
                "linear_probing": 1,
                "quadratic": 2,
                "quadratic_probing": 2,
                "double": 3,
                "double_hashing": 3,
            }
            impl_type = hash_map.get(mode, 1)
            eff_key = request.key if request.key is not None else request.value
            eff_val = request.value if request.key is not None else eff_key
            return service.run_hash_operation(
                initial_values=request.current_list,
                serialized_state=request.serialized_state,
                impl_type=impl_type,
                capacity=request.capacity,
                operation_type=request.operation,
                key=eff_key,
                value=eff_val,
            )
        if topic in ("segment_tree", "segment-tree", "segtree"):
            left_idx = request.source_vertex if request.source_vertex is not None else 0
            right_idx = request.target_vertex if request.target_vertex is not None else 0
            return service.run_segment_tree_operation(
                daily_minutes=request.current_list,
                operation_type=request.operation,
                left_idx=left_idx,
                right_idx=right_idx,
                update_idx=request.position,
                new_value=request.value,
            )
        # Default: Singly Linked List
        return service.run_sll_operation(
            initial_values=request.current_list,
            operation_type=request.operation,
            value=request.value,
            position=request.position,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/segment-tree/benchmark", response_model=StudyBenchmarkResponse)
def run_public_segment_tree_benchmark(
    service: Annotated[EngineService, Depends(get_engine_service)],
    queries_per_size: int = Query(default=500, ge=10, le=5000),
) -> StudyBenchmarkResponse:
    raw = service.run_segment_tree_benchmark(
        sizes=[8, 64, 512, 4096],
        queries_per_size=queries_per_size,
    )
    return StudyBenchmarkResponse(
        schema_version=str(raw.get("schema_version", "1.0.0")),
        queries_per_size=int(raw.get("queries_per_size", queries_per_size)),
        theoretical_complexities=[
            ComplexityComparisonRow(
                operation="Build",
                segment_tree="O(n)",
                brute_force="Not applicable",
            ),
            ComplexityComparisonRow(
                operation="Range Sum Query",
                segment_tree="O(log n)",
                brute_force="O(n)",
            ),
            ComplexityComparisonRow(
                operation="Point Update",
                segment_tree="O(log n)",
                brute_force="O(1)",
            ),
        ],
        measurements=[
            BenchmarkMeasurementOut.model_validate(item) for item in raw["results"]
        ],
    )


@router.post("/predict/check", response_model=PredictionCheckResponse)
def check_prediction(
    request: PredictionCheckRequest,
    _principal: Annotated[AuthenticatedPrincipal | None, Depends(get_optional_principal)],
) -> PredictionCheckResponse:
    scenarios = {
        "pred_insert_front": {
            "correct_option": "opt_set_next",
            "explanation": (
                "Before changing the head pointer, new_node->next must point to the "
                "current head to avoid losing the rest of the list."
            ),
            "expected_event": "SET_NEXT",
        },
        "pred_delete_front": {
            "correct_option": "opt_head_next",
            "explanation": (
                "head = head->next immediately updates the list entry point before "
                "freeing the old head node."
            ),
            "expected_event": "UPDATE_HEAD",
        },
        "pred_cycle_detect": {
            "correct_option": "opt_slow_fast",
            "explanation": (
                "In Floyd's algorithm, fast advances by 2 steps while slow advances by 1 step."
            ),
            "expected_event": "VISIT_NODE",
        },
        "pred_dll_insert_front": {
            "correct_option": "opt_head_prev",
            "explanation": (
                "In a Doubly Linked List, head->prev must be linked to new_node "
                "to maintain the bidirectional backward reference."
            ),
            "expected_event": "SET_PREVIOUS",
        },
        "pred_dll_insert_back": {
            "correct_option": "opt_tail_next_node_prev",
            "explanation": (
                "When appending to a DLL, tail->next points to new_node, "
                "new_node->prev points to tail, and tail updates to new_node."
            ),
            "expected_event": "SET_PREVIOUS",
        },
        "pred_dll_delete_mid": {
            "correct_option": "opt_link_neighbors",
            "explanation": (
                "Deleting an interior DLL node requires updating both neighbors: "
                "curr->prev->next = curr->next and curr->next->prev = curr->prev."
            ),
            "expected_event": "RELEASE_NODE",
        },
        "pred_dll_delete_single": {
            "correct_option": "opt_both_null",
            "explanation": (
                "Deleting the only node in a Doubly Linked List leaves both "
                "head and tail pointing to NULL."
            ),
            "expected_event": "UPDATE_TAIL",
        },
        "pred_dll_reverse": {
            "correct_option": "opt_swap_all_pointers",
            "explanation": (
                "Reversing a DLL requires swapping prev and next for each node, "
                "then swapping head and tail pointers."
            ),
            "expected_event": "UPDATE_POINTER",
        },
        "pred_dll_backward_traversal": {
            "correct_option": "opt_start_tail",
            "explanation": (
                "Backward traversal begins at the tail node and follows prev pointers "
                "until reaching NULL."
            ),
            "expected_event": "TRAVERSE_COMPLETE",
        },
        "pred_cll_insert_front": {
            "correct_option": "opt_tail_next",
            "explanation": (
                "In a Circular Linked List, tail->next must be redirected to new_node "
                "so the circle remains closed."
            ),
            "expected_event": "SET_NEXT",
        },
        "pred_cll_insert_back": {
            "correct_option": "opt_cll_tail_next_head",
            "explanation": (
                "When appending to a Circular Linked List, new_node->next points to head, "
                "tail->next points to new_node, and tail is updated to new_node."
            ),
            "expected_event": "SET_NEXT",
        },
        "pred_cll_single_node": {
            "correct_option": "opt_cll_self_loop",
            "explanation": (
                "When a Circular Linked List has exactly one node, its next pointer "
                "points to itself (node->next = node)."
            ),
            "expected_event": "SET_NEXT",
        },
        "pred_cll_traversal_stop": {
            "correct_option": "opt_cll_stop_at_head",
            "explanation": (
                "Traversal in a Circular Linked List must stop when the advancing pointer "
                "returns to head (curr == head) to avoid an infinite loop."
            ),
            "expected_event": "TRAVERSE_COMPLETE",
        },
        "pred_cll_delete_front": {
            "correct_option": "opt_cll_tail_next_newhead",
            "explanation": (
                "Deleting the head requires updating tail->next to point to head->next "
                "before freeing the old head."
            ),
            "expected_event": "SET_NEXT",
        },
        "pred_cll_delete_single": {
            "correct_option": "opt_cll_head_tail_null",
            "explanation": (
                "Deleting the only node in a Circular Linked List sets both head and "
                "tail to NULL, representing an empty list."
            ),
            "expected_event": "UPDATE_HEAD",
        },
        "pred_poly_larger_exp": {
            "correct_option": "opt_take_p1",
            "explanation": (
                "Because exponents are ordered descending (3 > 2), the larger exponent "
                "from P(x) is copied into the result and p1 advances while p2 waits."
            ),
            "expected_event": "VISIT_NODE",
        },
        "pred_poly_match_exp": {
            "correct_option": "opt_combine_coeffs",
            "explanation": (
                "When p1->exp == p2->exp, we add their coefficients (5 + 3 = 8) while "
                "keeping the shared exponent x^3, then advance both pointers."
            ),
            "expected_event": "COMPARE",
        },
        "pred_poly_zero_cancel": {
            "correct_option": "opt_cancel_zero",
            "explanation": (
                "When combined coefficients sum to 0 (4 + (-4) = 0), the C engine "
                "skips allocating a result node so zero terms never clutter the list."
            ),
            "expected_event": "COMPARE",
        },
        "pred_poly_remaining_tail": {
            "correct_option": "opt_append_q",
            "explanation": (
                "Once p1 reaches NULL, every remaining node in Q(x) is appended directly "
                "to the result list in descending order."
            ),
            "expected_event": "VISIT_NODE",
        },
        "pred_poly_multiply_exp": {
            "correct_option": "opt_mul_add_exp",
            "explanation": (
                "Multiplying two terms multiplies their coefficients (2 * 3 = 6) and "
                "adds their exponents (2 + 3 = 5) to form 6x^5."
            ),
            "expected_event": "VISIT_NODE",
        },
        "pred_stack_push_top": {
            "correct_option": "opt_top_becomes_2",
            "explanation": (
                "With 2 items at indices 0 and 1 (top == 1), pushing 30 increments "
                "top first to 2 and stores 30 at stack[2]."
            ),
            "expected_event": "UPDATE_TOP",
        },
        "pred_stack_pop_lifo": {
            "correct_option": "opt_pop_30",
            "explanation": (
                "Stacks follow LIFO (Last-In, First-Out): the most recently pushed "
                "top element (30) is always popped first, moving top from 2 down to 1."
            ),
            "expected_event": "UPDATE_TOP",
        },
        "pred_stack_overflow": {
            "correct_option": "opt_overflow_blocked",
            "explanation": (
                "Because top == capacity - 1 (2 == 3 - 1), the array stack is full "
                "and pushing another item triggers Stack Overflow."
            ),
            "expected_event": "OPERATION_ERROR",
        },
        "pred_stack_postfix_eval": {
            "correct_option": "opt_eval_6",
            "explanation": (
                "Scanning '*' pops 3 (right operand) and 2 (left operand) from the "
                "operand stack, evaluates 2 * 3 = 6, and pushes 6 back."
            ),
            "expected_event": "OPERATION_COMPLETE",
        },
        "pred_stack_infix_postfix": {
            "correct_option": "opt_mul_higher_prec",
            "explanation": (
                "Because '*' has higher precedence than '+', '*' is pushed onto the "
                "operator stack above '+' instead of popping '+'."
            ),
            "expected_event": "OPERATION_COMPLETE",
        },
        "pred_queue_fifo_dequeue": {
            "correct_option": "opt_dequeue_10",
            "explanation": (
                "Queues follow FIFO (First-In, First-Out): 10 arrived first at FRONT, "
                "so Dequeue removes 10 and advances FRONT to the next item (20)."
            ),
            "expected_event": "UPDATE_FRONT",
        },
        "pred_queue_false_overflow": {
            "correct_option": "opt_false_overflow",
            "explanation": (
                "In a Simple Linear Array Queue, rear == capacity - 1 triggers Queue Full "
                "even though dequeuing freed indices 0 and 1 at the front."
            ),
            "expected_event": "OPERATION_ERROR",
        },
        "pred_queue_circular_wrap": {
            "correct_option": "opt_wrap_index_0",
            "explanation": (
                "Using circular modulo indexing (rear + 1) % capacity wraps (3 + 1) % 4 = 0 "
                "so the freed slot 0 is reused safely."
            ),
            "expected_event": "UPDATE_REAR",
        },
        "pred_queue_linked_single_dequeue": {
            "correct_option": "opt_reset_front_rear_null",
            "explanation": (
                "When the only node in a linked-list queue is dequeued, front becomes NULL "
                "and rear must also reset to NULL so rear never dangles."
            ),
            "expected_event": "RELEASE_NODE",
        },
        "pred_queue_priority_insert": {
            "correct_option": "opt_insert_p1_front",
            "explanation": (
                "Lower priority numbers win (P1 < P3): the urgent P1 item moves ahead of "
                "lower-priority nodes so Dequeue serves it first."
            ),
            "expected_event": "COMPARE",
        },
        "pred_tree_bst_search_path": {
            "correct_option": "opt_bst_left_then_right",
            "explanation": (
                "Searching 40 from root 50 compares 40 < 50 (go left to 30), then "
                "40 > 30 (go right to 40) without visiting 70's subtree."
            ),
            "expected_event": "COMPARE",
        },
        "pred_tree_bst_delete_two_children": {
            "correct_option": "opt_inorder_successor_60",
            "explanation": (
                "When deleting a node with two children (50), replace it with its inorder "
                "successor — the smallest key in its right subtree (60) — to preserve BST order."
            ),
            "expected_event": "REPLACE_VALUE",
        },
        "pred_tree_inorder_sorted": {
            "correct_option": "opt_inorder_20_30_40_50_70",
            "explanation": (
                "Inorder traversal (Left -> Root -> Right) visits every BST key in "
                "strictly ascending sorted order: [20, 30, 40, 50, 70]."
            ),
            "expected_event": "TRAVERSE_STEP",
        },
        "pred_tree_postorder_root_last": {
            "correct_option": "opt_postorder_root_last",
            "explanation": (
                "Postorder (Left -> Right -> Root) visits children before their parent, "
                "so the root 50 is always emitted last — ideal for bottom-up tree freeing."
            ),
            "expected_event": "TRAVERSE_STEP",
        },
        "pred_tree_array_children": {
            "correct_option": "opt_array_2i_plus_1_2",
            "explanation": (
                "In a 0-indexed binary tree array, node at index i stores its left child "
                "at 2*i + 1 (index 3) and right child at 2*i + 2 (index 4)."
            ),
            "expected_event": "VISIT_NODE",
        },
        "pred_heap_insert_sift_up": {
            "correct_option": "opt_sift_to_root",
            "explanation": (
                "Inserting 60 into Max Heap [50, 30, 40, 10, 20] appends at index 5, then "
                "swaps with parent 40 (idx 2) and parent 50 (idx 0) to become the new root."
            ),
            "expected_event": "SWAP_NODES",
        },
        "pred_heap_extract_min": {
            "correct_option": "opt_promote_last_sift_down",
            "explanation": (
                "Extracting Min Heap root (5) moves the last leaf to index 0, then swaps "
                "downward with the smaller child until the Min Heap invariant is restored."
            ),
            "expected_event": "SWAP_NODES",
        },
        "pred_heap_parent_index": {
            "correct_option": "opt_parent_index_2",
            "explanation": (
                "For a 0-indexed heap array, parent(i) = (i - 1) // 2. When i = 6, "
                "(6 - 1) // 2 = index 2."
            ),
            "expected_event": "COMPARE",
        },
        "pred_heap_build_bottom_up": {
            "correct_option": "opt_start_n_half_minus_1",
            "explanation": (
                "Leaves already satisfy the heap property, so Floyd's O(n) bottom-up Build "
                "Heap starts heapifying down from the last internal node index (n // 2) - 1."
            ),
            "expected_event": "COMPARE",
        },
        "pred_heap_sort_order": {
            "correct_option": "opt_heapsort_ascending",
            "explanation": (
                "Extracting the maximum element repeatedly to the shrinking end of the array "
                "sorts in place in ascending order without allocating a second array."
            ),
            "expected_event": "SORTED_STEP",
        },
        "pred_adv_avl_lr_rotation": {
            "correct_option": "opt_avl_lr_double",
            "explanation": (
                "Inserting 20 into [30, 10] gives BF(30) = +2 and BF(10) = -1 (Left-Right case): "
                "left-rotate 10 first, then right-rotate 30 to settle at root 20."
            ),
            "expected_event": "ROTATE_LR",
        },
        "pred_adv_btree_split": {
            "correct_option": "opt_btree_promote_median",
            "explanation": (
                "In an Order-3 B-Tree (max 2 keys), inserting a 3rd key [10, 20, 30] promotes "
                "the median key 20 up to parent and splits [10] and [30] into two children."
            ),
            "expected_event": "SPLIT_NODE",
        },
        "pred_adv_bplus_leaf_link": {
            "correct_option": "opt_bplus_copy_up_link",
            "explanation": (
                "When a B+ Tree leaf splits, the separator is COPIED (not removed) into the "
                "parent so leaves retain every key and update leaf->next for range scans."
            ),
            "expected_event": "SPLIT_LEAF",
        },
        "pred_adv_splay_zigzag": {
            "correct_option": "opt_splay_zigzag_root",
            "explanation": (
                "Accessing 20 (right child of 10, left child of 30) triggers a Zig-Zag double "
                "rotation that lifts 20 directly to the Splay Tree root."
            ),
            "expected_event": "ROTATE_ZIG_ZAG",
        },
        "pred_adv_trie_delete_prefix": {
            "correct_option": "opt_trie_prune_r_only",
            "explanation": (
                "Deleting 'car' when 'cat' also exists unmarks 'r' and prunes the 'r' node, "
                "leaving shared prefix 'c'->'a' and 'cat' completely intact."
            ),
            "expected_event": "PRUNE_NODE",
        },
        "pred_graph_bfs_order": {
            "correct_option": "opt_bfs_enqueue_v1_v2",
            "explanation": (
                "BFS explores level by level using a FIFO queue: after dequeuing V0, its "
                "neighbors V1 and V2 enter the queue before deeper neighbors like V3."
            ),
            "expected_event": "DEQUEUE_FRONTIER",
        },
        "pred_graph_dfs_backtrack": {
            "correct_option": "opt_dfs_pop_to_v1",
            "explanation": (
                "When V3 has no unvisited neighbors, recursive DFS pops V3 off the call stack "
                "and backtracks to V1 before unwinding back to V0's remaining branch V2."
            ),
            "expected_event": "POP_STACK",
        },
        "pred_graph_directed_cycle": {
            "correct_option": "opt_cycle_back_edge_gray",
            "explanation": (
                "An edge reaching an active (gray / in-stack) ancestor in directed DFS is a "
                "back edge, proving a directed cycle exists."
            ),
            "expected_event": "DETECT_CYCLE",
        },
        "pred_graph_components_count": {
            "correct_option": "opt_components_three",
            "explanation": (
                "Sweeping unvisited vertices across {0,1}, {2,3}, and isolated {4} assigns "
                "3 distinct Connected Components."
            ),
            "expected_event": "ASSIGN_COMPONENT",
        },
        "pred_graph_dijkstra_relax": {
            "correct_option": "opt_dijkstra_relax_to_3",
            "explanation": (
                "Settling V2 at dist=1 relaxes edge V2->V1 (weight 2): 1 + 2 = 3 beats the "
                "previous estimate 4 on V1, updating dist[V1] = 3 and pred[V1] = V2."
            ),
            "expected_event": "RELAX_EDGE",
        },
        "pred_hash_linear_wrap": {
            "correct_option": "opt_hash_wrap_to_0",
            "explanation": (
                "14 % 5 = 4 hits occupied slot 4; Linear Probing steps (4 + 1) % 5 = 0, wrapping "
                "around to slot 0 cleanly."
            ),
            "expected_event": "PROBE_STEP",
        },
        "pred_hash_quadratic_probe": {
            "correct_option": "opt_hash_quad_slot_4",
            "explanation": (
                "With cap=7 and slots 0 & 1 occupied, inserting 14 (h1=0) probes +0^2=0, +1^2=1, "
                "and lands cleanly at (0 + 2^2) % 7 = 4."
            ),
            "expected_event": "PROBE_STEP",
        },
        "pred_hash_double_step": {
            "correct_option": "opt_hash_double_slot_1",
            "explanation": (
                "On cap=7 (R=5), key=10 has h1 = 10 % 7 = 3 and h2 = 5 - (10 % 5) = 5. "
                "Since slot 3 collides, next probe is (3 + 5) % 7 = 1."
            ),
            "expected_event": "PROBE_STEP",
        },
        "pred_hash_tombstone_search": {
            "correct_option": "opt_hash_skip_tombstone",
            "explanation": (
                "Search MUST treat TOMBSTONE at slot 1 as occupied-once and continue probing to "
                "find key 15 at slot 2; stopping early only happens on EMPTY."
            ),
            "expected_event": "PROBE_STEP",
        },
        "pred_hash_chaining_delete": {
            "correct_option": "opt_hash_unlink_head_14",
            "explanation": (
                "Deleting head node 7 from bucket 0's chain unlinks 7 and updates bucket[0] "
                "directly to 14 -> NULL while keeping 14 intact."
            ),
            "expected_event": "UNLINK_CHAIN_NODE",
        },
    }

    scenario = scenarios.get(request.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Prediction scenario not found")

    is_correct = request.selected_option_id == scenario["correct_option"]
    return PredictionCheckResponse(
        is_correct=is_correct,
        explanation=scenario["explanation"],
        expected_event_type=scenario["expected_event"],
    )


@router.post("/debug/check", response_model=DebuggingCheckResponse)
def check_debugging(
    request: DebuggingCheckRequest,
    _principal: Annotated[AuthenticatedPrincipal | None, Depends(get_optional_principal)],
) -> DebuggingCheckResponse:
    if request.challenge_id == "debug_cycle_broken":
        if request.action == "disconnect_cycle":
            return DebuggingCheckResponse(
                resolved=True,
                message="Cycle severed! The tail node now correctly terminates with NULL.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Node pointer reassignment did not resolve the infinite loop cycle.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_lost_head":
        if request.action == "relink_head":
            return DebuggingCheckResponse(
                resolved=True,
                message="Head pointer re-anchored to the true first element (0x10)!",
                fixed_state=[14, 28, 42],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Head pointer still points to a detached node.",
            fixed_state=[14, 28, 42],
        )

    if request.challenge_id == "debug_dll_broken_prev":
        if request.action == "relink_prev":
            return DebuggingCheckResponse(
                resolved=True,
                message="Backward pointer restored! Both prev and next are synchronized.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Dangling prev pointer still references invalid memory.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_dll_missing_prev":
        if request.action == "link_prev":
            return DebuggingCheckResponse(
                resolved=True,
                message="Previous pointer attached! Head predecessor properly connected.",
                fixed_state=[5, 10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Previous pointer remains NULL or detached.",
            fixed_state=[5, 10, 20],
        )

    if request.challenge_id == "debug_dll_missing_next":
        if request.action == "link_next":
            return DebuggingCheckResponse(
                resolved=True,
                message="Next pointer connected! Forward traversal unbroken.",
                fixed_state=[10, 15, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Next pointer not connected to successor node.",
            fixed_state=[10, 15, 20],
        )

    if request.challenge_id == "debug_dll_incorrect_head":
        if request.action == "update_head":
            return DebuggingCheckResponse(
                resolved=True,
                message="Head pointer updated to the newly prepended node!",
                fixed_state=[5, 10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Head pointer still points to the old head node.",
            fixed_state=[5, 10, 20],
        )

    if request.challenge_id == "debug_dll_incorrect_tail":
        if request.action == "update_tail":
            return DebuggingCheckResponse(
                resolved=True,
                message="Tail pointer updated to the true final node!",
                fixed_state=[10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Tail pointer still points to detached node.",
            fixed_state=[10, 20],
        )

    if request.challenge_id == "debug_dll_broken_bidirectional":
        if request.action == "sync_bidirectional":
            return DebuggingCheckResponse(
                resolved=True,
                message="Bidirectional consistency restored! A->next==B and B->prev==A.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Asymmetric pointer references detected.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_dll_orphaned_node":
        if request.action == "unlink_orphaned":
            return DebuggingCheckResponse(
                resolved=True,
                message="Orphaned node completely decoupled from both neighbors!",
                fixed_state=[10, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Neighbor still holds a stale pointer to the deleted node.",
            fixed_state=[10, 30],
        )

    if request.challenge_id == "debug_dll_use_after_free":
        if request.action == "reorder_free":
            return DebuggingCheckResponse(
                resolved=True,
                message="Pointer dereference safely completed before free() call!",
                fixed_state=[10, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Dangling pointer access after memory release detected.",
            fixed_state=[10, 30],
        )

    if request.challenge_id == "debug_dll_missing_null":
        if request.action == "terminate_null":
            return DebuggingCheckResponse(
                resolved=True,
                message="Both ends successfully terminated with NULL!",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="List ends are not properly terminated with NULL.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_cll_broken_cycle":
        if request.action == "close_circle":
            return DebuggingCheckResponse(
                resolved=True,
                message="Circular topology restored! tail->next now points back to head.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Tail node still points to NULL instead of wrapping back to head.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_cll_single_node_self_loop":
        if request.action == "restore_self_loop":
            return DebuggingCheckResponse(
                resolved=True,
                message="Self-loop restored! node->next successfully points back to node.",
                fixed_state=[42],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Single node still points to NULL or an external address.",
            fixed_state=[42],
        )

    if request.challenge_id == "debug_cll_tail_pointing_null":
        if request.action == "relink_tail_to_head":
            return DebuggingCheckResponse(
                resolved=True,
                message="Tail link re-established! tail->next properly cycles back to head.",
                fixed_state=[5, 15, 25],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Tail is disconnected or points to NULL.",
            fixed_state=[5, 15, 25],
        )

    if request.challenge_id == "debug_cll_infinite_traversal":
        if request.action == "fix_loop_condition":
            return DebuggingCheckResponse(
                resolved=True,
                message="Termination condition fixed! Traversal halts when curr reaches head.",
                fixed_state=[10, 20, 30, 40],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Loop condition still allows indefinite traversal without cycle exit.",
            fixed_state=[10, 20, 30, 40],
        )

    if request.challenge_id == "debug_cll_delete_front_orphan_tail":
        if request.action == "update_tail_next":
            return DebuggingCheckResponse(
                resolved=True,
                message="Tail pointer redirected to new head! No dangling reference to freed node.",
                fixed_state=[20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Tail->next still references the deleted old head.",
            fixed_state=[20, 30],
        )

    if request.challenge_id == "debug_poly_wrong_exp_add":
        if request.action == "keep_common_exponent":
            return DebuggingCheckResponse(
                resolved=True,
                message="Fixed! Adding 5x^3 + 3x^3 keeps the shared exponent x^3 -> 8x^3.",
                fixed_state=[8, 3],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Exponents are still being summed during addition.",
            fixed_state=[8, 3],
        )

    if request.challenge_id == "debug_poly_duplicate_exp":
        if request.action == "combine_like_terms":
            return DebuggingCheckResponse(
                resolved=True,
                message="Like terms merged! Duplicate x^2 nodes combined into 6x^2.",
                fixed_state=[6, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Duplicate exponents still appear in separate nodes.",
            fixed_state=[6, 2],
        )

    if request.challenge_id == "debug_poly_unsorted_order":
        if request.action == "sort_descending":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Sorted descending by exponent! Two-pointer merge now aligns terms cleanly."
                ),
                fixed_state=[5, 4, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Terms remain unsorted, causing missed exponent matches.",
            fixed_state=[5, 4, 2],
        )

    if request.challenge_id == "debug_poly_zero_coeff_leak":
        if request.action == "skip_zero_term":
            return DebuggingCheckResponse(
                resolved=True,
                message="Zero-coefficient guard applied! Cancelled term 0x^2 is omitted cleanly.",
                fixed_state=[5, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Zero-coefficient node is still allocated in the result list.",
            fixed_state=[5, 2],
        )

    if request.challenge_id == "debug_poly_lost_tail_pointer":
        if request.action == "relink_result_tail":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Pointer connection repaired! res_tail->next now links to the new term node."
                ),
                fixed_state=[5, 4, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Newly created term node was lost because res_tail->next was not updated.",
            fixed_state=[5, 4, 2],
        )

    if request.challenge_id == "debug_stack_wrong_init":
        if request.action == "init_top_minus_one":
            return DebuggingCheckResponse(
                resolved=True,
                message="Fixed! Initializing top = -1 places the first pushed item at index 0.",
                fixed_state=[10],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Initializing top = 0 skips index 0 and misreports empty stacks.",
            fixed_state=[10],
        )

    if request.challenge_id == "debug_stack_push_order":
        if request.action == "increment_before_store":
            return DebuggingCheckResponse(
                resolved=True,
                message="Repaired! Increment top++ before writing stack[top] = item.",
                fixed_state=[10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Writing before incrementing overwrites the existing top element.",
            fixed_state=[10, 20],
        )

    if request.challenge_id == "debug_stack_missing_overflow":
        if request.action == "add_overflow_guard":
            return DebuggingCheckResponse(
                resolved=True,
                message="Overflow guard active! Push safely blocks when top == capacity - 1.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Missing boundary check still allows out-of-bounds array writes.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_stack_missing_underflow":
        if request.action == "add_underflow_guard":
            return DebuggingCheckResponse(
                resolved=True,
                message="Underflow guard added! Pop safely stops when top == -1 / top == NULL.",
                fixed_state=[],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Popping an empty stack still decrements top to invalid negative indices.",
            fixed_state=[],
        )

    if request.challenge_id == "debug_stack_linked_top_update":
        if request.action == "link_before_move_top":
            return DebuggingCheckResponse(
                resolved=True,
                message="Linked stack repaired! new_node->next = top precedes top = new_node.",
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Overwriting top first detached the rest of the stack.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_stack_precedence_bug":
        if request.action == "pop_ge_precedence":
            return DebuggingCheckResponse(
                resolved=True,
                message="Fixed! Popping operators with >= precedence preserves standard order.",
                fixed_state=[1, 2, 3],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Operator stack failed to pop higher/equal precedence operators first.",
            fixed_state=[1, 2, 3],
        )

    if request.challenge_id == "debug_queue_false_overflow":
        if request.action == "use_circular_modulo":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Repaired! Circular (rear + 1) % capacity reuses freed front slots cleanly."
                ),
                fixed_state=[30, 40, 50],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Linear rear++ still blocks enqueue even when front slots are empty.",
            fixed_state=[30, 40, 50],
        )

    if request.challenge_id == "debug_queue_missing_wrap":
        if request.action == "apply_modulo_capacity":
            return DebuggingCheckResponse(
                resolved=True,
                message="Fixed! Modulo % capacity wraps rear safely from capacity - 1 back to 0.",
                fixed_state=[40, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Incrementing rear past capacity - 1 without modulo writes out of bounds.",
            fixed_state=[40, 20, 30],
        )

    if request.challenge_id == "debug_queue_stale_rear_linked":
        if request.action == "reset_rear_null":
            return DebuggingCheckResponse(
                resolved=True,
                message="Safe! When front becomes NULL after dequeue, rear is also set to NULL.",
                fixed_state=[],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Rear still points to the freed node (dangling pointer).",
            fixed_state=[],
        )

    if request.challenge_id == "debug_queue_circular_empty_full_clash":
        if request.action == "check_next_rear_equals_front":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Full condition (rear + 1) % cap == front distinguishes Full vs Empty."
                ),
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Checking front == rear alone confuses an empty queue with a full queue.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_queue_priority_wrong_order":
        if request.action == "insert_sorted_ascending_priority":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Sorted! Urgent lower-number priorities sit ahead of higher-number priorities."
                ),
                fixed_state=[30, 10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Plain FIFO append ignored priority values, delaying urgent P1 items.",
            fixed_state=[30, 10, 20],
        )

    if request.challenge_id == "debug_tree_bst_wrong_branch":
        if request.action == "go_left_when_smaller":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "BST invariant restored! Keys < node->value go left, keys > node->value go "
                    "right."
                ),
                fixed_state=[50, 30, 70],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Reversed branch comparison still breaks BST sorted ordering.",
            fixed_state=[50, 30, 70],
        )

    if request.challenge_id == "debug_tree_delete_drops_subtree":
        if request.action == "promote_existing_child":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Safe deletion! Promoting the single non-NULL child before free(node) "
                    "preserves the whole subtree."
                ),
                fixed_state=[50, 20, 70],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Setting parent link directly to NULL orphaned the surviving child subtree.",
            fixed_state=[50, 20, 70],
        )

    if request.challenge_id == "debug_tree_two_child_successor_bug":
        if request.action == "pick_right_subtree_min":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Walking succ->left down root->right finds the true inorder "
                    "successor."
                ),
                fixed_state=[60, 30, 70, 20, 40, 80],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Using root->right directly without descending left violates BST ordering.",
            fixed_state=[60, 30, 70, 20, 40, 80],
        )

    if request.challenge_id == "debug_tree_traversal_wrong_order":
        if request.action == "recurse_left_print_right":
            return DebuggingCheckResponse(
                resolved=True,
                message="Inorder fixed! Left -> Visit -> Right prints BST values sorted.",
                fixed_state=[20, 30, 40, 50, 70],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Visiting Root before Left produces Preorder instead of sorted Inorder.",
            fixed_state=[20, 30, 40, 50, 70],
        )

    if request.challenge_id == "debug_tree_free_parent_first":
        if request.action == "use_postorder_free":
            return DebuggingCheckResponse(
                resolved=True,
                message="Memory-safe! Postorder frees left and right children before freeing root.",
                fixed_state=[],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Freeing node before reading node->left / node->right causes use-after-free.",
            fixed_state=[],
        )

    if request.challenge_id == "debug_heap_wrong_parent_formula":
        if request.action == "use_i_minus_1_div_2":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! 0-indexed heap uses (i - 1) / 2 so indices 1 and 2 both map to "
                    "parent 0."
                ),
                fixed_state=[50, 30, 40],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Using i / 2 maps index 2 to wrong parent 1 in 0-indexed arrays.",
            fixed_state=[50, 30, 40],
        )

    if request.challenge_id == "debug_heap_sift_down_smaller_child":
        if request.action == "pick_max_of_children":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Max Heap invariant restored! Heapify-down always swaps with the LARGER "
                    "of the two children."
                ),
                fixed_state=[50, 30, 40, 10],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Swapping with left child unconditionally violates parent >= right child.",
            fixed_state=[50, 30, 40, 10],
        )

    if request.challenge_id == "debug_heap_extract_shifts_array":
        if request.action == "swap_last_then_heapify_down":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Complete tree shape preserved! Placing arr[size - 1] at index 0 maintains "
                    "O(log n) extraction."
                ),
                fixed_state=[40, 30, 20, 10],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Shifting elements left breaks parent-child 2i+1 / 2i+2 heap invariants.",
            fixed_state=[40, 30, 20, 10],
        )

    if request.challenge_id == "debug_heap_min_vs_max_sign":
        if request.action == "compare_child_less_than_parent":
            return DebuggingCheckResponse(
                resolved=True,
                message="Fixed! Min Heap sifts upward when arr[idx] < arr[parent].",
                fixed_state=[5, 10, 20],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Reversed comparison built a Max Heap instead of a Min Heap.",
            fixed_state=[5, 10, 20],
        )

    if request.challenge_id == "debug_heap_sort_includes_sorted_tail":
        if request.action == "pass_shrunk_heap_size":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Heap Sort fixed! Passing decreased heap_size keeps sorted suffix elements "
                    "untouched."
                ),
                fixed_state=[1, 3, 4, 5, 10],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Heapifying over total length pulls sorted elements back into the heap.",
            fixed_state=[1, 3, 4, 5, 10],
        )

    if request.challenge_id == "debug_adv_avl_wrong_bf_sign":
        if request.action == "height_left_minus_right":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! BF = height(left) - height(right) selects LL/LR (+2) vs RR/RL (-2)."
                ),
                fixed_state=[20, 10, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Swapping BF signs applies LL when RR is required, leaving the tree skewed.",
            fixed_state=[20, 10, 30],
        )

    if request.challenge_id == "debug_adv_btree_unsorted_keys":
        if request.action == "insert_sorted_and_check_order":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Repaired! B-Tree keys stay sorted inside each node so child ranges partition "
                    "cleanly."
                ),
                fixed_state=[10, 20, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Appending keys unsorted breaks multi-way child range comparisons.",
            fixed_state=[10, 20, 30],
        )

    if request.challenge_id == "debug_adv_bplus_broken_leaf_link":
        if request.action == "chain_right_next_left_next":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Leaf chain preserved! Setting new_leaf->next = leaf->next; leaf->next = "
                    "new_leaf keeps range scans intact."
                ),
                fixed_state=[10, 20, 30, 40],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Missing next link update disconnects right leaves from range scans.",
            fixed_state=[10, 20, 30, 40],
        )

    if request.challenge_id == "debug_adv_splay_stops_early":
        if request.action == "splay_until_root":
            return DebuggingCheckResponse(
                resolved=True,
                message="Splay loop repaired! Repeated rotations lift accessed node to root.",
                fixed_state=[20, 10, 30],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Stopping after one rotation leaves accessed node deep instead of at root.",
            fixed_state=[20, 10, 30],
        )

    if request.challenge_id == "debug_adv_trie_deletes_shared_prefix":
        if request.action == "unmark_and_prune_if_leaf":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Trie delete safe! Unmark is_end first and prune only when !is_end and "
                    "zero children remain."
                ),
                fixed_state=[1],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Freeing prefix nodes unconditionally destroys sibling words.",
            fixed_state=[1],
        )

    if request.challenge_id == "debug_graph_undirected_matrix":
        if request.action == "symmetrize_adj_u_v":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Undirected edges must update both adj[u][v] and adj[v][u] cleanly."
                ),
                fixed_state=[1, 1],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Updating only adj[u][v] makes the undirected graph half-directed.",
            fixed_state=[1, 1],
        )

    if request.challenge_id == "debug_graph_bfs_late_visited":
        if request.action == "mark_visited_on_enqueue":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Marking visited[nb] = 1 when enqueuing prevents duplicate queue "
                    "insertions."
                ),
                fixed_state=[0, 1, 2, 3],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Marking visited only on dequeue enqueues shared neighbors multiple times.",
            fixed_state=[0, 1, 2, 3],
        )

    if request.challenge_id == "debug_graph_undirected_cycle_parent":
        if request.action == "skip_immediate_parent":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Undirected cycle DFS ignores the immediate parent edge nb == parent "
                    "so a single undirected link is not falsely flagged as a cycle."
                ),
                fixed_state=[0],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message=(
                "Treating every visited neighbor as a cycle triggers false positives on parent."
            ),
            fixed_state=[0],
        )

    if request.challenge_id == "debug_graph_directed_cycle_color":
        if request.action == "check_rec_stack_gray":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Repaired! A directed cycle occurs only when hitting a vertex still in the "
                    "recursion stack (color == 1), not a completed cross/forward vertex (color 2)."
                ),
                fixed_state=[0, 1, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Flagging already-completed vertices produces false cycle alerts on DAGs.",
            fixed_state=[0, 1, 2],
        )

    if request.challenge_id == "debug_graph_dijkstra_negative":
        if request.action == "reject_negative_and_strict_lt":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Dijkstra rejects negative weights and relaxes iff "
                    "dist[u] + w < dist[v]."
                ),
                fixed_state=[0, 3, 1, 4],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Negative edges break Dijkstra's greedy settled invariant.",
            fixed_state=[0, 3, 1, 4],
        )

    if request.challenge_id == "debug_hash_missing_modulo_wrap":
        if request.action == "use_positive_mod_capacity":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Compute ((key % cap) + cap) % cap and (h + offset) % cap so probes "
                    "safely handle negative keys and wrap around the end of the array."
                ),
                fixed_state=[0, 1, 2],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Unbounded index math crashes out of bounds or writes negative array offsets.",
            fixed_state=[0, 1, 2],
        )

    if request.challenge_id == "debug_hash_delete_sets_empty":
        if request.action == "mark_tombstone_instead":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Open addressing deletion marks TOMBSTONE so later keys in a probe "
                    "chain remain searchable."
                ),
                fixed_state=[1, 2, 1],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Setting deleted open-addressing slots to EMPTY orphans downstream keys!",
            fixed_state=[1, 2, 1],
        )

    if request.challenge_id == "debug_hash_search_stops_tombstone":
        if request.action == "continue_past_tombstone":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Search repaired! Only SLOT_EMPTY terminates a probe search; TOMBSTONE slots "
                    "keep probing forward."
                ),
                fixed_state=[15],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Halting Search on a tombstone causes false misses for keys shifted later.",
            fixed_state=[15],
        )

    if request.challenge_id == "debug_hash_double_h2_zero":
        if request.action == "h2_prime_minus_mod":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Double hashing uses h2(k) = R - (|k| % R) where R < cap is prime, "
                    "guaranteeing non-zero step sizes in [1..R]."
                ),
                fixed_state=[3, 5],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message="Allowing h2(k) == 0 traps Double Hashing in an infinite self-probe loop!",
            fixed_state=[3, 5],
        )

    if request.challenge_id == "debug_hash_chain_lose_head":
        if request.action == "update_bucket_head_or_prev":
            return DebuggingCheckResponse(
                resolved=True,
                message=(
                    "Fixed! Unlinking the first node updates buckets[idx] = cur->next before "
                    "freeing cur, preserving the rest of the bucket chain."
                ),
                fixed_state=[14],
            )
        return DebuggingCheckResponse(
            resolved=False,
            message=(
                "Freeing head without reconnecting buckets[idx] loses remaining chain nodes."
            ),
            fixed_state=[14],
        )

    raise HTTPException(status_code=404, detail="Debugging challenge not found")


@router.post("/quiz/submit", response_model=QuizSubmitResponse)
def submit_quiz(
    request: QuizSubmitRequest,
    _principal: Annotated[AuthenticatedPrincipal | None, Depends(get_optional_principal)],
) -> QuizSubmitResponse:
    topic = request.topic.lower().replace("-", "_")

    if topic in ("doubly_linked_list", "doubly"):
        correct_answers = {
            "q1": "q1_opt_b",  # Node has data + prev + next
            "q2": "q2_opt_b",  # Deleting node with direct reference is O(1)
            "q3": "q3_opt_a",  # Backward traversal begins at tail
            "q4": "q4_opt_c",  # Reversing swaps prev and next for each node
            "q5": "q5_opt_c",  # Memory overhead: 2 pointers per node
            "q6": "q6_opt_a",  # NULL at both head->prev and tail->next
        }
        explanations = {
            "q1": "Each DLL node contains a value, a prev pointer, and a next pointer.",
            "q2": "Because DLL nodes know their predecessor via prev, unlinking is O(1).",
            "q3": "Backward traversal starts at tail and follows prev pointers.",
            "q4": "Reversing a DLL requires swapping prev/next and swapping head/tail.",
            "q5": (
                "On a 64-bit architecture, each node stores two 8-byte pointers "
                "(prev and next) plus data."
            ),
            "q6": (
                "In a linear DLL, the head node's prev pointer and the tail node's "
                "next pointer are both NULL."
            ),
        }
    elif topic in ("circular_linked_list", "circular_lists", "circular"):
        correct_answers = {
            "q1": "q1_opt_a",  # Tail next points to head
            "q2": "q2_opt_c",  # Traversal terminates when curr returns to head
            "q3": "q3_opt_b",  # Useful for round-robin scheduling
            "q4": "q4_opt_a",  # Single node points to itself
            "q5": "q5_opt_b",  # O(1) insertion at head when maintaining tail pointer
            "q6": "q6_opt_c",  # Deleting single node sets head and tail to NULL
        }
        explanations = {
            "q1": "In a circular linked list, the last node points back to the head node.",
            "q2": "Traversal must stop when the pointer reaches head to avoid infinite loops.",
            "q3": "Circular lists naturally model round-robin schedulers and resource cycling.",
            "q4": "A single-node circular list has its next pointer pointing back to itself.",
            "q5": "With a tail pointer, tail->next is head, so inserting at head or tail is O(1).",
            "q6": "Deleting the only node leaves zero nodes, so both head and tail become NULL.",
        }
    elif topic in (
        "polynomial",
        "polynomial_applications",
        "polynomial_arithmetic",
        "polynomial_linked_list",
    ):
        correct_answers = {
            "q1": "q1_opt_b",  # coeff, exp, next pointer
            "q2": "q2_opt_a",  # descending exponent order allows O(m + n) merge
            "q3": "q3_opt_c",  # zero-coefficient terms are omitted
            "q4": "q4_opt_b",  # sparse representation saves memory vs huge array
            "q5": "q5_opt_a",  # match exponents: add coeffs, keep exp
            "q6": "q6_opt_c",  # multiply terms: multiply coeffs, add exponents
        }
        explanations = {
            "q1": "Each polynomial linked-list node stores three fields: coeff, exp, and next.",
            "q2": (
                "Descending exponent ordering lets addition and subtraction use a "
                "single O(m + n) pass."
            ),
            "q3": (
                "Zero-coefficient terms evaluate to 0, so skipping them preserves "
                "sparse memory efficiency."
            ),
            "q4": (
                "A dense array for 3x^1000 + 2 wastes 999 zero slots, whereas a "
                "linked list uses only 2 nodes."
            ),
            "q5": (
                "When exponents match during addition, add coefficients and retain "
                "the shared exponent."
            ),
            "q6": (
                "Multiplying ax^m by bx^n gives (a * b)x^(m + n) — coefficients "
                "multiply and exponents add."
            ),
        }
    elif topic in ("stacks", "stack", "stack_operations"):
        correct_answers = {
            "q1": "q1_opt_a",  # LIFO principle
            "q2": "q2_opt_c",  # top = -1 for empty array stack
            "q3": "q3_opt_b",  # O(1) push and pop
            "q4": "q4_opt_b",  # Overflow when top == capacity - 1
            "q5": "q5_opt_a",  # Postfix evaluation uses operand stack
            "q6": "q6_opt_c",  # Tower of Hanoi moves = 2^n - 1
        }
        explanations = {
            "q1": "A stack obeys LIFO (Last-In, First-Out): insertions and removals occur at TOP.",
            "q2": (
                "An empty array stack starts with top = -1 so the first push increments "
                "top to 0."
            ),
            "q3": "Both array and linked-list stacks execute push, pop, and peek in O(1) time.",
            "q4": (
                "When top reaches capacity - 1, no slots remain, so pushing triggers "
                "Stack Overflow."
            ),
            "q5": (
                "Postfix evaluation pushes operands onto a stack and pops two operands "
                "whenever an operator arrives."
            ),
            "q6": "Solving Tower of Hanoi for N disks takes 2^N - 1 recursive disk moves.",
        }
    elif topic in ("queues", "queue", "queue_operations"):
        correct_answers = {
            "q1": "q1_opt_b",  # FIFO: first in, first out
            "q2": "q2_opt_a",  # False overflow in linear array queue
            "q3": "q3_opt_c",  # Circular wrap formula (rear + 1) % capacity
            "q4": "q4_opt_b",  # Linked queue must reset rear = NULL when empty
            "q5": "q5_opt_a",  # Input-restricted vs Output-restricted deque
            "q6": "q6_opt_c",  # Priority queue serves highest-priority element first
        }
        explanations = {
            "q1": (
                "A standard queue follows FIFO (First-In, First-Out): enqueue at REAR, "
                "dequeue at FRONT."
            ),
            "q2": (
                "Linear array queues suffer false overflow when rear reaches capacity - 1 "
                "despite empty slots left behind by earlier dequeues."
            ),
            "q3": (
                "Circular queues wrap indices using (rear + 1) % capacity and "
                "(front + 1) % capacity to reuse vacated front slots."
            ),
            "q4": (
                "When dequeuing the last node makes front == NULL, rear must also become "
                "NULL so it does not point to freed memory."
            ),
            "q5": (
                "A Deque allows insertion and deletion at both ends; input-restricted "
                "forbids insert-at-front while output-restricted forbids delete-at-rear."
            ),
            "q6": (
                "A Priority Queue orders elements by priority (here lower number = higher "
                "priority), breaking ties using FIFO order."
            ),
        }
    elif topic in ("trees", "tree", "binary-search-tree", "binary_search_tree"):
        correct_answers = {
            "q1": "q1_opt_c",  # Leaf node has degree 0 (no children)
            "q2": "q2_opt_a",  # Inorder traversal yields ascending sorted BST keys
            "q3": "q3_opt_b",  # Two-child delete replaces with inorder successor / predecessor
            "q4": "q4_opt_b",  # 0-indexed array left=2i+1, right=2i+2
            "q5": "q5_opt_c",  # Level-order traversal uses a FIFO queue
            "q6": "q6_opt_a",  # Postorder (Left, Right, Root) safely frees tree nodes
        }
        explanations = {
            "q1": "A leaf node has 0 children (degree 0), whereas internal nodes have degree >= 1.",
            "q2": "Inorder (Left -> Root -> Right) visits any Binary Search Tree in sorted order.",
            "q3": (
                "Deleting a two-child BST node replaces its key with its inorder successor "
                "(smallest node in right subtree) or inorder predecessor, then removes that node."
            ),
            "q4": (
                "In a 0-indexed binary tree array, node i has left child 2i + 1 and right child "
                "2i + 2."
            ),
            "q5": (
                "Level-order (Breadth-First) traversal uses a FIFO queue to visit "
                "level by level."
            ),
            "q6": (
                "Postorder visits left and right subtrees before the parent, making it safe to "
                "free() nodes without losing child pointers."
            ),
        }
    elif topic in ("heaps", "heap", "min-max-heap", "min_max_heap"):
        correct_answers = {
            "q1": "q1_opt_a",  # Complete binary tree + heap order property
            "q2": "q2_opt_c",  # 0-indexed parent=(i-1)//2, left=2i+1, right=2i+2
            "q3": "q3_opt_b",  # Bottom-up Floyd buildHeap runs in O(n)
            "q4": "q4_opt_b",  # Extract moves last leaf to root and heapifies down O(log n)
            "q5": "q5_opt_a",  # Max heap sort produces ascending order in place O(n log n)
            "q6": "q6_opt_c",  # Peek root runs in O(1) at index 0
        }
        explanations = {
            "q1": (
                "A Binary Heap is a complete binary tree satisfying either Max-Heap "
                "(parent >= children) or Min-Heap (parent <= children)."
            ),
            "q2": (
                "In a 0-indexed array heap, parent(i) = (i - 1) // 2, left(i) = 2i + 1, "
                "and right(i) = 2i + 2."
            ),
            "q3": (
                "Bottom-up heap construction starting from (n // 2) - 1 down to 0 runs "
                "in O(n) total work."
            ),
            "q4": (
                "Extract root moves the last array item to index 0 and sifts down along "
                "the tree height in O(log n) time."
            ),
            "q5": (
                "Max-Heap Sort places each extracted maximum into the sorted suffix, "
                "producing an ascending array in O(n log n) time."
            ),
            "q6": "The minimum or maximum element sits directly at index 0, so Peek is O(1).",
        }
    elif topic in ("advanced-trees", "advanced_trees", "avl-trees", "avl", "advanced_tree"):
        correct_answers = {
            "q1": "q1_opt_b",  # AVL valid BF in {-1, 0, +1}
            "q2": "q2_opt_a",  # LR imbalance rotates child left then parent right
            "q3": "q3_opt_c",  # Order-3 B-Tree holds max 2 keys (3 children)
            "q4": "q4_opt_b",  # B+ Tree stores all data/keys in linked leaves
            "q5": "q5_opt_a",  # Splay Zig-Zig & Zig-Zag lift accessed node to root
            "q6": "q6_opt_c",  # Trie search vs prefix search checks is_end flag
        }
        explanations = {
            "q1": "An AVL node is height-balanced iff its balance factor stays in {-1, 0, +1}.",
            "q2": (
                "LR imbalance (+2 parent with -1 left child) first rotates the left child left, "
                "then rotates the parent right."
            ),
            "q3": "A B-Tree of Knuth order M has at most M children and at most M - 1 keys.",
            "q4": (
                "B+ Trees keep all keys in leaves linked via next pointers, while internal nodes "
                "hold routing separators for fast search and range scans."
            ),
            "q5": (
                "Splay Trees move every accessed node to the root using Zig, Zig-Zig, and "
                "Zig-Zag rotations for amortized O(log n) performance."
            ),
            "q6": (
                "Exact search requires path match AND is_end == true, whereas prefix search "
                "only requires the character path to exist."
            ),
        }
    elif topic in ("graphs", "graph", "graph_traversals"):
        correct_answers = {
            "q1": "q1_opt_a",  # Directed vs undirected degree (in+out vs incident edges)
            "q2": "q2_opt_c",  # Adj Matrix O(V^2) space O(1) lookup vs Adj List O(V+E)
            "q3": "q3_opt_b",  # BFS uses FIFO queue & explores level by level
            "q4": "q4_opt_a",  # DFS uses recursion/stack & explores depth first
            "q5": "q5_opt_b",  # Directed cycle = back edge to in-stack (gray) vertex
            "q6": "q6_opt_c",  # Dijkstra requires non-negative edge weights
        }
        explanations = {
            "q1": (
                "In a directed graph, out-degree counts outgoing edges and in-degree counts "
                "incoming edges, while undirected vertices count total incident edges."
            ),
            "q2": (
                "Adjacency Matrix uses O(V^2) space with O(1) edge lookup; Adjacency List uses "
                "O(V + E) space well-suited for sparse graphs."
            ),
            "q3": (
                "BFS manages its frontier with a FIFO Queue, guaranteeing shortest hop-count paths "
                "in unweighted graphs."
            ),
            "q4": (
                "DFS plunges along each branch via the call stack/LIFO Stack and backtracks when "
                "no unvisited neighbors remain."
            ),
            "q5": (
                "Directed cycle detection flags a cycle only when traversing an edge into an "
                "ancestor still active in the current DFS recursion stack."
            ),
            "q6": (
                "Dijkstra relies on non-negative edge weights so once the minimum unsettled "
                "vertex is picked, no later path can reduce its shortest distance."
            ),
        }
    elif topic in ("hashing", "hash", "hash_tables"):
        correct_answers = {
            "q1": "q1_opt_c",  # h(key) = ((key % cap) + cap) % cap maps key to bucket index
            "q2": "q2_opt_a",  # Separate chaining stores collisions in per-bucket linked lists
            "q3": "q3_opt_b",  # Linear probing (+1) suffers primary clustering
            "q4": "q4_opt_a",  # Double hashing h2(k)=R-(k%R) avoids secondary clustering & 0 step
            "q5": "q5_opt_c",  # Tombstones let open-address search continue past deleted slots
            "q6": "q6_opt_b",  # Load factor = size / capacity; rehashing doubles size & moves keys
        }
        explanations = {
            "q1": (
                "A hash function compresses keys into bounded indices [0..capacity - 1] via "
                "positive modulo arithmetic."
            ),
            "q2": (
                "Open hashing / Separate Chaining attaches a linked list to each bucket index, "
                "allowing multiple colliding keys to coexist without probing other buckets."
            ),
            "q3": (
                "Linear probing checks consecutive slots (h1 + i) % cap, causing contiguous runs "
                "of occupied cells to grow together (primary clustering)."
            ),
            "q4": (
                "Double hashing computes a key-dependent non-zero step h2(k) = R - (|k| % R) "
                "so keys colliding at h1 disperse along different probe sequences."
            ),
            "q5": (
                "Marking deleted open-addressing slots as TOMBSTONE stops search from terminating "
                "early while allowing future inserts to recycle the slot."
            ),
            "q6": (
                "Load factor alpha = n / capacity triggers resizing + rehashing into a larger "
                "prime capacity because modulo indices change when capacity changes."
            ),
        }
    else:
        correct_answers = {
            "q1": "q1_opt_b",  # Node contains data + next pointer
            "q2": "q2_opt_a",  # Insertion at head is O(1)
            "q3": "q3_opt_c",  # Deleting without prev reference requires O(n) traversal
            "q4": "q4_opt_b",  # Last node's next pointer points to NULL
        }
        explanations = {
            "q1": "A singly linked list node contains data and a pointer to the next node.",
            "q2": "Prepending to the front requires allocating node and updating head (O(1)).",
            "q3": "Finding predecessor before target requires a linear scan from head.",
            "q4": "A non-circular singly linked list is terminated by pointing next to NULL.",
        }

    score = 0
    results = {}
    for q_id, expected_ans in correct_answers.items():
        user_ans = request.answers.get(q_id)
        is_match = user_ans == expected_ans
        results[q_id] = is_match
        if is_match:
            score += 1

    total = len(correct_answers)
    return QuizSubmitResponse(
        score=score,
        total=total,
        passed=(score >= 3),
        results=results,
        explanations=explanations,
    )
