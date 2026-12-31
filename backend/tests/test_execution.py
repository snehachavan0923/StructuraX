from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)


def test_execution_sll_insert_front():
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 1,  # INSERT_FRONT
            "current_list": [14, 29, 42],
            "value": 7,
            "position": 0,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["schema_version"] == "1.0.0"
    assert data["operation"] == "INSERT_FRONT"
    assert data["final_state"]["nodes"] == [7, 14, 29, 42]
    assert data["validation"]["valid"] is True
    event_types = [e["event_type"] for e in data["events"]]
    assert "ALLOCATE_NODE" in event_types
    assert "SET_NEXT" in event_types
    assert "UPDATE_HEAD" in event_types


def test_execution_sll_delete_back():
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 5,  # DELETE_BACK
            "current_list": [10, 20, 30],
            "value": 0,
            "position": 0,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["final_state"]["nodes"] == [10, 20]
    assert data["validation"]["valid"] is True


def test_execution_sll_search():
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 7,  # SEARCH
            "current_list": [10, 25, 50],
            "value": 25,
            "position": 0,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["operation"] == "SEARCH"
    assert data["events"][-1]["payload"]["found"] is True


def test_execution_sll_reverse():
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 10,  # REVERSE_ITERATIVE
            "current_list": [1, 2, 3],
            "value": 0,
            "position": 0,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["operation"] == "REVERSE_ITERATIVE"
    assert data["final_state"]["nodes"] == [3, 2, 1]


def test_execution_sll_insert_at_position_exact_pointers():
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 3,  # INSERT_AT
            "current_list": [10, 20, 40],
            "value": 30,
            "position": 2,  # 3rd position (after 20, before 40)
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["validation"]["valid"] is True
    assert data["final_state"] == {"size": 4, "nodes": [10, 20, 30, 40], "head": "node-0"}

    events = data["events"]
    alloc = next(e for e in events if e["event_type"] == "ALLOCATE_NODE")
    assert alloc["node_id"] == "node-3"
    assert alloc["payload"]["value"] == 30
    assert alloc["payload"]["address"] == "0x40"

    set_nexts = [e for e in events if e["event_type"] == "SET_NEXT"]
    assert len(set_nexts) == 2
    assert set_nexts[0]["node_id"] == "node-3"
    assert set_nexts[0]["payload"]["pred"] == "node-1"
    assert set_nexts[0]["payload"]["target"] == "node-2"
    assert set_nexts[1]["node_id"] == "node-1"
    assert set_nexts[1]["payload"]["target"] == "node-3"


def test_execution_sll_insertion_scenarios():
    # Empty list -> INSERT_FRONT
    r_empty = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 1,
            "current_list": [],
            "value": 10,
            "position": 0,
        },
    )
    assert r_empty.status_code == 200
    assert r_empty.json()["final_state"] == {"size": 1, "nodes": [10], "head": "node-0"}

    # Single node -> INSERT_BACK
    r_single = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 2,
            "current_list": [10],
            "value": 20,
            "position": 0,
        },
    )
    assert r_single.status_code == 200
    assert r_single.json()["final_state"] == {"size": 2, "nodes": [10, 20], "head": "node-0"}

    # Beginning -> INSERT_AT pos 0 updates head
    r_beg = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 3,
            "current_list": [10, 20, 40],
            "value": 5,
            "position": 0,
        },
    )
    assert r_beg.status_code == 200
    assert r_beg.json()["final_state"] == {"size": 4, "nodes": [5, 10, 20, 40], "head": "node-3"}

    # End -> INSERT_AT pos 3 links tail->newNode and newNode->NULL
    r_end = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "singly_linked_list",
            "operation": 3,
            "current_list": [10, 20, 40],
            "value": 50,
            "position": 3,
        },
    )
    assert r_end.status_code == 200
    assert r_end.json()["final_state"] == {"size": 4, "nodes": [10, 20, 40, 50], "head": "node-0"}


def test_execution_dll_operations():
    # Insert front in DLL
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "doubly_linked_list",
            "operation": 1,  # INSERT_FRONT
            "current_list": [20, 30],
            "value": 10,
            "position": 0,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["operation"] == "INSERT_FRONT"
    assert data["final_state"]["nodes"] == [10, 20, 30]
    allocate = next(e for e in data["events"] if e["event_type"] == "ALLOCATE_NODE")
    assert allocate["node_id"] == "node-2"
    set_next = next(e for e in data["events"] if e["event_type"] == "SET_NEXT")
    assert set_next["node_id"] == "node-2"
    update_head = next(e for e in data["events"] if e["event_type"] == "UPDATE_HEAD")
    assert update_head["node_id"] == "node-2"

    # Reverse DLL
    rev_resp = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "doubly_linked_list",
            "operation": 14,  # REVERSE
            "current_list": [10, 20, 30],
        },
    )
    assert rev_resp.status_code == 200
    assert rev_resp.json()["final_state"]["nodes"] == [30, 20, 10]
    rev_data = rev_resp.json()
    swap = next(e for e in rev_data["events"] if e["event_type"] == "UPDATE_POINTER")
    assert swap["payload"]["desc"] == "swapped prev and next"
    completion = next(e for e in rev_data["events"] if e["event_type"] == "OPERATION_COMPLETE")
    assert completion["payload"]["status"] == "reversed_doubly_linked_list"


def test_execution_cll_operations():
    # Insert back in CLL
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "circular_linked_list",
            "operation": 2,  # INSERT_BACK
            "current_list": [10, 20],
            "value": 30,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["final_state"]["nodes"] == [10, 20, 30]
    assert data["final_state"]["is_circular"] is True

    # Traverse CLL (verifies loop terminates)
    trav_resp = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "circular_linked_list",
            "operation": 8,  # TRAVERSE
            "current_list": [10, 20, 30],
        },
    )
    assert trav_resp.status_code == 200
    assert trav_resp.json()["operation"] == "TRAVERSE"


def test_execution_polynomial():
    # (4x^2 + 3) + (2x^2 + 5x + 1)
    response = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "polynomial",
            "operation": 2,  # ADD
            "coeffs1": [4, 3],
            "exps1": [2, 0],
            "coeffs2": [2, 5, 1],
            "exps2": [2, 1, 0],
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["operation"] == "ADD"
    assert "6x^2 + 5x + 4" in data["final_state"]["expression"]

    # Subtract with polynomial_applications topic slug
    sub_resp = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "polynomial_applications",
            "operation": 3,  # SUBTRACT
            "coeffs1": [5, 4, 2],
            "exps1": [3, 2, 0],
            "coeffs2": [3, 2, 1],
            "exps2": [3, 1, 0],
        },
    )
    assert sub_resp.status_code == 200
    sub_data = sub_resp.json()
    assert sub_data["operation"] == "SUBTRACT"
    assert sub_data["final_state"]["terms"] == [
        {"coeff": 2, "exp": 3},
        {"coeff": 4, "exp": 2},
        {"coeff": -2, "exp": 1},
        {"coeff": 1, "exp": 0},
    ]

    # Multiply with step events
    mul_resp = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "polynomial_applications",
            "operation": 4,  # MULTIPLY
            "coeffs1": [2, 1],
            "exps1": [1, 0],
            "coeffs2": [3, 2],
            "exps2": [1, 0],
        },
    )
    assert mul_resp.status_code == 200
    mul_data = mul_resp.json()
    assert mul_data["operation"] == "MULTIPLY"
    assert "6x^2 + 7x + 2" in mul_data["final_state"]["expression"]
    assert any(e["event_type"] == "VISIT_NODE" for e in mul_data["events"])
    assert any(e["event_type"] == "COMPARE" for e in mul_data["events"])


def test_predict_and_debug_checks():
    # SLL predict
    res_pred = client.post(
        "/api/v1/execution/predict/check",
        json={"scenario_id": "pred_insert_front", "selected_option_id": "opt_set_next"},
    )
    assert res_pred.status_code == 200
    assert res_pred.json()["is_correct"] is True

    # DLL predict
    res_dll = client.post(
        "/api/v1/execution/predict/check",
        json={"scenario_id": "pred_dll_insert_front", "selected_option_id": "opt_head_prev"},
    )
    assert res_dll.status_code == 200
    assert res_dll.json()["is_correct"] is True

    # CLL debug
    res_cll = client.post(
        "/api/v1/execution/debug/check",
        json={"challenge_id": "debug_cll_broken_cycle", "action": "close_circle"},
    )
    assert res_cll.status_code == 200
    assert res_cll.json()["resolved"] is True

    # Polynomial predict, debug, quiz
    res_poly_pred = client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "polynomial_applications",
            "scenario_id": "pred_poly_match_exp",
            "selected_option_id": "opt_combine_coeffs",
        },
    )
    assert res_poly_pred.status_code == 200
    assert res_poly_pred.json()["is_correct"] is True

    res_poly_dbg = client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "polynomial_applications",
            "challenge_id": "debug_poly_wrong_exp_add",
            "action": "keep_common_exponent",
        },
    )
    assert res_poly_dbg.status_code == 200
    assert res_poly_dbg.json()["resolved"] is True

    res_poly_quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "polynomial_applications",
            "answers": {
                "q1": "q1_opt_b",
                "q2": "q2_opt_a",
                "q3": "q3_opt_c",
                "q4": "q4_opt_b",
                "q5": "q5_opt_a",
                "q6": "q6_opt_c",
            },
        },
    )
    assert res_poly_quiz.status_code == 200
    assert res_poly_quiz.json()["score"] == 6
    assert res_poly_quiz.json()["passed"] is True


def test_execution_stacks():
    # Array push within capacity
    arr_push = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "stacks",
            "impl_mode": "array",
            "capacity": 3,
            "operation": 1,  # PUSH
            "current_list": [10, 20],
            "value": 30,
        },
    )
    assert arr_push.status_code == 200
    data = arr_push.json()
    assert data["operation"] == "PUSH"
    assert data["final_state"]["impl"] == "array"
    assert data["final_state"]["nodes"] == [10, 20, 30]
    assert data["final_state"]["top_index"] == 2
    assert data["final_state"]["is_full"] is True

    # Array push overflow
    arr_overflow = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "stacks",
            "impl_mode": "array",
            "capacity": 3,
            "operation": 1,
            "current_list": [10, 20, 30],
            "value": 40,
        },
    )
    assert arr_overflow.status_code == 200
    assert arr_overflow.json()["validation"]["valid"] is False

    # Linked-list pop
    ll_pop = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "stacks",
            "impl_mode": "linked_list",
            "operation": 2,  # POP
            "current_list": [10, 20, 30],
        },
    )
    assert ll_pop.status_code == 200
    ll_data = ll_pop.json()
    assert ll_data["final_state"]["impl"] == "linked_list"
    assert ll_data["final_state"]["nodes"] == [10, 20]
    assert ll_data["final_state"]["result_value"] == 30
    assert any(e["event_type"] == "RELEASE_NODE" for e in ll_data["events"])

    # Stack predict / debug / quiz
    res_stack_pred = client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "stacks",
            "scenario_id": "pred_stack_push_top",
            "selected_option_id": "opt_top_becomes_2",
        },
    )
    assert res_stack_pred.status_code == 200
    assert res_stack_pred.json()["is_correct"] is True

    res_stack_dbg = client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "stacks",
            "challenge_id": "debug_stack_wrong_init",
            "action": "init_top_minus_one",
        },
    )
    assert res_stack_dbg.status_code == 200
    assert res_stack_dbg.json()["resolved"] is True

    res_stack_quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "stacks",
            "answers": {
                "q1": "q1_opt_a",
                "q2": "q2_opt_c",
                "q3": "q3_opt_b",
                "q4": "q4_opt_b",
                "q5": "q5_opt_a",
                "q6": "q6_opt_c",
            },
        },
    )
    assert res_stack_quiz.status_code == 200
    assert res_stack_quiz.json()["score"] == 6


def test_execution_queues() -> None:
    # Linear array false overflow when front_index=2, nodes=[30, 40], capacity=4 -> rear=3
    lin_overflow = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "queues",
            "impl_mode": "linear_array",
            "capacity": 4,
            "front_index": 2,
            "operation": 1,  # ENQUEUE
            "current_list": [30, 40],
            "value": 50,
        },
    )
    assert lin_overflow.status_code == 200
    assert lin_overflow.json()["validation"]["valid"] is False

    # Linked-list dequeue releases node
    ll_deq = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "queues",
            "impl_mode": "linked_list",
            "operation": 2,  # DEQUEUE
            "current_list": [10, 20, 30],
        },
    )
    assert ll_deq.status_code == 200
    ll_data = ll_deq.json()
    assert ll_data["final_state"]["impl"] == "linked_list"
    assert ll_data["final_state"]["nodes"] == [20, 30]
    assert ll_data["final_state"]["result_value"] == 10
    assert any(e["event_type"] == "RELEASE_NODE" for e in ll_data["events"])

    # Circular wraparound reuse of freed slot 0
    circ_enq = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "queues",
            "impl_mode": "circular",
            "capacity": 4,
            "front_index": 2,
            "operation": 1,  # ENQUEUE
            "current_list": [30, 40],
            "value": 50,
        },
    )
    assert circ_enq.status_code == 200
    circ_data = circ_enq.json()
    assert circ_data["validation"]["valid"] is True
    assert circ_data["final_state"]["rear_index"] == 0
    assert circ_data["final_state"]["slots"][0] == 50

    # Deque insert front with wraparound
    deq_ins_front = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "queues",
            "impl_mode": "deque",
            "capacity": 4,
            "front_index": 0,
            "operation": 8,  # INSERT_FRONT
            "current_list": [10, 20],
            "value": 5,
        },
    )
    assert deq_ins_front.status_code == 200
    deq_data = deq_ins_front.json()
    assert deq_data["validation"]["valid"] is True
    assert deq_data["final_state"]["front_index"] == 3
    assert deq_data["final_state"]["nodes"] == [5, 10, 20]

    # Priority queue sorted insertion
    prio_enq = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "queues",
            "impl_mode": "priority",
            "capacity": 6,
            "operation": 1,  # ENQUEUE
            "current_list": [10, 20],
            "initial_priorities": [2, 4],
            "value": 99,
            "priority": 1,
        },
    )
    assert prio_enq.status_code == 200
    prio_data = prio_enq.json()
    assert prio_data["final_state"]["nodes"] == [99, 10, 20]
    assert prio_data["final_state"]["priorities"] == [1, 2, 4]

    # Queue predict / debug / quiz
    res_q_pred = client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "queues",
            "scenario_id": "pred_queue_circular_wrap",
            "selected_option_id": "opt_wrap_index_0",
        },
    )
    assert res_q_pred.status_code == 200
    assert res_q_pred.json()["is_correct"] is True

    res_q_dbg = client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "queues",
            "challenge_id": "debug_queue_false_overflow",
            "action": "use_circular_modulo",
        },
    )
    assert res_q_dbg.status_code == 200
    assert res_q_dbg.json()["resolved"] is True

    res_q_quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "queues",
            "answers": {
                "q1": "q1_opt_b",
                "q2": "q2_opt_a",
                "q3": "q3_opt_c",
                "q4": "q4_opt_b",
                "q5": "q5_opt_a",
                "q6": "q6_opt_c",
            },
        },
    )
    assert res_q_quiz.status_code == 200
    assert res_q_quiz.json()["score"] == 6


def test_execution_trees() -> None:
    base = [50, 30, 70, 20, 40, 60, 80]

    # Insert new node
    res_ins = client.post(
        "/api/v1/execution/run",
        json={"topic": "trees", "operation": 1, "current_list": [50, 30, 70], "value": 20},
    )
    assert res_ins.status_code == 200
    ins_data = res_ins.json()
    assert ins_data["validation"]["valid"] is True
    assert ins_data["final_state"]["inorder"] == [20, 30, 50, 70]

    # Duplicate rejected
    res_dup = client.post(
        "/api/v1/execution/run",
        json={"topic": "trees", "operation": 1, "current_list": base, "value": 40},
    )
    assert res_dup.status_code == 200
    assert res_dup.json()["validation"]["valid"] is False

    # Search found & missing
    res_search = client.post(
        "/api/v1/execution/run",
        json={"topic": "trees", "operation": 2, "current_list": base, "value": 60},
    )
    assert res_search.status_code == 200
    assert res_search.json()["final_state"]["found"] is True

    res_miss = client.post(
        "/api/v1/execution/run",
        json={"topic": "trees", "operation": 2, "current_list": base, "value": 99},
    )
    assert res_miss.status_code == 200
    assert res_miss.json()["validation"]["valid"] is False

    # Delete two-children root (50 -> 60)
    res_del = client.post(
        "/api/v1/execution/run",
        json={"topic": "trees", "operation": 3, "current_list": base, "value": 50},
    )
    assert res_del.status_code == 200
    del_data = res_del.json()
    assert del_data["final_state"]["delete_case"] == "two_children"
    assert del_data["final_state"]["inorder"] == [20, 30, 40, 60, 70, 80]

    # Traversals: Preorder, Inorder, Postorder, Level-order
    for op, expected in [
        (4, [50, 30, 20, 40, 70, 60, 80]),
        (5, [20, 30, 40, 50, 60, 70, 80]),
        (6, [20, 40, 30, 60, 80, 70, 50]),
        (7, [50, 30, 70, 20, 40, 60, 80]),
    ]:
        res_tr = client.post(
            "/api/v1/execution/run",
            json={"topic": "trees", "operation": op, "current_list": base},
        )
        assert res_tr.status_code == 200
        assert res_tr.json()["final_state"]["traversal_order"] == expected

    # Predict / Debug / Quiz
    assert client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "trees",
            "scenario_id": "pred_tree_bst_delete_two_children",
            "selected_option_id": "opt_inorder_successor_60",
        },
    ).json()["is_correct"]

    assert client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "trees",
            "challenge_id": "debug_tree_bst_wrong_branch",
            "action": "go_left_when_smaller",
        },
    ).json()["resolved"]

    quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "trees",
            "answers": {
                "q1": "q1_opt_c",
                "q2": "q2_opt_a",
                "q3": "q3_opt_b",
                "q4": "q4_opt_b",
                "q5": "q5_opt_c",
                "q6": "q6_opt_a",
            },
        },
    ).json()
    assert quiz["score"] == 6


def test_execution_heaps() -> None:
    # Empty underflow extract
    res_empty = client.post(
        "/api/v1/execution/run",
        json={"topic": "heaps", "impl_mode": "max", "operation": 2, "current_list": []},
    )
    assert res_empty.status_code == 200
    assert res_empty.json()["validation"]["valid"] is False

    # Max-Heap insert sift up
    res_ins = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "heaps",
            "impl_mode": "max",
            "capacity": 7,
            "operation": 1,
            "current_list": [50, 30, 40, 10, 20],
            "value": 60,
        },
    )
    assert res_ins.status_code == 200
    assert res_ins.json()["final_state"]["nodes"] == [60, 30, 50, 10, 20, 40]

    # Capacity overflow guard
    res_ovf = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "heaps",
            "impl_mode": "max",
            "capacity": 3,
            "operation": 1,
            "current_list": [50, 30, 40],
            "value": 99,
        },
    )
    assert res_ovf.status_code == 200
    assert res_ovf.json()["validation"]["valid"] is False

    # Min-Heap bottom-up build with duplicates
    res_bld = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "heaps",
            "impl_mode": "min",
            "capacity": 10,
            "operation": 4,
            "current_list": [30, 10, 20, 10, 5],
        },
    )
    assert res_bld.status_code == 200
    assert res_bld.json()["final_state"]["nodes"] == [5, 10, 20, 30, 10]

    # Heap Sort (Max-Heap -> ascending)
    res_sort = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "heaps",
            "impl_mode": "max",
            "capacity": 10,
            "operation": 5,
            "current_list": [4, 10, 3, 5, 1],
        },
    )
    assert res_sort.status_code == 200
    assert res_sort.json()["final_state"]["nodes"] == [1, 3, 4, 5, 10]

    # Predict / Debug / Quiz
    assert client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "heaps",
            "scenario_id": "pred_heap_insert_sift_up",
            "selected_option_id": "opt_sift_to_root",
        },
    ).json()["is_correct"]

    assert client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "heaps",
            "challenge_id": "debug_heap_wrong_parent_formula",
            "action": "use_i_minus_1_div_2",
        },
    ).json()["resolved"]

    quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "heaps",
            "answers": {
                "q1": "q1_opt_a",
                "q2": "q2_opt_c",
                "q3": "q3_opt_b",
                "q4": "q4_opt_b",
                "q5": "q5_opt_a",
                "q6": "q6_opt_c",
            },
        },
    ).json()
    assert quiz["score"] == 6


def test_execution_advanced_trees() -> None:
    # 1. AVL: LL, RR, LR, RL rotations + duplicate + empty/missing + delete rebalance
    avl_ll = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "avl",
            "operation": 1,
            "current_list": [30, 20],
            "value": 10,
        },
    ).json()
    assert avl_ll["final_state"]["rotation"] == "LL"
    assert avl_ll["final_state"]["nodes"] == [10, 20, 30]
    assert "before_rotation_nodes" in avl_ll["final_state"]

    avl_dup = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "avl",
            "operation": 1,
            "current_list": [20, 10, 30],
            "value": 20,
        },
    ).json()
    assert avl_dup["validation"]["valid"] is False

    avl_empty_srch = client.post(
        "/api/v1/execution/run",
        json={"topic": "advanced-trees", "impl_mode": "avl", "operation": 2, "value": 99},
    ).json()
    assert avl_empty_srch["validation"]["valid"] is False

    # 2. B-Tree Order 3 & 4: insert split + delete
    bt_split = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "btree",
            "order": 3,
            "operation": 1,
            "current_list": [10, 20],
            "value": 30,
        },
    ).json()
    assert bt_split["validation"]["valid"] is True
    assert any(e["event_type"] == "SPLIT_NODE" for e in bt_split["events"])

    bt_o4 = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "btree",
            "order": 4,
            "operation": 1,
            "current_list": [10, 20, 30],
            "value": 40,
        },
    ).json()
    assert bt_o4["final_state"]["order"] == 4
    assert any(e["event_type"] == "SPLIT_NODE" for e in bt_o4["events"])

    # 3. B+ Tree: leaf split + range scan along leaf_chain + delete
    bp_scan = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "bplus",
            "order": 3,
            "operation": 5,
            "current_list": [10, 20, 30, 40, 50],
            "value": 20,
        },
    ).json()
    assert bp_scan["final_state"]["scan_values"] == [20, 30, 40, 50]
    assert len(bp_scan["final_state"]["leaf_chain"]) >= 2

    bp_del = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "bplus",
            "order": 3,
            "operation": 3,
            "current_list": [10, 20, 30, 40, 50],
            "value": 10,
        },
    ).json()
    assert bp_del["validation"]["valid"] is True
    assert bp_del["final_state"]["nodes"] == [20, 30, 40, 50]

    # 4. Splay Tree: search hit & miss splay + Zig-Zag
    sp_srch = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "splay",
            "operation": 2,
            "current_list": [30, 20, 10],
            "value": 30,
        },
    ).json()
    assert sp_srch["final_state"]["found"] is True
    assert sp_srch["final_state"]["tree_nodes"][0]["value"] == 30

    sp_miss = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "splay",
            "operation": 2,
            "current_list": [30, 20, 10],
            "value": 999,
        },
    ).json()
    assert sp_miss["validation"]["valid"] is False
    assert sp_miss["final_state"]["found"] is False

    # 5. Trie: prefix vs exact + delete prune + invalid/missing word
    tr_pre = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "trie",
            "operation": 4,
            "initial_words": "cat,car",
            "word": "ca",
        },
    ).json()
    assert tr_pre["final_state"]["prefix_match"] is True

    tr_exact = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "trie",
            "operation": 2,
            "initial_words": "cat,car",
            "word": "ca",
        },
    ).json()
    assert tr_exact["validation"]["valid"] is False

    tr_del = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "advanced-trees",
            "impl_mode": "trie",
            "operation": 3,
            "initial_words": "cat,car",
            "word": "car",
        },
    ).json()
    assert tr_del["final_state"]["words"] == ["cat"]

    # Predict / Debug / Quiz
    assert client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "advanced-trees",
            "scenario_id": "pred_adv_avl_lr_rotation",
            "selected_option_id": "opt_avl_lr_double",
        },
    ).json()["is_correct"]

    assert client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "advanced-trees",
            "challenge_id": "debug_adv_bplus_broken_leaf_link",
            "action": "chain_right_next_left_next",
        },
    ).json()["resolved"]

    quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "advanced-trees",
            "answers": {
                "q1": "q1_opt_b",
                "q2": "q2_opt_a",
                "q3": "q3_opt_c",
                "q4": "q4_opt_b",
                "q5": "q5_opt_a",
                "q6": "q6_opt_c",
            },
        },
    ).json()
    assert quiz["score"] == 6


def test_execution_graphs() -> None:
    # 1. Undirected weighted add edge + matrix/list parity + negative/duplicate/invalid guards
    v_res = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=0;W=1;V=0,1;E=",
            "directed": False,
            "weighted": True,
            "operation": 3,  # ADD_EDGE
            "source_vertex": 0,
            "target_vertex": 1,
            "weight": 5,
        },
    ).json()
    assert v_res["validation"]["valid"] is True
    assert v_res["final_state"]["adj_matrix"]["rows"] == [[None, 5], [5, None]]

    dup_edge = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": v_res["final_state"]["serialized"],
            "directed": False,
            "weighted": True,
            "operation": 3,
            "source_vertex": 0,
            "target_vertex": 1,
            "weight": 5,
        },
    ).json()
    assert dup_edge["validation"]["valid"] is False

    bad_w = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=0;W=1;V=0,1;E=",
            "directed": False,
            "weighted": True,
            "operation": 3,
            "source_vertex": 0,
            "target_vertex": 1,
            "weight": -4,
        },
    ).json()
    assert bad_w["validation"]["valid"] is False

    # 2. BFS & DFS on disconnected graph
    bfs = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=0;W=0;V=0,1,2,3,4;E=0-1:1,0-2:1,1-3:1",
            "directed": False,
            "weighted": False,
            "operation": 5,  # BFS
            "source_vertex": 0,
        },
    ).json()
    assert bfs["validation"]["valid"] is True
    assert bfs["final_state"]["traversal_order"] == [0, 1, 2, 3]

    dfs = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=0;W=0;V=0,1,2,3,4;E=0-1:1,0-2:1,1-3:1",
            "directed": False,
            "weighted": False,
            "operation": 6,  # DFS
            "source_vertex": 0,
        },
    ).json()
    assert dfs["validation"]["valid"] is True
    assert dfs["final_state"]["traversal_order"] == [0, 1, 3, 2]

    # 3. Directed cycle detect & Connected Components
    cyc = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=1;W=0;V=0,1,2;E=0-1:1,1-2:1,2-0:1",
            "directed": True,
            "weighted": False,
            "operation": 7,  # CYCLE_DETECT
        },
    ).json()
    assert cyc["final_state"]["has_cycle"] is True

    comps = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=0;W=0;V=0,1,2,3,4;E=0-1:1,2-3:1",
            "directed": False,
            "weighted": False,
            "operation": 8,  # CONNECTED_COMPONENTS
        },
    ).json()
    assert comps["final_state"]["component_count"] == 3

    # 4. Dijkstra weighted shortest path + unreachable INF + negative reject
    dijk = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=1;W=1;V=0,1,2,3,4;E=0-1:4,0-2:1,2-1:2,1-3:1",
            "directed": True,
            "weighted": True,
            "operation": 9,  # DIJKSTRA
            "source_vertex": 0,
        },
    ).json()
    assert dijk["validation"]["valid"] is True
    assert dijk["final_state"]["distances"] == {
        "v-0": 0,
        "v-1": 3,
        "v-2": 1,
        "v-3": 4,
        "v-4": None,
    }

    dneg = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "graphs",
            "serialized_state": "D=1;W=1;V=0,1;E=0-1:-2",
            "directed": True,
            "weighted": True,
            "operation": 9,
            "source_vertex": 0,
        },
    ).json()
    assert dneg["validation"]["valid"] is False

    # 5. Predict / Debug / Quiz for graphs
    assert client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "graphs",
            "scenario_id": "pred_graph_dijkstra_relax",
            "selected_option_id": "opt_dijkstra_relax_to_3",
        },
    ).json()["is_correct"]

    assert client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "graphs",
            "challenge_id": "debug_graph_bfs_late_visited",
            "action": "mark_visited_on_enqueue",
        },
    ).json()["resolved"]

    quiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "graphs",
            "answers": {
                "q1": "q1_opt_a",
                "q2": "q2_opt_c",
                "q3": "q3_opt_b",
                "q4": "q4_opt_a",
                "q5": "q5_opt_b",
                "q6": "q6_opt_c",
            },
        },
    ).json()
    assert quiz["score"] == 6


def test_execution_hashing() -> None:
    # 1. Separate chaining insert collision + duplicate + delete
    ch_ins = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "chaining",
            "capacity": 7,
            "operation": 1,  # INSERT
            "current_list": [7, 9],
            "key": 14,
            "value": 140,
        },
    ).json()
    assert ch_ins["validation"]["valid"] is True
    assert ch_ins["final_state"]["impl"] == "chaining"
    assert ch_ins["final_state"]["hash_meta"]["collisions"] == 1
    assert ch_ins["final_state"]["buckets"][0]["chain"] == [
        {"key": 7, "value": 7},
        {"key": 14, "value": 140},
    ]

    ch_dup = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "chaining",
            "capacity": 7,
            "operation": 1,
            "serialized_state": ch_ins["final_state"]["serialized"],
            "key": 14,
            "value": 999,
        },
    ).json()
    assert ch_dup["validation"]["valid"] is False

    # 2. Linear probing wraparound, delete tombstone, search past tombstone, full table
    lp_wrap = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "linear_probing",
            "capacity": 5,
            "operation": 1,
            "serialized_state": "M=1;C=5;S=O:5:5,E,E,E,O:9:9",
            "key": 14,
            "value": 140,
        },
    ).json()
    assert lp_wrap["validation"]["valid"] is True
    assert lp_wrap["final_state"]["hash_meta"]["wrapped"] is True
    assert lp_wrap["final_state"]["hash_meta"]["final_index"] == 1

    lp_del = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "linear_probing",
            "capacity": 5,
            "operation": 3,  # DELETE
            "serialized_state": lp_wrap["final_state"]["serialized"],
            "key": 5,
        },
    ).json()
    assert lp_del["validation"]["valid"] is True
    assert lp_del["final_state"]["tombstones"] == 1

    lp_srch = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "linear_probing",
            "capacity": 5,
            "operation": 2,  # SEARCH
            "serialized_state": lp_del["final_state"]["serialized"],
            "key": 14,
        },
    ).json()
    assert lp_srch["validation"]["valid"] is True
    assert lp_srch["final_state"]["found"] is True

    # 3. Quadratic probing, double hashing, and rehash
    qp = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "quadratic_probing",
            "capacity": 7,
            "operation": 1,
            "serialized_state": "M=2;C=7;S=O:7:7,O:1:1,E,E,E,E,E",
            "key": 14,
            "value": 14,
        },
    ).json()
    assert qp["final_state"]["hash_meta"]["probe_sequence"] == [0, 1, 4]

    dh = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "double_hashing",
            "capacity": 7,
            "operation": 1,
            "serialized_state": "M=3;C=7;S=E,E,E,O:3:3,E,E,E",
            "key": 10,
            "value": 10,
        },
    ).json()
    assert dh["final_state"]["hash_meta"]["probe_sequence"] == [3, 1]

    reh = client.post(
        "/api/v1/execution/run",
        json={
            "topic": "hashing",
            "impl_mode": "linear_probing",
            "capacity": 5,
            "operation": 4,  # REHASH
            "serialized_state": lp_del["final_state"]["serialized"],
        },
    ).json()
    assert reh["final_state"]["capacity"] == 11
    assert reh["final_state"]["tombstones"] == 0

    # 4. Predict / Debug / Quiz for hashing
    assert client.post(
        "/api/v1/execution/predict/check",
        json={
            "topic": "hashing",
            "scenario_id": "pred_hash_double_step",
            "selected_option_id": "opt_hash_double_slot_1",
        },
    ).json()["is_correct"]

    assert client.post(
        "/api/v1/execution/debug/check",
        json={
            "topic": "hashing",
            "challenge_id": "debug_hash_delete_sets_empty",
            "action": "mark_tombstone_instead",
        },
    ).json()["resolved"]

    hquiz = client.post(
        "/api/v1/execution/quiz/submit",
        json={
            "topic": "hashing",
            "answers": {
                "q1": "q1_opt_c",
                "q2": "q2_opt_a",
                "q3": "q3_opt_b",
                "q4": "q4_opt_a",
                "q5": "q5_opt_c",
                "q6": "q6_opt_b",
            },
        },
    ).json()
    assert hquiz["score"] == 6
