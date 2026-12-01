import type { ExecutionTrace, TreeNodeSnapshot } from "../../../lib/api";

export type TreeVisualRole =
  | "normal"
  | "comparing"
  | "allocated"
  | "visiting"
  | "traversed"
  | "deleting"
  | "replaced";

export interface TreeAnimationFrame {
  stepIndex: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  nodes: TreeNodeSnapshot[];
  rootId: string | null;
  height: number;
  levels: number;
  activeNodeId: string | null;
  nodeRoles: Record<string, TreeVisualRole>;
  visitedSequence: number[];
  beforeInorder: number[];
  afterInorder: number[];
  found?: boolean;
  resultValue?: number | null;
  deleteCase?: "leaf" | "one_child" | "two_children";
  activeLineId?: string | null;
  isError?: boolean;
  isNativeEngine: true;
}

export function buildTreeTraceFrames(trace: ExecutionTrace): TreeAnimationFrame[] {
  const initTreeNodes = trace.initial_state.tree_nodes ?? [];
  const finalTreeNodes = trace.final_state.tree_nodes ?? initTreeNodes;
  const beforeInorder = trace.initial_state.inorder ?? [];
  const afterInorder = trace.final_state.inorder ?? beforeInorder;
  const initRoot = trace.initial_state.root ?? null;
  const finalRoot = trace.final_state.root ?? initRoot;
  const initHeight = trace.initial_state.height ?? -1;
  const finalHeight = trace.final_state.height ?? initHeight;
  const initLevels = trace.initial_state.levels ?? 0;
  const finalLevels = trace.final_state.levels ?? initLevels;

  const op = trace.operation.toUpperCase();

  let currentNodes = [...initTreeNodes];
  let currentRoot = initRoot;
  let currentHeight = initHeight;
  let currentLevels = initLevels;
  const traversedOrder: number[] = [];

  const frames: TreeAnimationFrame[] = [
    {
      stepIndex: 0,
      eventType: "INITIAL_STATE",
      stepLabel: "Initial BST State",
      explanation:
        initTreeNodes.length === 0
          ? "Starting with an empty Binary Search Tree (root = NULL, size = 0)."
          : `Starting BST (${initTreeNodes.length} nodes, height = ${initHeight}, inorder = [${beforeInorder.join(", ")}]).`,
      pointerSummary: `root -> ${initRoot ?? "NULL"} | size = ${initTreeNodes.length} | height = ${initHeight}`,
      nodes: currentNodes,
      rootId: currentRoot,
      height: currentHeight,
      levels: currentLevels,
      activeNodeId: null,
      nodeRoles: {},
      visitedSequence: [],
      beforeInorder,
      afterInorder,
      activeLineId: op === "CREATE" ? "init" : op === "DELETE" ? "compare" : "check_null",
      isNativeEngine: true,
    },
  ];

  const events = trace.events ?? [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const pl = ev.payload ?? {};
    const nodeRoles: Record<string, TreeVisualRole> = {};

    for (const v of traversedOrder) {
      nodeRoles[`node-${v}`] = "traversed";
    }

    let stepLabel = ev.event_type.replaceAll("_", " ");
    let explanation = trace.validation.message;
    let activeLineId: string | null = null;
    let isError = false;
    const activeNodeId = ev.node_id ?? null;

    switch (ev.event_type) {
      case "COMPARE": {
        if (activeNodeId) nodeRoles[activeNodeId] = "comparing";
        const cmp = String(pl.comparison ?? "compare");
        stepLabel = `Compare target ${pl.target ?? "?"} vs ${pl.current ?? "?"} (${cmp})`;
        explanation =
          cmp === "less"
            ? `${pl.target} < ${pl.current} -> descend into LEFT subtree.`
            : cmp === "greater"
              ? `${pl.target} > ${pl.current} -> descend into RIGHT subtree.`
              : `Exact key match (${pl.target} == ${pl.current})!`;
        activeLineId =
          op === "DELETE" ? "compare" : cmp === "equal" ? "compare" : "branch";
        break;
      }

      case "ALLOCATE_NODE": {
        currentNodes = [...finalTreeNodes];
        currentRoot = finalRoot;
        currentHeight = finalHeight;
        currentLevels = finalLevels;
        if (activeNodeId) nodeRoles[activeNodeId] = "allocated";
        stepLabel = `Allocate Node(${pl.value ?? ""})`;
        explanation =
          pl.side === "root"
            ? `Created node ${pl.value} as the new BST root.`
            : `Allocated node ${pl.value} as ${pl.side} child of ${pl.parent}.`;
        activeLineId = "alloc_link";
        break;
      }

      case "SET_CHILD": {
        currentNodes = [...finalTreeNodes];
        currentRoot = finalRoot;
        currentHeight = finalHeight;
        currentLevels = finalLevels;
        if (pl.promoted_child) {
          nodeRoles[`node-${pl.promoted_child}`] = "allocated";
          stepLabel = `Promote Single Child ${pl.promoted_child}`;
          explanation = `Promoted ${pl.side} child ${pl.promoted_child} in place of deleted node ${pl.deleted}.`;
          activeLineId = "one_child";
        } else {
          if (activeNodeId) nodeRoles[activeNodeId] = "allocated";
          stepLabel = `Link Child Pointer (${pl.side ?? "root"})`;
          explanation =
            pl.side === "root"
              ? `Set root = node-${pl.value}.`
              : `Attached node-${pl.parent}'s ${pl.side} pointer to node-${pl.value}.`;
          activeLineId = "alloc_link";
        }
        break;
      }

      case "VISIT_NODE": {
        if (activeNodeId) nodeRoles[activeNodeId] = "visiting";
        if (pl.found) {
          stepLabel = `Found Target Node (${activeNodeId})`;
          explanation = trace.validation.message;
          activeLineId = "found_node";
        } else if (pl.action === "find_successor" || pl.action === "successor_found") {
          stepLabel =
            pl.action === "successor_found"
              ? `Inorder Successor Found: ${pl.value}`
              : `Walk Left for Successor (${pl.value})`;
          explanation =
            pl.action === "successor_found"
              ? `Smallest key in right subtree is ${pl.value}.`
              : `Moving down left child from ${pl.value} to locate smallest key in right subtree.`;
          activeLineId = "find_succ";
        } else if (pl.direction === "go_left" || pl.direction === "visit_children") {
          stepLabel = `Descend Children of ${pl.value}`;
          explanation =
            pl.direction === "go_left"
              ? `Recursing into left subtree before visiting ${pl.value}.`
              : `Exploring children of ${pl.value} before emitting parent.`;
          activeLineId = op === "INORDER" ? "go_left" : "go_children";
        } else {
          stepLabel = "Inspect Empty Tree";
          explanation = "Tree root is NULL (empty).";
          activeLineId = "check_empty";
        }
        break;
      }

      case "REPLACE_VALUE": {
        currentNodes = [...finalTreeNodes];
        currentRoot = finalRoot;
        currentHeight = finalHeight;
        currentLevels = finalLevels;
        nodeRoles[`node-${pl.successor}`] = "replaced";
        stepLabel = `Replace ${pl.old_value} with Successor ${pl.successor}`;
        explanation = `Copied inorder successor ${pl.successor} into ${pl.old_value}'s position, then deleting duplicate ${pl.successor} from right subtree.`;
        activeLineId = "replace_val";
        break;
      }

      case "RELEASE_NODE": {
        currentNodes = [...finalTreeNodes];
        currentRoot = finalRoot;
        currentHeight = finalHeight;
        currentLevels = finalLevels;
        stepLabel = `free(node-${pl.freed_value}) [${pl.case}]`;
        explanation = `Freed memory of removed node ${pl.freed_value} (${pl.case} deletion).`;
        activeLineId = pl.case === "one_child" ? "one_child" : "leaf_case";
        break;
      }

      case "TRAVERSE_STEP": {
        const val = typeof pl.value === "number" ? pl.value : 0;
        if (!traversedOrder.includes(val)) traversedOrder.push(val);
        if (activeNodeId) nodeRoles[activeNodeId] = "visiting";
        stepLabel = `Visit #${pl.step_rank ?? traversedOrder.length}: ${val}`;
        explanation = `Emitted ${val} in ${String(pl.order ?? op).toUpperCase()} sequence -> [${traversedOrder.join(", ")}].`;
        activeLineId = "visit_step";
        break;
      }

      case "OPERATION_ERROR": {
        isError = true;
        stepLabel =
          pl.error === "duplicate_key"
            ? "Duplicate Key Rejected"
            : pl.error === "not_found"
              ? "Target Not Found"
              : "BST Operation Blocked";
        explanation = trace.validation.message;
        activeLineId = pl.error === "duplicate_key" ? "compare" : "check_null";
        break;
      }

      case "OPERATION_COMPLETE": {
        currentNodes = [...finalTreeNodes];
        currentRoot = finalRoot;
        currentHeight = finalHeight;
        currentLevels = finalLevels;
        if (activeNodeId && !traversedOrder.length) {
          nodeRoles[activeNodeId] = "allocated";
        }
        stepLabel = "Operation Complete";
        explanation = trace.validation.message;
        activeLineId = "done";
        break;
      }

      default:
        break;
    }

    frames.push({
      stepIndex: i + 1,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary: `root -> ${currentRoot ?? "NULL"} | nodes = ${currentNodes.length} | height = ${currentHeight}`,
      nodes: currentNodes,
      rootId: currentRoot,
      height: currentHeight,
      levels: currentLevels,
      activeNodeId,
      nodeRoles,
      visitedSequence: [...traversedOrder],
      beforeInorder,
      afterInorder,
      found: trace.final_state.found,
      resultValue: trace.final_state.result_value ?? null,
      deleteCase: trace.final_state.delete_case,
      activeLineId,
      isError,
      isNativeEngine: true,
    });
  }

  return frames;
}
