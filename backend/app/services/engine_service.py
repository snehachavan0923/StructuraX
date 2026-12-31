from typing import Any

from app.engine_bridge.cffi_bridge.engine import get_ffi
from app.schemas.health import ComponentReport, ComponentStatus
from app.schemas.trace import ExecutionTrace


class EngineService:
    def describe(self) -> ComponentReport:
        try:
            from app.engine_bridge.engine_loader.loader import load_engine

            handle = load_engine()
            version = get_ffi().string(handle.library.structurax_engine_version()).decode("utf-8")
            initialized = handle.library.structurax_engine_is_initialized()
        except Exception as exc:
            return ComponentReport(
                status=ComponentStatus.DEGRADED,
                detail=f"engine unavailable: {type(exc).__name__}",
            )
        if not initialized:
            return ComponentReport(status=ComponentStatus.DEGRADED, detail="engine not initialized")
        return ComponentReport(
            status=ComponentStatus.HEALTHY,
            detail=f"C engine loaded from {handle.path.name}",
            version=version,
        )

    def run_test_operation(self, left: int, right: int) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_test_operation

        return call_test_operation(load_engine(), left, right)

    def run_sll_operation(
        self,
        initial_values: list[int],
        operation_type: int,
        value: int = 0,
        position: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_sll_operation

        return call_sll_operation(
            load_engine(),
            initial_values,
            operation_type,
            value,
            position,
        )

    def run_dll_operation(
        self,
        initial_values: list[int],
        operation_type: int,
        value: int = 0,
        position: int = 0,
        target_value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_dll_operation

        return call_dll_operation(
            load_engine(),
            initial_values,
            operation_type,
            value,
            position,
            target_value,
        )

    def run_cll_operation(
        self,
        initial_values: list[int],
        operation_type: int,
        value: int = 0,
        position: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_cll_operation

        return call_cll_operation(
            load_engine(),
            initial_values,
            operation_type,
            value,
            position,
        )

    def run_poly_operation(
        self,
        coeffs1: list[int],
        exps1: list[int],
        coeffs2: list[int],
        exps2: list[int],
        operation_type: int,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_poly_operation

        return call_poly_operation(
            load_engine(),
            coeffs1,
            exps1,
            coeffs2,
            exps2,
            operation_type,
        )

    def run_stack_operation(
        self,
        initial_values: list[int],
        impl_type: int,
        capacity: int,
        operation_type: int,
        value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_stack_operation

        return call_stack_operation(
            load_engine(),
            initial_values,
            impl_type,
            capacity,
            operation_type,
            value,
        )

    def run_queue_operation(
        self,
        initial_values: list[int],
        initial_priorities: list[int],
        impl_type: int,
        capacity: int,
        front_index: int,
        rear_index: int,
        operation_type: int,
        value: int = 0,
        priority: int = 1,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_queue_operation

        return call_queue_operation(
            load_engine(),
            initial_values,
            initial_priorities,
            impl_type,
            capacity,
            front_index,
            rear_index,
            operation_type,
            value,
            priority,
        )

    def run_tree_operation(
        self,
        initial_values: list[int],
        operation_type: int,
        value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_tree_operation

        return call_tree_operation(
            load_engine(),
            initial_values,
            operation_type,
            value,
        )

    def run_heap_operation(
        self,
        initial_values: list[int],
        impl_type: int,
        capacity: int,
        operation_type: int,
        value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_heap_operation

        return call_heap_operation(
            load_engine(),
            initial_values,
            impl_type,
            capacity,
            operation_type,
            value,
        )

    def run_advanced_tree_operation(
        self,
        initial_values: list[int],
        initial_words: str,
        serialized_state: str,
        impl_type: int,
        order: int,
        operation_type: int,
        value: int = 0,
        word: str = "",
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_advanced_tree_operation

        return call_advanced_tree_operation(
            load_engine(),
            initial_values,
            initial_words,
            serialized_state,
            impl_type,
            order,
            operation_type,
            value,
            word,
        )

    def run_graph_operation(
        self,
        serialized_state: str,
        directed: bool,
        weighted: bool,
        operation_type: int,
        vertex_u: int = 0,
        vertex_v: int = 0,
        weight: int = 1,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_graph_operation

        return call_graph_operation(
            load_engine(),
            serialized_state,
            directed,
            weighted,
            operation_type,
            vertex_u,
            vertex_v,
            weight,
        )

    def run_hash_operation(
        self,
        initial_values: list[int],
        serialized_state: str,
        impl_type: int,
        capacity: int,
        operation_type: int,
        key: int = 0,
        value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_hash_operation

        return call_hash_operation(
            load_engine(),
            initial_values,
            serialized_state,
            impl_type,
            capacity,
            operation_type,
            key,
            value,
        )

    def run_segment_tree_operation(
        self,
        daily_minutes: list[int],
        operation_type: int,
        left_idx: int = 0,
        right_idx: int = 0,
        update_idx: int = 0,
        new_value: int = 0,
    ) -> ExecutionTrace:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_segment_tree_operation

        return call_segment_tree_operation(
            load_engine(),
            daily_minutes,
            operation_type,
            left_idx,
            right_idx,
            update_idx,
            new_value,
        )

    def run_segment_tree_benchmark(
        self,
        sizes: list[int] | None = None,
        queries_per_size: int = 500,
    ) -> dict[str, Any]:
        from app.engine_bridge.engine_loader.loader import load_engine
        from app.engine_bridge.trace_parser.parser import call_segment_tree_benchmark

        return call_segment_tree_benchmark(
            load_engine(),
            sizes=sizes,
            queries_per_size=queries_per_size,
        )
