import json
from typing import Any

from app.core.exceptions import EngineBridgeError
from app.engine_bridge.cffi_bridge.engine import get_ffi
from app.engine_bridge.engine_loader.loader import EngineHandle
from app.schemas.trace import ExecutionTrace


def parse_trace(raw_json: str) -> ExecutionTrace:
    try:
        payload = json.loads(raw_json)
    except json.JSONDecodeError as exc:
        raise EngineBridgeError("C engine returned invalid JSON trace") from exc
    try:
        return ExecutionTrace.model_validate(payload)
    except ValueError as exc:
        raise EngineBridgeError(f"C engine trace failed schema validation: {exc}") from exc


def call_test_operation(handle: EngineHandle, left: int, right: int) -> ExecutionTrace:
    ffi = get_ffi()
    raw_pointer = handle.library.structurax_test_operation(left, right)
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to allocate the trace")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_sll_operation(
    handle: EngineHandle,
    initial_values: list[int],
    operation_type: int,
    value: int,
    position: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_sll_execute(
        c_arr,
        len(initial_values),
        operation_type,
        value,
        position,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute singly linked list operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_dll_operation(
    handle: EngineHandle,
    initial_values: list[int],
    operation_type: int,
    value: int,
    position: int,
    target_value: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_dll_execute(
        c_arr,
        len(initial_values),
        operation_type,
        value,
        position,
        target_value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute doubly linked list operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_cll_operation(
    handle: EngineHandle,
    initial_values: list[int],
    operation_type: int,
    value: int,
    position: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_cll_execute(
        c_arr,
        len(initial_values),
        operation_type,
        value,
        position,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute circular linked list operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_poly_operation(
    handle: EngineHandle,
    coeffs1: list[int],
    exps1: list[int],
    coeffs2: list[int],
    exps2: list[int],
    operation_type: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c1 = ffi.new(f"int[{len(coeffs1)}]", coeffs1) if coeffs1 else ffi.NULL
    e1 = ffi.new(f"int[{len(exps1)}]", exps1) if exps1 else ffi.NULL
    c2 = ffi.new(f"int[{len(coeffs2)}]", coeffs2) if coeffs2 else ffi.NULL
    e2 = ffi.new(f"int[{len(exps2)}]", exps2) if exps2 else ffi.NULL

    raw_pointer = handle.library.structurax_poly_execute(
        c1,
        e1,
        len(coeffs1),
        c2,
        e2,
        len(coeffs2),
        operation_type,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute polynomial linked list operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_stack_operation(
    handle: EngineHandle,
    initial_values: list[int],
    impl_type: int,
    capacity: int,
    operation_type: int,
    value: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_stack_execute(
        c_arr,
        len(initial_values),
        impl_type,
        capacity,
        operation_type,
        value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute stack operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_queue_operation(
    handle: EngineHandle,
    initial_values: list[int],
    initial_priorities: list[int],
    impl_type: int,
    capacity: int,
    front_index: int,
    rear_index: int,
    operation_type: int,
    value: int,
    priority: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_vals = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    c_prios = (
        ffi.new(f"int[{len(initial_priorities)}]", initial_priorities)
        if initial_priorities
        else ffi.NULL
    )
    raw_pointer = handle.library.structurax_queue_execute(
        c_vals,
        c_prios,
        len(initial_values),
        impl_type,
        capacity,
        front_index,
        rear_index,
        operation_type,
        value,
        priority,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute queue operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_tree_operation(
    handle: EngineHandle,
    initial_values: list[int],
    operation_type: int,
    value: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_tree_execute(
        c_arr,
        len(initial_values),
        operation_type,
        value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute tree operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_heap_operation(
    handle: EngineHandle,
    initial_values: list[int],
    impl_type: int,
    capacity: int,
    operation_type: int,
    value: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    raw_pointer = handle.library.structurax_heap_execute(
        c_arr,
        len(initial_values),
        impl_type,
        capacity,
        operation_type,
        value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute heap operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_advanced_tree_operation(
    handle: EngineHandle,
    initial_values: list[int],
    initial_words: str,
    serialized_state: str,
    impl_type: int,
    order: int,
    operation_type: int,
    value: int,
    word: str,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    c_words = ffi.new("char[]", initial_words.encode("utf-8")) if initial_words else ffi.NULL
    c_ser = ffi.new("char[]", serialized_state.encode("utf-8")) if serialized_state else ffi.NULL
    c_word = ffi.new("char[]", word.encode("utf-8")) if word else ffi.NULL
    raw_pointer = handle.library.structurax_advanced_tree_execute(
        c_arr,
        len(initial_values),
        c_words,
        c_ser,
        impl_type,
        order,
        operation_type,
        value,
        c_word,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute advanced tree operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_graph_operation(
    handle: EngineHandle,
    serialized_state: str,
    directed: bool,
    weighted: bool,
    operation_type: int,
    vertex_u: int,
    vertex_v: int,
    weight: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_ser = ffi.new("char[]", serialized_state.encode("utf-8")) if serialized_state else ffi.NULL
    raw_pointer = handle.library.structurax_graph_execute(
        c_ser,
        1 if directed else 0,
        1 if weighted else 0,
        operation_type,
        vertex_u,
        vertex_v,
        weight,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute graph operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_hash_operation(
    handle: EngineHandle,
    initial_values: list[int],
    serialized_state: str,
    impl_type: int,
    capacity: int,
    operation_type: int,
    key: int,
    value: int,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(initial_values)}]", initial_values) if initial_values else ffi.NULL
    c_ser = ffi.new("char[]", serialized_state.encode("utf-8")) if serialized_state else ffi.NULL
    raw_pointer = handle.library.structurax_hash_execute(
        c_arr,
        len(initial_values),
        c_ser,
        impl_type,
        capacity,
        operation_type,
        key,
        value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute hash table operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_segment_tree_operation(
    handle: EngineHandle,
    daily_minutes: list[int],
    operation_type: int,
    left_idx: int = 0,
    right_idx: int = 0,
    update_idx: int = 0,
    new_value: int = 0,
) -> ExecutionTrace:
    ffi = get_ffi()
    c_arr = ffi.new(f"int[{len(daily_minutes)}]", daily_minutes) if daily_minutes else ffi.NULL
    raw_pointer = handle.library.structurax_segment_tree_execute(
        c_arr,
        len(daily_minutes),
        operation_type,
        left_idx,
        right_idx,
        update_idx,
        new_value,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute segment tree operation")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    return parse_trace(raw_json)


def call_segment_tree_benchmark(
    handle: EngineHandle,
    sizes: list[int] | None = None,
    queries_per_size: int = 500,
) -> dict[str, Any]:
    ffi = get_ffi()
    use_sizes = sizes or [8, 64, 512, 4096]
    c_sizes = ffi.new(f"int[{len(use_sizes)}]", use_sizes)
    raw_pointer = handle.library.structurax_segment_tree_benchmark(
        c_sizes,
        len(use_sizes),
        queries_per_size,
    )
    if raw_pointer == ffi.NULL:
        raise EngineBridgeError("C engine failed to execute segment tree benchmark")
    try:
        raw_json = ffi.string(raw_pointer).decode("utf-8")
    finally:
        handle.library.structurax_free_string(raw_pointer)
    try:
        payload = json.loads(raw_json)
    except json.JSONDecodeError as exc:
        raise EngineBridgeError("C engine returned invalid benchmark JSON") from exc
    if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
        raise EngineBridgeError("C engine benchmark payload missing results list")
    return payload
