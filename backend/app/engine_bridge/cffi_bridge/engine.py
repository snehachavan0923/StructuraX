from cffi import FFI

ffi = FFI()

ffi.cdef(
    """
    const char *structurax_engine_version(void);
    int structurax_engine_init(void);
    int structurax_engine_is_initialized(void);
    char *structurax_test_operation(int left, int right);
    void structurax_free_string(char *value);
    char *structurax_sll_execute(
        const int *initial_values,
        int initial_count,
        int operation_type,
        int value,
        int position
    );
    char *structurax_dll_execute(
        const int *initial_values,
        int initial_count,
        int operation_type,
        int value,
        int position,
        int target_value
    );
    char *structurax_cll_execute(
        const int *initial_values,
        int initial_count,
        int operation_type,
        int value,
        int position
    );
    char *structurax_poly_execute(
        const int *coeffs1,
        const int *exps1,
        int count1,
        const int *coeffs2,
        const int *exps2,
        int count2,
        int operation_type
    );
    char *structurax_stack_execute(
        const int *initial_values,
        int initial_count,
        int impl_type,
        int capacity,
        int operation_type,
        int value
    );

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
    );

    char *structurax_tree_execute(
        const int *initial_values,
        int initial_count,
        int operation_type,
        int value
    );

    char *structurax_heap_execute(
        const int *initial_values,
        int initial_count,
        int impl_type,
        int capacity,
        int operation_type,
        int value
    );

    char *structurax_advanced_tree_execute(
        const int *initial_values,
        int initial_count,
        const char *initial_words,
        const char *serialized_state,
        int impl_type,
        int order,
        int operation_type,
        int value,
        const char *word
    );

    char *structurax_graph_execute(
        const char *serialized_state,
        int directed,
        int weighted,
        int operation_type,
        int vertex_u,
        int vertex_v,
        int weight
    );

    char *structurax_hash_execute(
        const int *initial_values,
        int initial_count,
        const char *serialized_state,
        int impl_type,
        int capacity,
        int operation_type,
        int key,
        int value
    );

    char *structurax_segment_tree_execute(
        const int *daily_minutes,
        int count,
        int operation_type,
        int left_idx,
        int right_idx,
        int update_idx,
        int new_value
    );

    char *structurax_segment_tree_benchmark(
        const int *sizes,
        int size_count,
        int queries_per_size
    );
    """
)


def get_ffi() -> FFI:
    return ffi
