cmake_minimum_required(VERSION 3.16)
project(structurax_engine VERSION 0.1.0 LANGUAGES C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_library(structurax_engine SHARED
    src/common/engine.c
    src/common/trace.c
    src/linked_list/singly_linked_list.c
    src/linked_list/doubly_linked_list.c
    src/linked_list/circular_linked_list.c
    src/linked_list/polynomial_linked_list.c
    src/stack/stack.c
    src/queue/queue.c
    src/trees/tree.c
    src/heap/heap.c
    src/trees/advanced_trees.c
    src/trees/segment_tree.c
    src/graph/graph.c
    src/hashing/hash_table.c
)

target_include_directories(structurax_engine PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/include
)

set_target_properties(structurax_engine PROPERTIES
    C_VISIBILITY_PRESET hidden
    VISIBILITY_INLINES_HIDDEN ON
)

if(MSVC)
    target_compile_options(structurax_engine PRIVATE /W4)
else()
    target_compile_options(structurax_engine PRIVATE -Wall -Wextra -pedantic)
endif()

enable_testing()

add_executable(engine_tests tests/test_engine.c)
target_link_libraries(engine_tests PRIVATE structurax_engine)
add_test(NAME engine_unit_tests COMMAND engine_tests)

add_executable(sll_tests tests/test_singly_linked_list.c)
target_link_libraries(sll_tests PRIVATE structurax_engine)
add_test(NAME sll_unit_tests COMMAND sll_tests)

add_executable(dll_tests tests/test_doubly_linked_list.c)
target_link_libraries(dll_tests PRIVATE structurax_engine)
add_test(NAME dll_unit_tests COMMAND dll_tests)

add_executable(cll_tests tests/test_circular_linked_list.c)
target_link_libraries(cll_tests PRIVATE structurax_engine)
add_test(NAME cll_unit_tests COMMAND cll_tests)

add_executable(poly_tests tests/test_polynomial_linked_list.c)
target_link_libraries(poly_tests PRIVATE structurax_engine)
add_test(NAME poly_unit_tests COMMAND poly_tests)

add_executable(stack_tests tests/test_stack.c)
target_link_libraries(stack_tests PRIVATE structurax_engine)
add_test(NAME stack_unit_tests COMMAND stack_tests)

add_executable(queue_tests tests/test_queue.c)
target_link_libraries(queue_tests PRIVATE structurax_engine)
add_test(NAME queue_unit_tests COMMAND queue_tests)

add_executable(tree_tests tests/test_tree.c)
target_link_libraries(tree_tests PRIVATE structurax_engine)
add_test(NAME tree_unit_tests COMMAND tree_tests)

add_executable(heap_tests tests/test_heap.c)
target_link_libraries(heap_tests PRIVATE structurax_engine)
add_test(NAME heap_unit_tests COMMAND heap_tests)

add_executable(advanced_trees_tests tests/test_advanced_trees.c)
target_link_libraries(advanced_trees_tests PRIVATE structurax_engine)
add_test(NAME advanced_trees_unit_tests COMMAND advanced_trees_tests)

add_executable(graph_tests tests/test_graph.c)
target_link_libraries(graph_tests PRIVATE structurax_engine)
add_test(NAME graph_unit_tests COMMAND graph_tests)

add_executable(hash_tests tests/test_hash_table.c)
target_link_libraries(hash_tests PRIVATE structurax_engine)
add_test(NAME hash_unit_tests COMMAND hash_tests)

add_executable(segment_tree_tests tests/test_segment_tree.c)
target_link_libraries(segment_tree_tests PRIVATE structurax_engine)
add_test(NAME segment_tree_unit_tests COMMAND segment_tree_tests)
