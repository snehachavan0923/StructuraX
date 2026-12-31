#ifndef STRUCTURAX_SEGMENT_TREE_H
#define STRUCTURAX_SEGMENT_TREE_H

#include "structurax_engine.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    SEG_TREE_OP_BUILD = 0,
    SEG_TREE_OP_RANGE_SUM = 1,
    SEG_TREE_OP_POINT_UPDATE = 2,
    SEG_TREE_OP_TOTAL_SUM = 3
} seg_tree_op_t;

/*
 * Executes a native C11 Segment Tree operation over an array of daily study
 * durations (stored as integer minutes) and returns a malloc'd Schema 1.0.0
 * ExecutionTrace JSON string (caller frees via structurax_free_string).
 */
STRUCTURAX_API char *structurax_segment_tree_execute(
    const int *daily_minutes,
    int count,
    int operation_type,
    int left_idx,
    int right_idx,
    int update_idx,
    int new_value
);

/*
 * Benchmarks native C11 Segment Tree operations (Build, Range Sum Query,
 * Point Update) against Brute-Force range sum and direct array point update
 * across increasing input sizes. Returns a malloc'd JSON string (caller frees
 * via structurax_free_string).
 */
STRUCTURAX_API char *structurax_segment_tree_benchmark(
    const int *sizes,
    int size_count,
    int queries_per_size
);

#ifdef __cplusplus
}
#endif

#endif
