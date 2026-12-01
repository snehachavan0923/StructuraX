import { PolyOperationType, type PolyTermInput } from "../../../lib/api";

export interface PolyConceptLesson {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  analogy: string;
  visualDiagram: {
    ascii: string;
    caption: string;
  };
  codeSnippet: {
    title: string;
    code: string;
    explanation: string[];
  };
  keyTakeaways: string[];
  technicalDetails?: {
    title: string;
    content: string;
  };
}

export const POLY_CONCEPT_LESSONS: PolyConceptLesson[] = [
  {
    id: "poly-what-is",
    title: "1. What Is a Polynomial & How Nodes Represent It",
    subtitle: "Each algebraic term becomes one linked-list node storing coeff, exp, and next",
    summary:
      "A polynomial like P(x) = 5x³ + 4x² + 2 is a sum of terms. Instead of allocating a fixed array for every possible power, a linked list stores only the non-zero terms. Each node holds three fields: the coefficient (coeff), the exponent (exp), and a pointer (next) to the next smaller power.",
    analogy:
      "Think of a train where each cargo car carries two numbers on its side: how many crates (coefficient) and which shelf level (exponent). Empty shelf levels don't need a train car at all!",
    visualDiagram: {
      ascii:
        "P(x) = 5x^3 + 4x^2 + 2\n\n" +
        "head ---> [ 5 | 3 | next ] ---> [ 4 | 2 | next ] ---> [ 2 | 0 | NULL ]",
      caption:
        "Notice how x^1 (exponent 1) is missing cleanly — no wasted node is allocated for 0x^1.",
    },
    codeSnippet: {
      title: "Native C11 Polynomial Node Definition",
      code:
        "typedef struct poly_node {\n" +
        "    int id;\n" +
        "    int coeff;              // Term multiplier (e.g., 5 in 5x^3)\n" +
        "    int exp;                // Power of x (e.g., 3 in 5x^3, 0 for constant)\n" +
        "    struct poly_node *next; // Pointer to next term (ending at NULL)\n" +
        "} poly_node_t;",
      explanation: [
        "coeff stores the signed integer multiplier of the term (can be positive or negative; 0 terms are omitted).",
        "exp stores the variable power (exp = 1 represents x, exp = 0 represents a constant term like +2).",
        "next links toward the next lower-exponent node and terminates with NULL.",
      ],
    },
    keyTakeaways: [
      "Every non-zero term maps to exactly one node: [coeff | exp | next].",
      "Constant terms like +2 have exponent 0 (2x⁰ = 2).",
      "Linear terms like +2x have exponent 1 (2x¹ = 2x).",
    ],
    technicalDetails: {
      title: "Why Linked Lists Beat Arrays for Sparse Polynomials",
      content:
        "Representing 3x^1000 + 2 in an array requires 1,001 integer slots (999 of them storing 0). A linked list uses just 2 nodes regardless of how high the degree climbs.",
    },
  },
  {
    id: "poly-descending-order",
    title: "2. Why Terms Are Ordered by Exponent",
    subtitle: "Descending order unlocks a single O(m + n) pass for addition and subtraction",
    summary:
      "Standard polynomial linked lists keep nodes sorted from highest exponent down to lowest exponent without duplicate exponents. Because both P(x) and Q(x) are ordered from largest power to smallest power, two pointers (p1 and p2) can walk both lists side-by-side just like merging two sorted lists.",
    analogy:
      "Comparing two sorted stacks of graded exam papers from highest score to lowest score: you always look only at the top paper of each stack instead of hunting through the whole pile.",
    visualDiagram: {
      ascii:
        "P(x): p1 -> [ 5 | 3 ] -> [ 4 | 2 ] -> [ 2 | 0 ] -> NULL\n" +
        "Q(x): p2 -> [ 3 | 3 ] -> [ 2 | 1 ] -> [ 1 | 0 ] -> NULL\n" +
        "Compare top exponents: 3 == 3 -> combine into 8x^3, advance both!",
      caption:
        "Sorted descending order ensures equal powers always meet at the front of p1 and p2.",
    },
    codeSnippet: {
      title: "Comparing Exponents in Two-Pointer Merge",
      code:
        "if (p1 != NULL && p2 != NULL && p1->exp == p2->exp) {\n" +
        "    // Matching powers: add or subtract coefficients!\n" +
        "} else if (p2 == NULL || (p1 != NULL && p1->exp > p2->exp)) {\n" +
        "    // p1 exponent is strictly larger -> copy p1 term and advance p1\n" +
        "} else {\n" +
        "    // p2 exponent is strictly larger -> copy p2 term and advance p2\n" +
        "}",
      explanation: [
        "If exponents match, both terms belong to the exact same power of x and combine immediately.",
        "If one exponent is strictly larger, no later node in the other list can match it (because exponents strictly decrease).",
      ],
    },
    keyTakeaways: [
      "Descending order guarantees O(m + n) time complexity for addition and subtraction.",
      "Unsorted inputs break the two-pointer comparison and miss like terms.",
      "Duplicate exponents within a single polynomial must be combined first so each power appears at most once.",
    ],
  },
  {
    id: "poly-like-terms-zero",
    title: "3. Combining Like Terms, Zero Coefficients & Missing Powers",
    subtitle: "Handling 0x^k terms, cancellations like 4x² + (-4x²), and skipped exponents",
    summary:
      "In the native C engine, zero-coefficient terms are never inserted into a polynomial linked list (if (coeff == 0) continue). Likewise, during addition or subtraction, if two matching terms cancel out (for example 4x² + (-4x²) = 0), no result node is allocated for that exponent.",
    analogy:
      "If you earn \$400 and immediately pay a \$400 bill, your net change for that item is \$0 — there is nothing left to write into your receipt!",
    visualDiagram: {
      ascii:
        "Input filter:  0x^4 + 4x^2 + 3   --->   [ 4 | 2 ] -> [ 3 | 0 ]  (0x^4 skipped)\n" +
        "Cancellation: (4x^2 + 3) + (-4x^2 + 5)  --->  4 + (-4) = 0  --->  [ 8 | 0 ]",
      caption:
        "Both input zero terms and cancellation sums equal to zero are excluded from allocated nodes.",
    },
    codeSnippet: {
      title: "Zero-Coefficient Guard in polynomial_linked_list.c",
      code:
        "// Input sanitization:\n" +
        "if (coeffs1[i] == 0) continue;\n\n" +
        "// During addition / subtraction:\n" +
        "int sum_c = p1->coeff + p2->coeff;\n" +
        "if (sum_c != 0) {\n" +
        "    poly_node_t *n = poly_create_node(id++, sum_c, p1->exp);\n" +
        "    append_to_result(n);\n" +
        "}",
      explanation: [
        "Line 2 keeps zero terms out of initial memory allocation.",
        "Line 6 prevents phantom 0x^k nodes when opposite coefficients cancel to zero.",
      ],
    },
    keyTakeaways: [
      "Missing powers simply mean no node exists for that exponent — a huge memory saving.",
      "Zero coefficients are stripped on creation and omitted upon cancellation.",
      "If every term cancels out, the resulting polynomial is empty (head = NULL, displayed as 0).",
    ],
  },
  {
    id: "poly-addition-subtraction",
    title: "4. Adding & Subtracting Two Polynomials",
    subtitle: "Step-by-step walk on P(x) = 5x³ + 4x² + 2 and Q(x) = 3x³ + 2x + 1",
    summary:
      "During P(x) + Q(x), two cursors p1 and p2 walk down their sorted chains. Whenever p1->exp > p2->exp, P(x)'s term goes straight into the result. When p1->exp == p2->exp, coefficients are added. Subtraction uses the exact same merge logic, except p1->coeff - p2->coeff on matches and negating -p2->coeff when taking an unmatched term from Q(x).",
    analogy:
      "Zipping together two sorted timelines: if an event happens at the same timestamp, merge them; otherwise record whichever timestamp comes first.",
    visualDiagram: {
      ascii:
        "P(x) = 5x^3 + 4x^2 + 2\n" +
        "Q(x) = 3x^3 + 2x + 1\n" +
        "-----------------------------------------\n" +
        "exp 3 == 3 -> (5 + 3)x^3  = 8x^3\n" +
        "exp 2 >  1 -> take P(x)   = + 4x^2\n" +
        "exp 0 <  1 -> take Q(x)   = + 2x\n" +
        "exp 0 == 0 -> (2 + 1)x^0  = + 3",
      caption:
        "Every exponent is visited once, producing 8x³ + 4x² + 2x + 3 cleanly in descending order.",
    },
    codeSnippet: {
      title: "Polynomial Addition Merge Loop (C11)",
      code:
        "while (p1 != NULL || p2 != NULL) {\n" +
        "    if (p1 != NULL && p2 != NULL && p1->exp == p2->exp) {\n" +
        "        int sum_c = p1->coeff + p2->coeff;\n" +
        "        if (sum_c != 0) append(result, sum_c, p1->exp);\n" +
        "        p1 = p1->next; p2 = p2->next;\n" +
        "    } else if (p2 == NULL || (p1 != NULL && p1->exp > p2->exp)) {\n" +
        "        append(result, p1->coeff, p1->exp);\n" +
        "        p1 = p1->next;\n" +
        "    } else {\n" +
        "        append(result, p2->coeff, p2->exp);\n" +
        "        p2 = p2->next;\n" +
        "    }\n" +
        "}",
      explanation: [
        "Notice we NEVER add exponents during addition or subtraction — exponents only determine alignment.",
        "In subtraction, unmatched Q(x) terms must be negated (-p2->coeff) because P(x) - (Q_term) = P(x) + (-Q_term).",
      ],
    },
    keyTakeaways: [
      "Coefficients add/subtract; exponents stay unchanged.",
      "Unmatched Q(x) terms become negative during P(x) - Q(x).",
      "Time complexity: O(m + n), Space complexity: O(m + n) for the new result list.",
    ],
  },
  {
    id: "poly-multiplication",
    title: "5. Multiplying Two Polynomials",
    subtitle: "Multiply coefficients, add exponents, and accumulate like terms",
    summary:
      "Multiplication distributes each term of P(x) across every term of Q(x). For a pair (c1·x^e1) and (c2·x^e2), the product coefficient is c1 × c2 and the product exponent is e1 + e2. Because multiple pairs can land on the same exponent (such as 2x·2 + 1·3x = 4x + 3x = 7x), intermediate products with matching exponents must be combined.",
    analogy:
      "Multiplying two multi-digit numbers: every digit on top multiplies every digit on the bottom, and then products in the same place-value column get added together.",
    visualDiagram: {
      ascii:
        "(2x + 1) * (3x + 2):\n" +
        "2x * 3x = 6x^2\n" +
        "2x * 2  = 4x   \\\n" +
        "1  * 3x = 3x   / combine like exponent x^1 -> 7x\n" +
        "1  * 2  = 2\n" +
        "Result: 6x^2 + 7x + 2",
      caption:
        "Our native C11 engine accumulates partial products in an exponent table up to degree 100 and builds sorted nodes from degree 100 down to 0.",
    },
    codeSnippet: {
      title: "Native C11 Multiplication Strategy",
      code:
        "int accum[101] = {0};\n" +
        "for (p1 = poly1.head; p1 != NULL; p1 = p1->next) {\n" +
        "    for (p2 = poly2.head; p2 != NULL; p2 = p2->next) {\n" +
        "        int new_e = p1->exp + p2->exp;\n" +
        "        accum[new_e] += p1->coeff * p2->coeff;\n" +
        "    }\n" +
        "}\n" +
        "for (int e = 100; e >= 0; e--) {\n" +
        "    if (accum[e] != 0) append(result, accum[e], e);\n" +
        "}",
      explanation: [
        "Product rule: multiply coefficients and ADD exponents (x^e1 * x^e2 = x^(e1+e2)).",
        "Native C limitation disclosed: accum[101] supports product exponents in [0, 100]; negative or >100 exponents return a validation error.",
      ],
    },
    keyTakeaways: [
      "Multiply coefficients and add exponents for each term pair.",
      "Like-exponent products combine automatically before building the final sorted list.",
      "Native C engine multiplication enforces product degree bounds [0, 100].",
    ],
  },
];

export interface PolyAnimationPreset {
  id: string;
  title: string;
  operation: number;
  summary: string;
  poly1Terms: PolyTermInput[];
  poly2Terms: PolyTermInput[];
}

export const POLY_ANIMATION_PRESETS: PolyAnimationPreset[] = [
  {
    id: "poly-add-classic",
    title: "01 Add: P(x) + Q(x)",
    operation: PolyOperationType.ADD,
    summary:
      "Add P(x) = 5x³ + 4x² + 2 and Q(x) = 3x³ + 2x + 1 using the native C11 two-pointer merge.",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: 3, exponent: 3 },
      { coefficient: 2, exponent: 1 },
      { coefficient: 1, exponent: 0 },
    ],
  },
  {
    id: "poly-add-cancel",
    title: "02 Add with Cancellation",
    operation: PolyOperationType.ADD,
    summary:
      "Watch opposite terms 4x² and -4x² sum to 0 and get skipped cleanly by the C engine.",
    poly1Terms: [
      { coefficient: 4, exponent: 2 },
      { coefficient: 3, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: -4, exponent: 2 },
      { coefficient: 5, exponent: 1 },
      { coefficient: 1, exponent: 0 },
    ],
  },
  {
    id: "poly-sub-classic",
    title: "03 Subtract: P(x) - Q(x)",
    operation: PolyOperationType.SUBTRACT,
    summary:
      "Subtract Q(x) = 3x³ + 2x + 1 from P(x) = 5x³ + 4x² + 2, negating unmatched Q terms.",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: 3, exponent: 3 },
      { coefficient: 2, exponent: 1 },
      { coefficient: 1, exponent: 0 },
    ],
  },
  {
    id: "poly-mul-binomial",
    title: "04 Multiply: (2x + 1)(3x + 2)",
    operation: PolyOperationType.MULTIPLY,
    summary:
      "Distribute (2x + 1) across (3x + 2), accumulate like exponents (4x + 3x = 7x), and emit 6x² + 7x + 2.",
    poly1Terms: [
      { coefficient: 2, exponent: 1 },
      { coefficient: 1, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: 3, exponent: 1 },
      { coefficient: 2, exponent: 0 },
    ],
  },
  {
    id: "poly-mul-sparse",
    title: "05 Multiply Sparse Terms",
    operation: PolyOperationType.MULTIPLY,
    summary:
      "Multiply sparse polynomials (3x² + 2) × (2x + 4) to produce 6x³ + 12x² + 4x + 8.",
    poly1Terms: [
      { coefficient: 3, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: 2, exponent: 1 },
      { coefficient: 4, exponent: 0 },
    ],
  },
  {
    id: "poly-display-sparse",
    title: "06 Display & Skip 0 Terms",
    operation: PolyOperationType.DISPLAY,
    summary:
      "Traverse P(x) = 5x³ + 0x² + 4x + 2; the C engine strips 0x² and links the 3 non-zero nodes.",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 0, exponent: 2 },
      { coefficient: 4, exponent: 1 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [],
  },
];

export interface PolyPredictChallenge {
  id: string;
  title: string;
  operationName: string;
  scenario: string;
  question: string;
  poly1Terms: PolyTermInput[];
  poly2Terms: PolyTermInput[];
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const POLY_PREDICTION_CHALLENGES: PolyPredictChallenge[] = [
  {
    id: "pred_poly_larger_exp",
    title: "1. Selecting the Larger Exponent",
    operationName: "ADD",
    scenario:
      "P(x) = 5x³ + 2 and Q(x) = 3x² + 1. Cursor p1 points to 5x³ and p2 points to 3x².",
    question: "Which term enters the result list next, and how do the pointers move?",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: 3, exponent: 2 },
      { coefficient: 1, exponent: 0 },
    ],
    options: [
      {
        id: "opt_take_p1",
        text: "Copy 5x³ to result because 3 > 2, then advance only p1 (p2 stays at 3x²).",
      },
      {
        id: "opt_combine_unequal",
        text: "Add 5 + 3 = 8 and average the exponents into 8x².",
      },
      {
        id: "opt_take_p2",
        text: "Copy 3x² first because Q has the smaller exponent.",
      },
      {
        id: "opt_advance_both",
        text: "Copy 5x³ and advance both p1 and p2 simultaneously.",
      },
    ],
    correctOptionId: "opt_take_p1",
    explanation:
      "Because terms stay sorted descending, the strictly larger exponent (3 > 2) must be emitted first, and p2 waits so 3x² can still be compared on the next step.",
  },
  {
    id: "pred_poly_match_exp",
    title: "2. Combining Matching Exponents",
    operationName: "ADD",
    scenario:
      "P(x) = 5x³ + 4x² and Q(x) = 3x³ + 2x. Both p1 and p2 currently point to exponent 3.",
    question: "What node is created in the result list when p1->exp == p2->exp?",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
    ],
    poly2Terms: [
      { coefficient: 3, exponent: 3 },
      { coefficient: 2, exponent: 1 },
    ],
    options: [
      {
        id: "opt_combine_coeffs",
        text: "Create one node [8 | 3] (8x³) and advance both p1 and p2.",
      },
      {
        id: "opt_add_exps",
        text: "Create [8 | 6] (8x⁶) by adding both coefficients and exponents.",
      },
      {
        id: "opt_two_nodes",
        text: "Insert [5 | 3] followed by [3 | 3] as two separate nodes.",
      },
      {
        id: "opt_skip_both",
        text: "Skip exponent 3 because both polynomials already contain it.",
      },
    ],
    correctOptionId: "opt_combine_coeffs",
    explanation:
      "Like terms share the same power of x: add the coefficients (5 + 3 = 8), preserve the exponent (3), and advance both cursors.",
  },
  {
    id: "pred_poly_zero_cancel",
    title: "3. Opposite Coefficients Cancel",
    operationName: "ADD",
    scenario:
      "P(x) = 4x² + 3 and Q(x) = -4x² + 5. At step 1, p1 points to 4x² and p2 points to -4x².",
    question: "What happens when 4 + (-4) evaluates to 0?",
    poly1Terms: [
      { coefficient: 4, exponent: 2 },
      { coefficient: 3, exponent: 0 },
    ],
    poly2Terms: [
      { coefficient: -4, exponent: 2 },
      { coefficient: 5, exponent: 0 },
    ],
    options: [
      {
        id: "opt_insert_zero",
        text: "Insert a node [0 | 2] so exponent 2 stays visible.",
      },
      {
        id: "opt_cancel_zero",
        text: "Skip allocating a result node for x² and advance both p1 and p2.",
      },
      {
        id: "opt_stop_loop",
        text: "Terminate the addition loop immediately.",
      },
      {
        id: "opt_keep_p1",
        text: "Keep 4x² and discard -4x².",
      },
    ],
    correctOptionId: "opt_cancel_zero",
    explanation:
      "Because 0x² = 0, the C engine's `if (sum_c != 0)` check avoids allocating a zero node, keeping the list sparse and resulting in 8.",
  },
  {
    id: "pred_poly_remaining_tail",
    title: "4. Remaining Tail Terms",
    operationName: "ADD",
    scenario:
      "P(x) = 5x³ has already finished (p1 == NULL), while Q(x) still has [2x -> 1 -> NULL].",
    question: "What does the while (p1 != NULL || p2 != NULL) loop do next?",
    poly1Terms: [{ coefficient: 5, exponent: 3 }],
    poly2Terms: [
      { coefficient: 2, exponent: 1 },
      { coefficient: 1, exponent: 0 },
    ],
    options: [
      {
        id: "opt_stop_early",
        text: "Stops because p1 is NULL, dropping Q(x)'s remaining terms.",
      },
      {
        id: "opt_append_q",
        text: "Copies each remaining node from Q(x) (2x, then 1) directly into the result list.",
      },
      {
        id: "opt_zero_pad",
        text: "Allocates dummy 0-coefficient nodes in P(x) before continuing.",
      },
      {
        id: "opt_reverse_q",
        text: "Reverses Q(x) to ascending order before appending.",
      },
    ],
    correctOptionId: "opt_append_q",
    explanation:
      "When p1 becomes NULL, the remaining tail of Q(x) is already sorted descending, so each term appends cleanly to finish 5x³ + 2x + 1.",
  },
  {
    id: "pred_poly_multiply_exp",
    title: "5. Multiplying Term Nodes",
    operationName: "MULTIPLY",
    scenario:
      "During multiplication, p1 points to 2x² and p2 points to 3x³.",
    question: "What intermediate product term is added to the degree accumulator?",
    poly1Terms: [{ coefficient: 2, exponent: 2 }],
    poly2Terms: [{ coefficient: 3, exponent: 3 }],
    options: [
      {
        id: "opt_mul_keep_exp",
        text: "6x³ (keep the larger exponent)",
      },
      {
        id: "opt_mul_add_exp",
        text: "6x⁵ (multiply coefficients 2 * 3, add exponents 2 + 3)",
      },
      {
        id: "opt_add_mul_exp",
        text: "5x⁶ (add coefficients, multiply exponents)",
      },
      {
        id: "opt_mul_diff_exp",
        text: "6x¹ (subtract exponents)",
      },
    ],
    correctOptionId: "opt_mul_add_exp",
    explanation:
      "By exponent rules, (2x²)(3x³) = (2 × 3)x^(2 + 3) = 6x⁵.",
  },
];

export interface PolyDebugChallenge {
  id: string;
  title: string;
  symptom: string;
  brokenCode: string;
  fixedCode: string;
  actionKey: string;
  actionLabel: string;
  explanation: string;
  poly1Terms: PolyTermInput[];
  poly2Terms: PolyTermInput[];
  brokenResultTerms: PolyTermInput[];
  fixedResultTerms: PolyTermInput[];
}

export const POLY_DEBUG_CHALLENGES: PolyDebugChallenge[] = [
  {
    id: "debug_poly_wrong_exp_add",
    title: "Exponents Added During Addition",
    symptom:
      "Adding 5x³ + 3x³ produces 8x⁶ instead of 8x³ because the exponents were summed instead of preserved.",
    brokenCode:
      "if (p1->exp == p2->exp) {\n" +
      "    append(result, p1->coeff + p2->coeff, p1->exp + p2->exp); // BUG!\n" +
      "}",
    fixedCode:
      "if (p1->exp == p2->exp) {\n" +
      "    append(result, p1->coeff + p2->coeff, p1->exp); // FIXED!\n" +
      "}",
    actionKey: "keep_common_exponent",
    actionLabel: "Preserve common p1->exp instead of adding exponents",
    explanation:
      "Exponents only add during multiplication! When adding like terms (5x³ + 3x³), the exponent remains 3 while coefficients add to 8.",
    poly1Terms: [{ coefficient: 5, exponent: 3 }],
    poly2Terms: [{ coefficient: 3, exponent: 3 }],
    brokenResultTerms: [{ coefficient: 8, exponent: 6 }],
    fixedResultTerms: [{ coefficient: 8, exponent: 3 }],
  },
  {
    id: "debug_poly_duplicate_exp",
    title: "Duplicate Exponent Nodes Left Unmerged",
    symptom:
      "The result linked list contains two separate nodes with x² ([4 | 2] -> [2 | 2]) instead of one combined [6 | 2] node.",
    brokenCode:
      "while (p1 != NULL || p2 != NULL) {\n" +
      "    // BUG: Forgot the p1->exp == p2->exp branch!\n" +
      "    append(result, p1->coeff, p1->exp); p1 = p1->next;\n" +
      "    append(result, p2->coeff, p2->exp); p2 = p2->next;\n" +
      "}",
    fixedCode:
      "if (p1 && p2 && p1->exp == p2->exp) {\n" +
      "    append(result, p1->coeff + p2->coeff, p1->exp); // Combined!\n" +
      "    p1 = p1->next; p2 = p2->next;\n" +
      "}",
    actionKey: "combine_like_terms",
    actionLabel: "Combine matching exponent coefficients into a single node",
    explanation:
      "Canonical polynomial linked lists require strictly unique exponents. Equal powers must merge into a single node with summed coefficients.",
    poly1Terms: [{ coefficient: 4, exponent: 2 }],
    poly2Terms: [{ coefficient: 2, exponent: 2 }],
    brokenResultTerms: [
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 2 },
    ],
    fixedResultTerms: [{ coefficient: 6, exponent: 2 }],
  },
  {
    id: "debug_poly_unsorted_order",
    title: "Unsorted Exponent Ordering Breaks Merge",
    symptom:
      "P(x) is ordered [2 | 0] -> [5 | 3] -> [4 | 2] (ascending constant first). Two-pointer merge fails to align 5x³ with Q(x) = 3x³.",
    brokenCode:
      "// BUG: Inserted constant 2 (exp 0) before 5x^3!\n" +
      "int e1[] = {0, 3, 2}; // Unsorted!",
    fixedCode:
      "// FIXED: Sort descending by exponent before merging\n" +
      "int e1[] = {3, 2, 0}; // 5x^3 -> 4x^2 -> 2",
    actionKey: "sort_descending",
    actionLabel: "Reorder P(x) terms in descending exponent order (3, 2, 0)",
    explanation:
      "The O(m + n) merge algorithm assumes both lists decrease monotonically from highest power to lowest power.",
    poly1Terms: [
      { coefficient: 2, exponent: 0 },
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
    ],
    poly2Terms: [{ coefficient: 3, exponent: 3 }],
    brokenResultTerms: [
      { coefficient: 3, exponent: 3 },
      { coefficient: 2, exponent: 0 },
      { coefficient: 5, exponent: 3 },
    ],
    fixedResultTerms: [
      { coefficient: 8, exponent: 3 },
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
  },
  {
    id: "debug_poly_zero_coeff_leak",
    title: "Zero-Coefficient Term Allocated in Result",
    symptom:
      "Adding 4x² and -4x² allocates a useless [0 | 2] node in the result list instead of omitting it.",
    brokenCode:
      "int sum_c = p1->coeff + p2->coeff;\n" +
      "// BUG: Always allocates node even when sum_c == 0!\n" +
      "append(result, sum_c, p1->exp);",
    fixedCode:
      "int sum_c = p1->coeff + p2->coeff;\n" +
      "if (sum_c != 0) { // FIXED: Skip cancelled zero terms!\n" +
      "    append(result, sum_c, p1->exp);\n" +
      "}",
    actionKey: "skip_zero_term",
    actionLabel: "Guard node allocation with `if (sum_c != 0)`",
    explanation:
      "Storing 0x² wastes heap memory and violates sparse polynomial representation. Cancelled terms should never be allocated.",
    poly1Terms: [
      { coefficient: 4, exponent: 2 },
      { coefficient: 5, exponent: 0 },
    ],
    poly2Terms: [{ coefficient: -4, exponent: 2 }],
    brokenResultTerms: [
      { coefficient: 0, exponent: 2 },
      { coefficient: 5, exponent: 0 },
    ],
    fixedResultTerms: [{ coefficient: 5, exponent: 0 }],
  },
  {
    id: "debug_poly_lost_tail_pointer",
    title: "Broken res_tail->next Drops Newly Created Nodes",
    symptom:
      "Only the first term 5x³ appears in the result; subsequent terms 4x² and 2 are leaked because res_tail->next was never linked.",
    brokenCode:
      "if (result.head == NULL) { result.head = n; res_tail = n; }\n" +
      "else { res_tail = n; } // BUG: Forgot res_tail->next = n!",
    fixedCode:
      "if (result.head == NULL) { result.head = n; res_tail = n; }\n" +
      "else { res_tail->next = n; res_tail = n; } // FIXED!",
    actionKey: "relink_result_tail",
    actionLabel: "Link `res_tail->next = n` before advancing `res_tail`",
    explanation:
      "Overwriting `res_tail = n` without first setting `res_tail->next = n` leaves the head disconnected from the rest of the list and leaks memory.",
    poly1Terms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
    poly2Terms: [],
    brokenResultTerms: [{ coefficient: 5, exponent: 3 }],
    fixedResultTerms: [
      { coefficient: 5, exponent: 3 },
      { coefficient: 4, exponent: 2 },
      { coefficient: 2, exponent: 0 },
    ],
  },
];

export interface PolyQuizQuestion {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
}

export const POLY_QUIZ_QUESTIONS: PolyQuizQuestion[] = [
  {
    id: "q1",
    prompt: "Which fields does each node in a Polynomial Linked List store?",
    options: [
      { id: "q1_opt_a", text: "Only a value and prev pointer" },
      { id: "q1_opt_b", text: "A coefficient, an exponent, and a next pointer" },
      { id: "q1_opt_c", text: "An array index and a degree limit" },
      { id: "q1_opt_d", text: "Only non-constant coefficients" },
    ],
    correctOptionId: "q1_opt_b",
    explanation:
      "Each term node stores `coeff`, `exp`, and `next` (`poly_node_t`), allowing sparse terms of arbitrary degrees to be chained together.",
  },
  {
    id: "q2",
    prompt: "Why are terms kept sorted in descending exponent order during addition and subtraction?",
    options: [
      { id: "q2_opt_a", text: "It allows a single O(m + n) two-pointer pass to match equal powers" },
      { id: "q2_opt_b", text: "C compilers refuse to allocate nodes in ascending order" },
      { id: "q2_opt_c", text: "Constant terms cannot exist without sorting" },
      { id: "q2_opt_d", text: "It reduces each node's size to 4 bytes" },
    ],
    correctOptionId: "q2_opt_a",
    explanation:
      "Descending exponent order lets two cursors p1 and p2 scan both polynomials linearly in O(m + n) time without nested searching.",
  },
  {
    id: "q3",
    prompt: "How does the native C engine handle zero-coefficient terms (e.g., 0x² or 4x² + (-4x²))?",
    options: [
      { id: "q3_opt_a", text: "It stores them at the head of the list" },
      { id: "q3_opt_b", text: "It converts them to exponent 0 constants" },
      { id: "q3_opt_c", text: "It omits them so zero terms are never allocated in the list" },
      { id: "q3_opt_d", text: "It raises a fatal segmentation fault" },
    ],
    correctOptionId: "q3_opt_c",
    explanation:
      "Skipping zero coefficients preserves sparse memory efficiency so empty or cancelled powers take 0 heap nodes.",
  },
  {
    id: "q4",
    prompt: "When is a linked list dramatically better than an array for representing P(x) = 7x^500 + 3?",
    options: [
      { id: "q4_opt_a", text: "Never — arrays always use less memory" },
      { id: "q4_opt_b", text: "Sparse high-degree polynomials only need 2 nodes instead of 501 array slots" },
      { id: "q4_opt_c", text: "Arrays cannot hold negative coefficients" },
      { id: "q4_opt_d", text: "Linked lists run CPU floating-point instructions faster" },
    ],
    correctOptionId: "q4_opt_b",
    explanation:
      "A dense array indexed by exponent wastes 499 zero slots for 7x^500 + 3, whereas a linked list allocates only 2 nodes.",
  },
  {
    id: "q5",
    prompt: "When adding 5x³ + 4x² + 2 and 3x³ + 2x + 1, what happens when p1 points to 5x³ and p2 points to 3x³?",
    options: [
      { id: "q5_opt_a", text: "Add coefficients (5 + 3 = 8), keep exponent 3 -> 8x³, and advance both pointers" },
      { id: "q5_opt_b", text: "Multiply coefficients and add exponents -> 15x⁶" },
      { id: "q5_opt_c", text: "Create two nodes 5x³ and 3x³ next to each other" },
      { id: "q5_opt_d", text: "Advance only p1 and ignore 3x³" },
    ],
    correctOptionId: "q5_opt_a",
    explanation:
      "Matching exponents mean like terms: add the coefficients, retain the common exponent, and step both pointers forward.",
  },
  {
    id: "q6",
    prompt: "When multiplying 2x² by 3x⁴ during polynomial multiplication, what is the resulting term?",
    options: [
      { id: "q6_opt_a", text: "5x⁸" },
      { id: "q6_opt_b", text: "6x⁸" },
      { id: "q6_opt_c", text: "6x⁶ (multiply coefficients, add exponents)" },
      { id: "q6_opt_d", text: "5x⁶" },
    ],
    correctOptionId: "q6_opt_c",
    explanation:
      "Multiplying terms multiplies the coefficients (2 × 3 = 6) and adds the exponents (2 + 4 = 6), yielding 6x⁶.",
  },
];

export interface PolyTutorPrompt {
  id: string;
  category: "Core Concept" | "Algorithms" | "Edge Cases" | "Engine Design";
  question: string;
  curatedAnswer: string;
}

export const POLY_TUTOR_PROMPTS: PolyTutorPrompt[] = [
  {
    id: "tutor-poly-vs-array",
    category: "Core Concept",
    question: "Why use a Linked List instead of an Array to represent polynomials?",
    curatedAnswer:
      "### Sparse Representation & Dynamic Growth\n\n- **Array approach:** Uses `coeff[exp]` where array index = exponent. Great when every power `0..n` is present, terrible for sparse polynomials like `9x^2000 + 4` (wastes 1,999 empty entries).\n- **Linked List approach:** Each node holds `(coeff, exp, next)`. `9x^2000 + 4` takes only **2 nodes**, and addition/multiplication results grow dynamically via `malloc` without guessing maximum result size upfront.",
  },
  {
    id: "tutor-poly-sorted",
    category: "Algorithms",
    question: "Why must polynomial terms be kept sorted by descending exponent?",
    curatedAnswer:
      "### Linear O(m + n) Merging\n\nWhen both `P(x)` and `Q(x)` are sorted from highest exponent to lowest exponent:\n1. Look only at `p1->exp` and `p2->exp`.\n2. If `p1->exp > p2->exp`, we know for sure `Q(x)` contains no higher or equal power later — emit `p1` immediately.\n3. If equal, combine coefficients in one step.\n\nWithout sorting, finding matching powers would require scanning `Q(x)` for every term of `P(x)`, degrading time complexity from **O(m + n)** to **O(m × n)**.",
  },
  {
    id: "tutor-poly-zero",
    category: "Edge Cases",
    question: "What happens to zero coefficients and cancelled terms in the C engine?",
    curatedAnswer:
      "### Zero-Term Elimination\n\nOur C engine (`polynomial_linked_list.c`) enforces two zero guards:\n1. **Input filtering:** `if (coeffs[i] == 0) continue;` skips allocating zero nodes.\n2. **Arithmetic cancellation:** In `ADD` and `SUBTRACT`, if `sum_c == 0` or `diff_c == 0`, no node is allocated for that exponent.\n3. **Empty result:** If all terms cancel out, `size = 0`, `head = NULL`, and the display string formats as `\"0\"`.",
  },
  {
    id: "tutor-poly-subtract",
    category: "Algorithms",
    question: "How does subtraction P(x) - Q(x) handle terms that only exist in Q(x)?",
    curatedAnswer:
      "### Sign Negation on Unmatched Q(x) Terms\n\nSuppose `P(x) = 5x³ + 2` and `Q(x) = 3x³ + 2x + 1`:\n- `2x` exists in `Q(x)` (`p2->exp = 1`) while `p1` is at `2` (`exp = 0`).\n- Because `p2->exp > p1->exp`, we treat the missing `x¹` term in `P(x)` as `0x¹`.\n- `0 - 2 = -2`, so the result node gets **-2x** (`coeff = -p2->coeff`).",
  },
  {
    id: "tutor-poly-multiply",
    category: "Engine Design",
    question: "How does the native C engine implement Polynomial Multiplication & what are its limits?",
    curatedAnswer:
      "### Degree Accumulator Strategy in C11\n\nIn `polynomial_linked_list.c`, `POLY_OP_MULTIPLY` uses:\n- A nested loop over every `(p1, p2)` pair computing `new_e = p1->exp + p2->exp` and adding `p1->coeff * p2->coeff` into `accum[new_e]`.\n- A descending scan `for (e = 100; e >= 0; e--)` allocating result nodes whenever `accum[e] != 0`.\n\n**Honest C Engine Disclosure:** Because `accum` has size 101, product exponents outside `[0, 100]` (including negative exponents) are rejected cleanly with `OPERATION_ERROR` rather than risking out-of-bounds memory writes.",
  },
];

export interface PolyTutorAdapter {
  mode: "curated_offline";
  isLiveConnected: boolean;
  listPrompts: () => PolyTutorPrompt[];
  getPromptById: (id: string) => PolyTutorPrompt | undefined;
}

export const offlinePolyTutorAdapter: PolyTutorAdapter = {
  mode: "curated_offline",
  isLiveConnected: false,
  listPrompts: () => POLY_TUTOR_PROMPTS,
  getPromptById: (id: string) => POLY_TUTOR_PROMPTS.find((p) => p.id === id),
};
