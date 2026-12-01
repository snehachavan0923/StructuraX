#include "structurax_engine.h"
#include "polynomial_linked_list.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_poly_operations(void) {
    // Poly 1: 4x^3 + 3x^2 + 5 (exp: 3, 2, 0)
    int c1[] = {4, 3, 5};
    int e1[] = {3, 2, 0};

    // Poly 2: 2x^2 + 4x + 1 (exp: 2, 1, 0)
    int c2[] = {2, 4, 1};
    int e2[] = {2, 1, 0};

    // 1. Display
    char *trace = structurax_poly_execute(c1, e1, 3, NULL, NULL, 0, POLY_OP_DISPLAY);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"DISPLAY\"") != NULL);
    assert(strstr(trace, "4x^3 + 3x^2 + 5") != NULL);
    structurax_free_string(trace);

    // 2. Add
    trace = structurax_poly_execute(c1, e1, 3, c2, e2, 3, POLY_OP_ADD);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"ADD\"") != NULL);
    // 4x^3 + (3+2)x^2 + 4x + (5+1) = 4x^3 + 5x^2 + 4x + 6
    assert(strstr(trace, "4x^3 + 5x^2 + 4x + 6") != NULL);
    structurax_free_string(trace);

    // 3. Subtract
    trace = structurax_poly_execute(c1, e1, 3, c2, e2, 3, POLY_OP_SUBTRACT);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"SUBTRACT\"") != NULL);
    // 4x^3 + (3-2)x^2 - 4x + (5-1)
    assert(strstr(trace, "4x^3 + 1x^2") != NULL);
    structurax_free_string(trace);

    // 4. Multiply: (2x + 1) * (3x + 2) = 6x^2 + 7x + 2
    int mc1[] = {2, 1};
    int me1[] = {1, 0};
    int mc2[] = {3, 2};
    int me2[] = {1, 0};
    trace = structurax_poly_execute(mc1, me1, 2, mc2, me2, 2, POLY_OP_MULTIPLY);
    assert(trace != NULL);
    assert(strstr(trace, "\"operation\":\"MULTIPLY\"") != NULL);
    assert(strstr(trace, "6x^2 + 7x + 2") != NULL);
    structurax_free_string(trace);

    printf("All polynomial linked list C engine tests passed!\n");
}

static void test_poly_edge_cases(void) {
    // 1. Zero-coefficient skipping & empty polynomial
    int zc1[] = {0, 5, 0};
    int ze1[] = {3, 2, 0};
    char *trace = structurax_poly_execute(zc1, ze1, 3, NULL, NULL, 0, POLY_OP_DISPLAY);
    assert(trace != NULL);
    assert(strstr(trace, "\"size\":1") != NULL);
    assert(strstr(trace, "5x^2") != NULL);
    structurax_free_string(trace);

    // Empty polynomials add -> 0
    trace = structurax_poly_execute(NULL, NULL, 0, NULL, NULL, 0, POLY_OP_ADD);
    assert(trace != NULL);
    assert(strstr(trace, "\"expression\":\"0\"") != NULL);
    structurax_free_string(trace);

    // 2. Cancellation when summing opposite coefficients: (3x^2 + 2) + (-3x^2 + 1) = 3
    int cc1[] = {3, 2};
    int ce1[] = {2, 0};
    int cc2[] = {-3, 1};
    int ce2[] = {2, 0};
    trace = structurax_poly_execute(cc1, ce1, 2, cc2, ce2, 2, POLY_OP_ADD);
    assert(trace != NULL);
    assert(strstr(trace, "\"expression\":\"3\"") != NULL);
    assert(strstr(trace, "\"sum_coeff\":0") != NULL);
    structurax_free_string(trace);

    // 3. Negative exponent safety check in multiply
    int nec1[] = {2};
    int nee1[] = {-1};
    int nec2[] = {3};
    int nee2[] = {0};
    trace = structurax_poly_execute(nec1, nee1, 1, nec2, nee2, 1, POLY_OP_MULTIPLY);
    assert(trace != NULL);
    assert(strstr(trace, "\"valid\":false") != NULL);
    assert(strstr(trace, "OPERATION_ERROR") != NULL);
    structurax_free_string(trace);

    printf("All polynomial edge-case C engine tests passed!\n");
}

int main(void) {
    test_poly_operations();
    test_poly_edge_cases();
    return 0;
}
