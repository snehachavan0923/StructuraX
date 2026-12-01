import type { ExecutionTrace, PolyTermInput } from "../../../lib/api";

export type PolyNodeRole = "normal" | "active" | "matched" | "new" | "skipped";

export interface PolyVisualNode {
  id: string;
  coeff: number;
  exp: number;
  address: string;
  role: PolyNodeRole;
}

export interface PolyAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  comparisonFormula: string | null;
  pointerSummary: string;
  operation: string;
  poly1Nodes: PolyVisualNode[];
  poly2Nodes: PolyVisualNode[];
  resultNodes: PolyVisualNode[];
  p1Index: number | null;
  p2Index: number | null;
  resultExpression: string;
  activeLineId?: string | null;
  isError?: boolean;
}

export interface PolyTraceBuildContext {
  poly1Terms: PolyTermInput[];
  poly2Terms: PolyTermInput[];
}

export function formatTermText(coeff: number, exp: number, isFirst: boolean): string {
  const absCoeff = Math.abs(coeff);
  const sign = isFirst ? (coeff < 0 ? "-" : "") : coeff < 0 ? " - " : " + ";
  if (exp === 0) return `${sign}${absCoeff}`;
  if (exp === 1) return `${sign}${absCoeff === 1 ? "" : absCoeff}x`;
  return `${sign}${absCoeff === 1 ? "" : absCoeff}x^${exp}`;
}

export function formatPolyExpression(terms: { coeff: number; exp: number }[]): string {
  const nonZero = terms.filter((t) => t.coeff !== 0);
  if (nonZero.length === 0) return "0";
  return nonZero.map((t, idx) => formatTermText(t.coeff, t.exp, idx === 0)).join("");
}

function buildNodesFromTerms(
  terms: PolyTermInput[],
  prefix: string,
  baseAddrOffset: number,
): PolyVisualNode[] {
  return terms
    .filter((t) => t.coefficient !== 0)
    .map((t, idx) => ({
      id: `${prefix}-${idx}`,
      coeff: t.coefficient,
      exp: t.exponent,
      address: `0x${(baseAddrOffset + idx * 16).toString(16).toUpperCase()}`,
      role: "normal" as const,
    }));
}

function cloneList(nodes: PolyVisualNode[]): PolyVisualNode[] {
  return nodes.map((n) => ({ ...n }));
}

function applyPointerHighlight(
  nodes: PolyVisualNode[],
  activeIdx: number | null,
  matchedIdx: number | null,
): PolyVisualNode[] {
  return nodes.map((n, idx) => ({
    ...n,
    role:
      matchedIdx === idx
        ? "matched"
        : activeIdx === idx
          ? "active"
          : "normal",
  }));
}

export function buildPolyTraceFrames(
  trace: ExecutionTrace,
  context: PolyTraceBuildContext,
): PolyAnimationFrame[] {
  const p1Initial = buildNodesFromTerms(context.poly1Terms, "p1", 0x10);
  const p2Initial = buildNodesFromTerms(context.poly2Terms, "p2", 0x80);
  const operation = trace.operation;
  const isBinary = operation === "ADD" || operation === "SUBTRACT" || operation === "MULTIPLY";

  let resultNodes: PolyVisualNode[] = [];
  let p1Cursor: number | null = p1Initial.length > 0 ? 0 : null;
  let p2Cursor: number | null = isBinary && p2Initial.length > 0 ? 0 : null;

  const skippedCount =
    context.poly1Terms.filter((t) => t.coefficient === 0).length +
    (isBinary ? context.poly2Terms.filter((t) => t.coefficient === 0).length : 0);

  const frames: PolyAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Initial Polynomial Lists",
      explanation:
        skippedCount > 0
          ? `Prepared non-zero linked lists (${skippedCount} zero-coefficient term omitted). P(x) = ${formatPolyExpression(p1Initial)}${isBinary ? `, Q(x) = ${formatPolyExpression(p2Initial)}` : ""}.`
          : `Initialized sorted linked lists: P(x) = ${formatPolyExpression(p1Initial)}${isBinary ? ` and Q(x) = ${formatPolyExpression(p2Initial)}` : ""}.`,
      comparisonFormula: null,
      pointerSummary: isBinary
        ? `p1 → ${p1Initial[0] ? `${p1Initial[0].coeff}x^${p1Initial[0].exp}` : "NULL"}  •  p2 → ${p2Initial[0] ? `${p2Initial[0].coeff}x^${p2Initial[0].exp}` : "NULL"}`
        : `curr → ${p1Initial[0] ? `${p1Initial[0].coeff}x^${p1Initial[0].exp}` : "NULL"}`,
      operation,
      poly1Nodes: applyPointerHighlight(p1Initial, p1Cursor, null),
      poly2Nodes: isBinary ? applyPointerHighlight(p2Initial, p2Cursor, null) : [],
      resultNodes: [],
      p1Index: p1Cursor,
      p2Index: p2Cursor,
      resultExpression: "0",
      activeLineId: "init",
    },
  ];

  const events = trace.events ?? [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const pl = ev.payload ?? {};
    const action = typeof pl.action === "string" ? pl.action : "";

    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = "";
    let comparisonFormula: string | null = null;
    let activeLineId: string | null = null;
    let isError = false;
    let p1Matched: number | null = null;
    let p2Matched: number | null = null;

    // Clear "new" highlight on older result nodes
    resultNodes = resultNodes.map((n) => ({ ...n, role: "normal" }));

    switch (ev.event_type) {
      case "COMPARE": {
        if (operation === "ADD" || operation === "SUBTRACT") {
          activeLineId = "match_exp";
          const exp = Number(pl.exp ?? 0);
          const idx1 = typeof pl.idx1 === "number" ? pl.idx1 : p1Cursor ?? 0;
          const idx2 = typeof pl.idx2 === "number" ? pl.idx2 : p2Cursor ?? 0;
          p1Cursor = idx1 < p1Initial.length ? idx1 : null;
          p2Cursor = idx2 < p2Initial.length ? idx2 : null;
          p1Matched = p1Cursor;
          p2Matched = p2Cursor;

          const c1 = typeof pl.c1 === "number" ? pl.c1 : p1Initial[idx1]?.coeff ?? 0;
          const c2 = typeof pl.c2 === "number" ? pl.c2 : p2Initial[idx2]?.coeff ?? 0;
          const combined =
            operation === "ADD"
              ? Number(pl.sum_coeff ?? c1 + c2)
              : Number(pl.diff_coeff ?? c1 - c2);

          if (combined !== 0) {
            activeLineId = operation === "ADD" ? "insert_sum" : "insert_diff";
            resultNodes = [
              ...resultNodes,
              {
                id: `res-${resultNodes.length}`,
                coeff: combined,
                exp,
                address: `0x${(0xc0 + resultNodes.length * 16).toString(16).toUpperCase()}`,
                role: "new",
              },
            ];
            stepLabel = `Combine Like Terms (x^${exp})`;
            comparisonFormula =
              operation === "ADD"
                ? `(${c1} + ${c2})x^${exp} = ${combined}x^${exp}`
                : `(${c1} - ${c2})x^${exp} = ${combined}x^${exp}`;
            explanation = `Exponents match at x^${exp}: computed ${combined}x^${exp}, allocated result node, and advanced both p1 and p2.`;
          } else {
            stepLabel = `Zero Sum Cancelled (x^${exp})`;
            comparisonFormula =
              operation === "ADD"
                ? `(${c1} + ${c2})x^${exp} = 0  →  omitted`
                : `(${c1} - ${c2})x^${exp} = 0  →  omitted`;
            explanation = `Exponents match at x^${exp}, but the coefficients cancel to 0! No node allocated; both pointers advance.`;
          }

          // Advance cursors for pointer summary preview
          const next1 = idx1 + 1 < p1Initial.length ? idx1 + 1 : null;
          const next2 = idx2 + 1 < p2Initial.length ? idx2 + 1 : null;
          p1Cursor = next1;
          p2Cursor = next2;
        } else if (operation === "MULTIPLY" && action === "emit_term") {
          activeLineId = "emit_term";
          const coeff = Number(pl.coeff ?? 0);
          const exp = Number(pl.exp ?? 0);
          resultNodes = [
            ...resultNodes,
            {
              id: `res-${resultNodes.length}`,
              coeff,
              exp,
              address: `0x${(0xc0 + resultNodes.length * 16).toString(16).toUpperCase()}`,
              role: "new",
            },
          ];
          stepLabel = `Emit Combined Term (${coeff}x^${exp})`;
          comparisonFormula = `accum[${exp}] = ${coeff}  →  ${formatTermText(coeff, exp, true)}`;
          explanation = `Degree scan found non-zero accumulated sum accum[${exp}] = ${coeff}; allocated result node.`;
        }
        break;
      }

      case "VISIT_NODE": {
        if (operation === "DISPLAY") {
          activeLineId = "visit";
          const idx = typeof ev.node_id === "string" && ev.node_id.startsWith("p1-")
            ? Number(ev.node_id.replace("p1-", ""))
            : null;
          p1Cursor = idx;
          if (typeof pl.coeff === "number" && typeof pl.exp === "number") {
            resultNodes = [
              ...resultNodes,
              {
                id: `res-${resultNodes.length}`,
                coeff: pl.coeff,
                exp: pl.exp,
                address: `0x${(0xc0 + resultNodes.length * 16).toString(16).toUpperCase()}`,
                role: "new",
              },
            ];
            stepLabel = `Traverse Term ${pl.coeff}x^${pl.exp}`;
            comparisonFormula = `node: [${pl.coeff} | ${pl.exp}]`;
            explanation = `Visited term node ${pl.coeff}x^${pl.exp} and followed its next pointer.`;
          } else {
            stepLabel = "Empty Polynomial (0)";
            explanation = "Polynomial has 0 non-zero nodes (head = NULL). Evaluates to 0.";
          }
        } else if (action === "take_p1") {
          activeLineId = "take_p1";
          const coeff = Number(pl.coeff ?? 0);
          const exp = Number(pl.exp ?? 0);
          const idx1 = typeof pl.idx1 === "number" ? pl.idx1 : p1Cursor ?? 0;
          const idx2 = typeof pl.idx2 === "number" ? pl.idx2 : p2Cursor;
          p1Matched = idx1;
          p2Cursor = idx2 !== null && idx2 < p2Initial.length ? idx2 : null;
          resultNodes = [
            ...resultNodes,
            {
              id: `res-${resultNodes.length}`,
              coeff,
              exp,
              address: `0x${(0xc0 + resultNodes.length * 16).toString(16).toUpperCase()}`,
              role: "new",
            },
          ];
          stepLabel = `Select Larger P(x) Term (x^${exp})`;
          comparisonFormula = `take P(x): ${coeff}x^${exp}`;
          explanation =
            p2Cursor !== null && p2Initial[p2Cursor]
              ? `P(x) exponent (${exp}) > Q(x) exponent (${p2Initial[p2Cursor].exp}), so copy ${coeff}x^${exp} and advance p1.`
              : `Q(x) is exhausted (p2 == NULL); copy remaining P(x) term ${coeff}x^${exp} and advance p1.`;
          p1Cursor = idx1 + 1 < p1Initial.length ? idx1 + 1 : null;
        } else if (action === "take_p2" || action === "take_p2_neg") {
          activeLineId = action === "take_p2_neg" ? "take_p2_neg" : "take_p2";
          const coeff = Number(pl.coeff ?? 0);
          const exp = Number(pl.exp ?? 0);
          const idx1 = typeof pl.idx1 === "number" ? pl.idx1 : p1Cursor;
          const idx2 = typeof pl.idx2 === "number" ? pl.idx2 : p2Cursor ?? 0;
          p1Cursor = idx1 !== null && idx1 < p1Initial.length ? idx1 : null;
          p2Matched = idx2;
          resultNodes = [
            ...resultNodes,
            {
              id: `res-${resultNodes.length}`,
              coeff,
              exp,
              address: `0x${(0xc0 + resultNodes.length * 16).toString(16).toUpperCase()}`,
              role: "new",
            },
          ];
          stepLabel =
            action === "take_p2_neg"
              ? `Negate & Copy Q(x) Term (${coeff}x^${exp})`
              : `Select Larger Q(x) Term (x^${exp})`;
          comparisonFormula =
            action === "take_p2_neg"
              ? `-(${pl.orig_coeff ?? -coeff}x^${exp}) = ${coeff}x^${exp}`
              : `take Q(x): ${coeff}x^${exp}`;
          explanation =
            action === "take_p2_neg"
              ? `Term exists only in Q(x) at x^${exp}: subtract by negating coefficient to ${coeff}x^${exp} and advance p2.`
              : `Q(x) has the larger/remaining exponent (${exp}); copy ${coeff}x^${exp} and advance p2.`;
          p2Cursor = idx2 + 1 < p2Initial.length ? idx2 + 1 : null;
        } else if (action === "mul_term") {
          activeLineId = "accum";
          const idx1 = typeof pl.idx1 === "number" ? pl.idx1 : 0;
          const idx2 = typeof pl.idx2 === "number" ? pl.idx2 : 0;
          p1Cursor = idx1;
          p2Cursor = idx2;
          p1Matched = idx1;
          p2Matched = idx2;
          const c1 = Number(pl.c1 ?? 0);
          const e1 = Number(pl.e1 ?? 0);
          const c2 = Number(pl.c2 ?? 0);
          const e2 = Number(pl.e2 ?? 0);
          const prodC = Number(pl.prod_coeff ?? c1 * c2);
          const prodE = Number(pl.prod_exp ?? e1 + e2);
          const accumC = Number(pl.accum_coeff ?? prodC);
          stepLabel = `Multiply (${c1}x^${e1}) × (${c2}x^${e2})`;
          comparisonFormula = `(${c1} × ${c2})x^(${e1} + ${e2}) = ${prodC}x^${prodE}   [accum[${prodE}] = ${accumC}]`;
          explanation = `Multiplied p1 term ${c1}x^${e1} by p2 term ${c2}x^${e2} -> ${prodC}x^${prodE}, accumulating into accum[${prodE}] = ${accumC}.`;
        }
        break;
      }

      case "OPERATION_ERROR": {
        isError = true;
        stepLabel = "Validation Blocked Operation";
        explanation = trace.validation.message || "Polynomial engine rejected operation.";
        comparisonFormula = "Error: exponent out of [0, 100] native multiply bounds";
        break;
      }

      case "OPERATION_COMPLETE": {
        activeLineId = "done";
        p1Cursor = null;
        p2Cursor = null;
        const finalTerms = (trace.final_state.terms ?? []).map((t, idx) => ({
          id: `res-final-${idx}`,
          coeff: t.coeff,
          exp: t.exp,
          address: `0x${(0xc0 + idx * 16).toString(16).toUpperCase()}`,
          role: "normal" as const,
        }));
        resultNodes = finalTerms;
        stepLabel = `${operation} Complete`;
        const expr = formatPolyExpression(finalTerms);
        comparisonFormula = `Result: ${expr}`;
        explanation =
          finalTerms.length === 0
            ? `Operation complete: all terms cancelled, leaving empty result polynomial (0).`
            : `Operation complete! Final linked list has ${finalTerms.length} non-zero term(s): ${expr}.`;
        break;
      }

      default:
        explanation = trace.validation.message || `Executed ${ev.event_type}`;
        break;
    }

    const resExpr = formatPolyExpression(resultNodes);
    const ptrParts: string[] = [];
    if (isBinary) {
      ptrParts.push(
        `p1 → ${p1Cursor !== null && p1Initial[p1Cursor] ? `${p1Initial[p1Cursor].coeff}x^${p1Initial[p1Cursor].exp}` : "NULL"}`,
      );
      ptrParts.push(
        `p2 → ${p2Cursor !== null && p2Initial[p2Cursor] ? `${p2Initial[p2Cursor].coeff}x^${p2Initial[p2Cursor].exp}` : "NULL"}`,
      );
    } else {
      ptrParts.push(
        `curr → ${p1Cursor !== null && p1Initial[p1Cursor] ? `${p1Initial[p1Cursor].coeff}x^${p1Initial[p1Cursor].exp}` : "NULL"}`,
      );
    }
    ptrParts.push(`result_size = ${resultNodes.length}`);

    frames.push({
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      comparisonFormula,
      pointerSummary: ptrParts.join("  •  "),
      operation,
      poly1Nodes: applyPointerHighlight(p1Initial, p1Cursor, p1Matched),
      poly2Nodes: isBinary ? applyPointerHighlight(p2Initial, p2Cursor, p2Matched) : [],
      resultNodes: cloneList(resultNodes),
      p1Index: p1Cursor,
      p2Index: p2Cursor,
      resultExpression: resExpr,
      activeLineId,
      isError,
    });
  }

  return frames;
}
