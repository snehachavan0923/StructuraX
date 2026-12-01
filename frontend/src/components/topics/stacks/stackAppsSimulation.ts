export type StackAppKind =
  | "infix_postfix"
  | "infix_prefix"
  | "eval_postfix"
  | "eval_prefix"
  | "parentheses"
  | "tower_of_hanoi";

export interface StackAppFrame {
  kind: "app_sim";
  appKind: StackAppKind;
  stepIndex: number;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  inputDisplay: string;
  tokens: string[];
  activeTokenIndex: number | null;
  currentSymbol: string | null;
  precedenceLabel: string | null;
  stackItems: string[];
  outputString: string;
  finalResult: string | null;
  // Tower of Hanoi rods (bottom -> top disk sizes, largest at bottom)
  hanoiRods?: {
    A: number[];
    B: number[];
    C: number[];
  };
  hanoiCallStack?: string[];
  hanoiMoveCount?: number;
  activeLineId?: string | null;
  isError?: boolean;
  isNativeEngine: false;
}

function precedence(op: string): number {
  if (op === "^") return 3;
  if (op === "*" || op === "/") return 2;
  if (op === "+" || op === "-") return 1;
  return 0;
}

function tokenizeMathExpr(expr: string): string[] {
  const cleaned = expr.replace(/\s+/g, "");
  const tokens: string[] = [];
  let numBuf = "";

  for (const ch of cleaned) {
    if (/[0-9]/.test(ch)) {
      numBuf += ch;
    } else {
      if (numBuf) {
        tokens.push(numBuf);
        numBuf = "";
      }
      tokens.push(ch);
    }
  }
  if (numBuf) tokens.push(numBuf);
  return tokens;
}

function isOperator(tok: string): boolean {
  return tok === "+" || tok === "-" || tok === "*" || tok === "/" || tok === "^";
}

function isOperand(tok: string): boolean {
  return /^[a-zA-Z0-9]+$/.test(tok);
}

export function simulateInfixToPostfix(expr: string): StackAppFrame[] {
  const tokens = tokenizeMathExpr(expr);
  if (tokens.length === 0) {
    return [
      {
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: 0,
        stepLabel: "Invalid Expression",
        explanation: "Please enter a non-empty infix expression (e.g. A + B * C).",
        pointerSummary: "stack = []",
        inputDisplay: expr,
        tokens: [],
        activeTokenIndex: null,
        currentSymbol: null,
        precedenceLabel: null,
        stackItems: [],
        outputString: "",
        finalResult: null,
        activeLineId: "init",
        isError: true,
        isNativeEngine: false,
      },
    ];
  }

  const stack: string[] = [];
  const out: string[] = [];
  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "infix_postfix",
      stepIndex: 0,
      stepLabel: "Initialize Shunting-Yard",
      explanation: `Scanning infix expression "${expr}" left to right with an empty operator stack.`,
      pointerSummary: "opStack = []",
      inputDisplay: expr,
      tokens,
      activeTokenIndex: null,
      currentSymbol: null,
      precedenceLabel: null,
      stackItems: [],
      outputString: "",
      finalResult: null,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  for (let i = 0; i < tokens.length; i++) {
    const ch = tokens[i];
    if (isOperand(ch)) {
      out.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: frames.length,
        stepLabel: `Operand '${ch}' -> Output`,
        explanation: `Token '${ch}' is an operand, so append it directly to the postfix output.`,
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Operand",
        stackItems: [...stack],
        outputString: out.join(" "),
        finalResult: null,
        activeLineId: "operand",
        isNativeEngine: false,
      });
    } else if (ch === "(") {
      stack.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: frames.length,
        stepLabel: "Push '(' Barrier",
        explanation: "Opening parenthesis '(' marks a nested group; push it onto operator stack.",
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Scope Open",
        stackItems: [...stack],
        outputString: out.join(" "),
        finalResult: null,
        activeLineId: "lparen",
        isNativeEngine: false,
      });
    } else if (ch === ")") {
      let matched = false;
      while (stack.length > 0) {
        const topOp = stack.pop()!;
        if (topOp === "(") {
          matched = true;
          break;
        }
        out.push(topOp);
      }
      frames.push({
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: frames.length,
        stepLabel: matched ? "Close ')' & Pop Scope" : "Unmatched ')' Error",
        explanation: matched
          ? "Found ')', so popped stacked operators to output until discarding '('."
          : "Syntax error: closing ')' had no matching opening '('.",
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Scope Close",
        stackItems: [...stack],
        outputString: out.join(" "),
        finalResult: null,
        activeLineId: "rparen",
        isError: !matched,
        isNativeEngine: false,
      });
      if (!matched) return frames;
    } else if (isOperator(ch)) {
      const incomingPrec = precedence(ch);
      const poppedOps: string[] = [];
      while (
        stack.length > 0 &&
        stack[stack.length - 1] !== "(" &&
        (ch === "^"
          ? precedence(stack[stack.length - 1]) > incomingPrec
          : precedence(stack[stack.length - 1]) >= incomingPrec)
      ) {
        const p = stack.pop()!;
        out.push(p);
        poppedOps.push(p);
      }
      stack.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: frames.length,
        stepLabel: `Operator '${ch}' (prec ${incomingPrec})`,
        explanation:
          poppedOps.length > 0
            ? `Popped higher/equal precedence [${poppedOps.join(", ")}] to output, then pushed '${ch}'.`
            : `Top has lower precedence than '${ch}' (prec ${incomingPrec}); pushed '${ch}' onto stack.`,
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: `Prec ${incomingPrec}`,
        stackItems: [...stack],
        outputString: out.join(" "),
        finalResult: null,
        activeLineId: "operator",
        isNativeEngine: false,
      });
    }
  }

  while (stack.length > 0) {
    const leftover = stack.pop()!;
    if (leftover === "(") {
      frames.push({
        kind: "app_sim",
        appKind: "infix_postfix",
        stepIndex: frames.length,
        stepLabel: "Unclosed '(' Error",
        explanation: "Reached end of expression with unclosed '(' on stack.",
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: null,
        currentSymbol: null,
        precedenceLabel: null,
        stackItems: [...stack],
        outputString: out.join(" "),
        finalResult: null,
        activeLineId: "flush",
        isError: true,
        isNativeEngine: false,
      });
      return frames;
    }
    out.push(leftover);
  }

  const finalStr = out.join(" ");
  frames.push({
    kind: "app_sim",
    appKind: "infix_postfix",
    stepIndex: frames.length,
    stepLabel: "Flush Operator Stack",
    explanation: `Popped remaining operators to finish conversion. Final Postfix: ${finalStr}`,
    pointerSummary: "opStack = []",
    inputDisplay: expr,
    tokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: "Done",
    stackItems: [],
    outputString: finalStr,
    finalResult: finalStr,
    activeLineId: "flush",
    isNativeEngine: false,
  });

  return frames;
}

export function simulateInfixToPrefix(expr: string): StackAppFrame[] {
  const rawTokens = tokenizeMathExpr(expr);
  if (rawTokens.length === 0) {
    return simulateInfixToPostfix("");
  }

  // Reverse tokens and swap parentheses
  const reversedTokens = [...rawTokens]
    .reverse()
    .map((t) => (t === "(" ? ")" : t === ")" ? "(" : t));

  const stack: string[] = [];
  const tempOut: string[] = [];
  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "infix_prefix",
      stepIndex: 0,
      stepLabel: "Reverse Infix & Swap Parens",
      explanation: `Reversed "${expr}" with swapped parentheses -> [${reversedTokens.join(" ")}].`,
      pointerSummary: "opStack = []",
      inputDisplay: expr,
      tokens: reversedTokens,
      activeTokenIndex: null,
      currentSymbol: null,
      precedenceLabel: "Reversed Scan",
      stackItems: [],
      outputString: "",
      finalResult: null,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  for (let i = 0; i < reversedTokens.length; i++) {
    const ch = reversedTokens[i];
    if (isOperand(ch)) {
      tempOut.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_prefix",
        stepIndex: frames.length,
        stepLabel: `Operand '${ch}' -> Temp Output`,
        explanation: `Appended operand '${ch}' to intermediate output.`,
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens: reversedTokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Operand",
        stackItems: [...stack],
        outputString: tempOut.join(" "),
        finalResult: null,
        activeLineId: "operand",
        isNativeEngine: false,
      });
    } else if (ch === "(") {
      stack.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_prefix",
        stepIndex: frames.length,
        stepLabel: "Push '(' onto Stack",
        explanation: "Pushed '(' onto operator stack.",
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens: reversedTokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Scope Open",
        stackItems: [...stack],
        outputString: tempOut.join(" "),
        finalResult: null,
        activeLineId: "operator",
        isNativeEngine: false,
      });
    } else if (ch === ")") {
      while (stack.length > 0 && stack[stack.length - 1] !== "(") {
        tempOut.push(stack.pop()!);
      }
      if (stack[stack.length - 1] === "(") stack.pop();
      frames.push({
        kind: "app_sim",
        appKind: "infix_prefix",
        stepIndex: frames.length,
        stepLabel: "Pop Scope Until '('",
        explanation: "Popped operators until matching '(' was removed.",
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens: reversedTokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Scope Close",
        stackItems: [...stack],
        outputString: tempOut.join(" "),
        finalResult: null,
        activeLineId: "operator",
        isNativeEngine: false,
      });
    } else if (isOperator(ch)) {
      const p = precedence(ch);
      while (
        stack.length > 0 &&
        stack[stack.length - 1] !== "(" &&
        (ch === "^"
          ? precedence(stack[stack.length - 1]) >= p
          : precedence(stack[stack.length - 1]) > p)
      ) {
        tempOut.push(stack.pop()!);
      }
      stack.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "infix_prefix",
        stepIndex: frames.length,
        stepLabel: `Operator '${ch}' (prec ${p})`,
        explanation: `Processed operator '${ch}' against stack precedence rules.`,
        pointerSummary: `opStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens: reversedTokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: `Prec ${p}`,
        stackItems: [...stack],
        outputString: tempOut.join(" "),
        finalResult: null,
        activeLineId: "operator",
        isNativeEngine: false,
      });
    }
  }

  while (stack.length > 0) {
    const rem = stack.pop()!;
    if (rem !== "(") tempOut.push(rem);
  }
  frames.push({
    kind: "app_sim",
    appKind: "infix_prefix",
    stepIndex: frames.length,
    stepLabel: "Flush Remaining Operators",
    explanation: `Intermediate reversed postfix: ${tempOut.join(" ")}.`,
    pointerSummary: "opStack = []",
    inputDisplay: expr,
    tokens: reversedTokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: "Flushed",
    stackItems: [],
    outputString: tempOut.join(" "),
    finalResult: null,
    activeLineId: "flush",
    isNativeEngine: false,
  });

  const prefixFinal = [...tempOut].reverse().join(" ");
  frames.push({
    kind: "app_sim",
    appKind: "infix_prefix",
    stepIndex: frames.length,
    stepLabel: "Reverse Output -> Prefix",
    explanation: `Reversed intermediate output to yield Final Prefix: ${prefixFinal}`,
    pointerSummary: "Complete",
    inputDisplay: expr,
    tokens: reversedTokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: "Done",
    stackItems: [],
    outputString: prefixFinal,
    finalResult: prefixFinal,
    activeLineId: "reverse_out",
    isNativeEngine: false,
  });

  return frames;
}

function splitRpnTokens(expr: string): string[] {
  const parts = expr.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1 && parts[0].length > 1 && !/^\d+$/.test(parts[0])) {
    // Allow compact single-digit expression like "532*+"
    return parts[0].split("");
  }
  return parts;
}

function applyMath(a: number, b: number, op: string): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? NaN : Math.trunc(a / b);
    case "^":
      return Math.pow(a, b);
    default:
      return NaN;
  }
}

export function simulatePostfixEval(expr: string): StackAppFrame[] {
  const tokens = splitRpnTokens(expr);
  const stack: number[] = [];
  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "eval_postfix",
      stepIndex: 0,
      stepLabel: "Initialize Operand Stack",
      explanation: `Scanning postfix tokens [${tokens.join(" ")}] left to right.`,
      pointerSummary: "valStack = []",
      inputDisplay: expr,
      tokens,
      activeTokenIndex: null,
      currentSymbol: null,
      precedenceLabel: null,
      stackItems: [],
      outputString: "",
      finalResult: null,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^-?\d+$/.test(tok)) {
      const val = parseInt(tok, 10);
      stack.push(val);
      frames.push({
        kind: "app_sim",
        appKind: "eval_postfix",
        stepIndex: frames.length,
        stepLabel: `Push Operand ${val}`,
        explanation: `Read number ${val} and pushed it onto the operand stack.`,
        pointerSummary: `valStack = [${stack.join(", ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: tok,
        precedenceLabel: "Operand",
        stackItems: stack.map(String),
        outputString: `Top = ${val}`,
        finalResult: null,
        activeLineId: "push_num",
        isNativeEngine: false,
      });
    } else if (isOperator(tok)) {
      if (stack.length < 2) {
        frames.push({
          kind: "app_sim",
          appKind: "eval_postfix",
          stepIndex: frames.length,
          stepLabel: "Operand Stack Underflow",
          explanation: `Operator '${tok}' requires 2 operands, but stack only holds ${stack.length}.`,
          pointerSummary: `valStack = [${stack.join(", ")}]`,
          inputDisplay: expr,
          tokens,
          activeTokenIndex: i,
          currentSymbol: tok,
          precedenceLabel: "Error",
          stackItems: stack.map(String),
          outputString: "Error",
          finalResult: null,
          activeLineId: "eval_op",
          isError: true,
          isNativeEngine: false,
        });
        return frames;
      }
      const right = stack.pop()!;
      const left = stack.pop()!;
      const res = applyMath(left, right, tok);
      if (Number.isNaN(res)) {
        frames.push({
          kind: "app_sim",
          appKind: "eval_postfix",
          stepIndex: frames.length,
          stepLabel: "Division by Zero Error",
          explanation: `Cannot divide ${left} by 0.`,
          pointerSummary: "Error",
          inputDisplay: expr,
          tokens,
          activeTokenIndex: i,
          currentSymbol: tok,
          precedenceLabel: "Error",
          stackItems: stack.map(String),
          outputString: "Error",
          finalResult: null,
          activeLineId: "eval_op",
          isError: true,
          isNativeEngine: false,
        });
        return frames;
      }
      stack.push(res);
      frames.push({
        kind: "app_sim",
        appKind: "eval_postfix",
        stepIndex: frames.length,
        stepLabel: `Evaluate ${left} ${tok} ${right} = ${res}`,
        explanation: `Popped right (${right}) and left (${left}), computed ${left} ${tok} ${right} = ${res}, pushed ${res}.`,
        pointerSummary: `valStack = [${stack.join(", ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: tok,
        precedenceLabel: "Apply Operator",
        stackItems: stack.map(String),
        outputString: `${left} ${tok} ${right} = ${res}`,
        finalResult: null,
        activeLineId: "eval_op",
        isNativeEngine: false,
      });
    }
  }

  const finalVal = stack.length === 1 ? String(stack[0]) : "Invalid Expression";
  frames.push({
    kind: "app_sim",
    appKind: "eval_postfix",
    stepIndex: frames.length,
    stepLabel: "Evaluation Complete",
    explanation:
      stack.length === 1
        ? `Popped final value ${finalVal} as the postfix evaluation result.`
        : `Stack ended with ${stack.length} items instead of 1 (malformed postfix).`,
    pointerSummary: `Result = ${finalVal}`,
    inputDisplay: expr,
    tokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: "Done",
    stackItems: stack.map(String),
    outputString: finalVal,
    finalResult: finalVal,
    activeLineId: "done",
    isError: stack.length !== 1,
    isNativeEngine: false,
  });

  return frames;
}

export function simulatePrefixEval(expr: string): StackAppFrame[] {
  const tokens = splitRpnTokens(expr);
  const stack: number[] = [];
  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "eval_prefix",
      stepIndex: 0,
      stepLabel: "Initialize Right-to-Left Scan",
      explanation: `Scanning prefix tokens [${tokens.join(" ")}] from right to left.`,
      pointerSummary: "valStack = []",
      inputDisplay: expr,
      tokens,
      activeTokenIndex: null,
      currentSymbol: null,
      precedenceLabel: null,
      stackItems: [],
      outputString: "",
      finalResult: null,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  for (let i = tokens.length - 1; i >= 0; i--) {
    const tok = tokens[i];
    if (/^-?\d+$/.test(tok)) {
      const val = parseInt(tok, 10);
      stack.push(val);
      frames.push({
        kind: "app_sim",
        appKind: "eval_prefix",
        stepIndex: frames.length,
        stepLabel: `Push Operand ${val}`,
        explanation: `Scanned number ${val} from right and pushed onto operand stack.`,
        pointerSummary: `valStack = [${stack.join(", ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: tok,
        precedenceLabel: "Operand",
        stackItems: stack.map(String),
        outputString: `Top = ${val}`,
        finalResult: null,
        activeLineId: "push_num",
        isNativeEngine: false,
      });
    } else if (isOperator(tok)) {
      if (stack.length < 2) {
        frames.push({
          kind: "app_sim",
          appKind: "eval_prefix",
          stepIndex: frames.length,
          stepLabel: "Operand Stack Underflow",
          explanation: `Operator '${tok}' requires 2 operands.`,
          pointerSummary: `valStack = [${stack.join(", ")}]`,
          inputDisplay: expr,
          tokens,
          activeTokenIndex: i,
          currentSymbol: tok,
          precedenceLabel: "Error",
          stackItems: stack.map(String),
          outputString: "Error",
          finalResult: null,
          activeLineId: "eval_op",
          isError: true,
          isNativeEngine: false,
        });
        return frames;
      }
      const left = stack.pop()!;
      const right = stack.pop()!;
      const res = applyMath(left, right, tok);
      stack.push(res);
      frames.push({
        kind: "app_sim",
        appKind: "eval_prefix",
        stepIndex: frames.length,
        stepLabel: `Evaluate ${left} ${tok} ${right} = ${res}`,
        explanation: `Because prefix scans right-to-left, first popped is left (${left}), second is right (${right}) -> ${res}.`,
        pointerSummary: `valStack = [${stack.join(", ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: tok,
        precedenceLabel: "Apply Operator",
        stackItems: stack.map(String),
        outputString: `${left} ${tok} ${right} = ${res}`,
        finalResult: null,
        activeLineId: "eval_op",
        isNativeEngine: false,
      });
    }
  }

  const finalVal = stack.length === 1 ? String(stack[0]) : "Invalid Expression";
  frames.push({
    kind: "app_sim",
    appKind: "eval_prefix",
    stepIndex: frames.length,
    stepLabel: "Prefix Evaluation Complete",
    explanation:
      stack.length === 1
        ? `Final result on stack: ${finalVal}.`
        : "Malformed prefix expression.",
    pointerSummary: `Result = ${finalVal}`,
    inputDisplay: expr,
    tokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: "Done",
    stackItems: stack.map(String),
    outputString: finalVal,
    finalResult: finalVal,
    activeLineId: "done",
    isError: stack.length !== 1,
    isNativeEngine: false,
  });

  return frames;
}

export function simulateParenthesisBalance(expr: string): StackAppFrame[] {
  const tokens = expr.split("").filter((c) => c !== " ");
  const stack: string[] = [];
  const pairs: Record<string, string> = { ")": "(", "}": "{", "]": "[" };
  const openers = new Set(["(", "{", "["]);
  const closers = new Set([")", "}", "]"]);

  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "parentheses",
      stepIndex: 0,
      stepLabel: "Initialize Symbol Stack",
      explanation: `Scanning "${expr}" left to right to verify opening/closing symbol balance.`,
      pointerSummary: "symStack = []",
      inputDisplay: expr,
      tokens,
      activeTokenIndex: null,
      currentSymbol: null,
      precedenceLabel: null,
      stackItems: [],
      outputString: "Checking...",
      finalResult: null,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  for (let i = 0; i < tokens.length; i++) {
    const ch = tokens[i];
    if (openers.has(ch)) {
      stack.push(ch);
      frames.push({
        kind: "app_sim",
        appKind: "parentheses",
        stepIndex: frames.length,
        stepLabel: `Push Opening '${ch}'`,
        explanation: `Found opening symbol '${ch}'; pushed onto stack to await its closing pair.`,
        pointerSummary: `symStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Opener",
        stackItems: [...stack],
        outputString: "Balanced so far",
        finalResult: null,
        activeLineId: "open",
        isNativeEngine: false,
      });
    } else if (closers.has(ch)) {
      const expected = pairs[ch];
      const top = stack.pop();
      if (top !== expected) {
        frames.push({
          kind: "app_sim",
          appKind: "parentheses",
          stepIndex: frames.length,
          stepLabel: `Mismatch at '${ch}'!`,
          explanation: top
            ? `Expected closing pair for '${top}', but encountered '${ch}'. Unbalanced!`
            : `Encountered closing '${ch}' with an empty symbol stack. Unbalanced!`,
          pointerSummary: `symStack = [${stack.join(" ")}]`,
          inputDisplay: expr,
          tokens,
          activeTokenIndex: i,
          currentSymbol: ch,
          precedenceLabel: "Mismatch",
          stackItems: [...stack],
          outputString: "UNBALANCED",
          finalResult: "UNBALANCED",
          activeLineId: "close",
          isError: true,
          isNativeEngine: false,
        });
        return frames;
      }
      frames.push({
        kind: "app_sim",
        appKind: "parentheses",
        stepIndex: frames.length,
        stepLabel: `Matched '${top}' with '${ch}'`,
        explanation: `Popped '${top}' and confirmed it pairs cleanly with '${ch}'.`,
        pointerSummary: `symStack = [${stack.join(" ")}]`,
        inputDisplay: expr,
        tokens,
        activeTokenIndex: i,
        currentSymbol: ch,
        precedenceLabel: "Matched Pair",
        stackItems: [...stack],
        outputString: "Balanced so far",
        finalResult: null,
        activeLineId: "close",
        isNativeEngine: false,
      });
    }
  }

  const balanced = stack.length === 0;
  frames.push({
    kind: "app_sim",
    appKind: "parentheses",
    stepIndex: frames.length,
    stepLabel: balanced ? "Expression Balanced!" : "Unclosed Brackets Left!",
    explanation: balanced
      ? "End of input reached and symbol stack is empty -> BALANCED."
      : `Reached end of input with unclosed symbols remaining: [${stack.join(" ")}] -> UNBALANCED.`,
    pointerSummary: `symStack = [${stack.join(" ")}]`,
    inputDisplay: expr,
    tokens,
    activeTokenIndex: null,
    currentSymbol: null,
    precedenceLabel: balanced ? "Valid" : "Error",
    stackItems: [...stack],
    outputString: balanced ? "BALANCED" : "UNBALANCED",
    finalResult: balanced ? "BALANCED" : "UNBALANCED",
    activeLineId: "done",
    isError: !balanced,
    isNativeEngine: false,
  });

  return frames;
}

export function simulateTowerOfHanoi(disks: number): StackAppFrame[] {
  const n = Math.min(4, Math.max(1, disks));
  const rods: { A: number[]; B: number[]; C: number[] } = {
    A: Array.from({ length: n }, (_, i) => n - i), // bottom [n, ..., 1] top
    B: [],
    C: [],
  };
  const callStack: string[] = [`Hanoi(${n}, A -> C)`];
  let moves = 0;

  const frames: StackAppFrame[] = [
    {
      kind: "app_sim",
      appKind: "tower_of_hanoi",
      stepIndex: 0,
      stepLabel: `Start: ${n} Disks on Rod A`,
      explanation: `Goal: move ${n} disks from Rod A to Rod C using auxiliary Rod B. Minimum moves required = 2^${n} - 1 = ${Math.pow(2, n) - 1}.`,
      pointerSummary: `Call Stack depth = ${callStack.length}`,
      inputDisplay: `Tower of Hanoi (N = ${n})`,
      tokens: [],
      activeTokenIndex: null,
      currentSymbol: `N=${n}`,
      precedenceLabel: `${Math.pow(2, n) - 1} moves`,
      stackItems: [...callStack],
      outputString: "0 moves",
      finalResult: null,
      hanoiRods: { A: [...rods.A], B: [...rods.B], C: [...rods.C] },
      hanoiCallStack: [...callStack],
      hanoiMoveCount: 0,
      activeLineId: "init",
      isNativeEngine: false,
    },
  ];

  function solve(k: number, src: "A" | "B" | "C", aux: "A" | "B" | "C", dst: "A" | "B" | "C") {
    if (k === 0) return;
    if (k > 1) {
      callStack.push(`Hanoi(${k - 1}, ${src} -> ${aux})`);
      frames.push({
        kind: "app_sim",
        appKind: "tower_of_hanoi",
        stepIndex: frames.length,
        stepLabel: `Push Call Frame: Hanoi(${k - 1}, ${src} -> ${aux})`,
        explanation: `To free Disk ${k}, recursively move the top ${k - 1} disk(s) from ${src} to auxiliary ${aux}.`,
        pointerSummary: `Call Stack depth = ${callStack.length}`,
        inputDisplay: `Tower of Hanoi (N = ${n})`,
        tokens: [],
        activeTokenIndex: null,
        currentSymbol: `Disk ${k}`,
        precedenceLabel: "Recurse Left",
        stackItems: [...callStack],
        outputString: `${moves} move(s)`,
        finalResult: null,
        hanoiRods: { A: [...rods.A], B: [...rods.B], C: [...rods.C] },
        hanoiCallStack: [...callStack],
        hanoiMoveCount: moves,
        activeLineId: "sub_left",
        isNativeEngine: false,
      });
      solve(k - 1, src, dst, aux);
      callStack.pop();
    }

    const disk = rods[src].pop()!;
    rods[dst].push(disk);
    moves++;
    frames.push({
      kind: "app_sim",
      appKind: "tower_of_hanoi",
      stepIndex: frames.length,
      stepLabel: `Move #${moves}: Disk ${disk} (${src} → ${dst})`,
      explanation: `Popped Disk ${disk} off Rod ${src} and pushed it onto Rod ${dst}.`,
      pointerSummary: `Move ${moves} / ${Math.pow(2, n) - 1}`,
      inputDisplay: `Tower of Hanoi (N = ${n})`,
      tokens: [],
      activeTokenIndex: null,
      currentSymbol: `${src}→${dst}`,
      precedenceLabel: `Disk ${disk}`,
      stackItems: [...callStack],
      outputString: `Move #${moves}: ${src} -> ${dst}`,
      finalResult: null,
      hanoiRods: { A: [...rods.A], B: [...rods.B], C: [...rods.C] },
      hanoiCallStack: [...callStack],
      hanoiMoveCount: moves,
      activeLineId: "move_disk",
      isNativeEngine: false,
    });

    if (k > 1) {
      callStack.push(`Hanoi(${k - 1}, ${aux} -> ${dst})`);
      frames.push({
        kind: "app_sim",
        appKind: "tower_of_hanoi",
        stepIndex: frames.length,
        stepLabel: `Push Call Frame: Hanoi(${k - 1}, ${aux} -> ${dst})`,
        explanation: `Now place the ${k - 1} disk(s) waiting on ${aux} onto ${dst} on top of Disk ${k}.`,
        pointerSummary: `Call Stack depth = ${callStack.length}`,
        inputDisplay: `Tower of Hanoi (N = ${n})`,
        tokens: [],
        activeTokenIndex: null,
        currentSymbol: `Disk ${k}`,
        precedenceLabel: "Recurse Right",
        stackItems: [...callStack],
        outputString: `${moves} move(s)`,
        finalResult: null,
        hanoiRods: { A: [...rods.A], B: [...rods.B], C: [...rods.C] },
        hanoiCallStack: [...callStack],
        hanoiMoveCount: moves,
        activeLineId: "sub_right",
        isNativeEngine: false,
      });
      solve(k - 1, aux, src, dst);
      callStack.pop();
    }
  }

  solve(n, "A", "B", "C");
  frames.push({
    kind: "app_sim",
    appKind: "tower_of_hanoi",
    stepIndex: frames.length,
    stepLabel: `Solved in ${moves} Moves!`,
    explanation: `All ${n} disks now rest cleanly on Rod C in ascending order, and the recursion call stack has unwound completely.`,
    pointerSummary: "Call Stack = []",
    inputDisplay: `Tower of Hanoi (N = ${n})`,
    tokens: [],
    activeTokenIndex: null,
    currentSymbol: "DONE",
    precedenceLabel: `${moves} moves`,
    stackItems: [],
    outputString: `${moves} moves complete`,
    finalResult: `${moves} moves`,
    hanoiRods: { A: [...rods.A], B: [...rods.B], C: [...rods.C] },
    hanoiCallStack: [],
    hanoiMoveCount: moves,
    activeLineId: "done",
    isNativeEngine: false,
  });

  return frames;
}
