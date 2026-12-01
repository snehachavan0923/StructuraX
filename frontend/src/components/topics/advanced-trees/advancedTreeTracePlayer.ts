import type {
  BPlusLeafChainItem,
  ExecutionTrace,
  MultiWayNodeSnapshot,
  TraceEvent,
  TreeNodeSnapshot,
  TrieNodeSnapshot,
} from "../../../lib/api";
import type { AdvancedTreeImplMode } from "./advancedTreeData";

export type AdvVisualRole =
  | "comparing"
  | "allocated"
  | "visiting"
  | "traversed"
  | "rotating"
  | "splitting"
  | "merging"
  | "deleting";

export interface AdvancedTreeAnimationFrame {
  stepIndex: number;
  implMode: AdvancedTreeImplMode;
  order: number;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  activeNodeId: string | null;
  highlightIds: string[];
  roleById: Record<string, AdvVisualRole>;
  treeNodes: TreeNodeSnapshot[];
  beforeRotationNodes: TreeNodeSnapshot[] | null;
  rotationKind: string | null;
  multiNodes: MultiWayNodeSnapshot[];
  leafChain: BPlusLeafChainItem[];
  scanValues: number[];
  trieNodes: TrieNodeSnapshot[];
  words: string[];
  found: boolean | null;
  prefixMatch: boolean | null;
  inorderValues: number[];
  activeLineId: string;
  isNativeEngine: boolean;
}

function getImpl(trace: ExecutionTrace): AdvancedTreeImplMode {
  const impl = trace.final_state.impl ?? trace.initial_state.impl ?? "avl";
  if (impl === "btree" || impl === "bplus" || impl === "splay" || impl === "trie") {
    return impl;
  }
  return "avl";
}

function mapActiveLineId(
  implMode: AdvancedTreeImplMode,
  operation: string,
  eventType: string
): string {
  const op = operation.toUpperCase();
  if (implMode === "trie") {
    if (op.includes("DELETE")) {
      if (eventType === "UNMARK_END") return "unmark";
      if (eventType === "PRUNE_NODE") return "prune";
      return "done";
    }
    if (eventType === "ALLOCATE_CHAR") return "alloc";
    if (eventType === "MARK_END" || eventType === "VISIT_NODE") {
      return eventType === "MARK_END" ? "mark" : "visit";
    }
    return "done";
  }

  if (implMode === "splay") {
    if (op.includes("DELETE")) {
      if (eventType === "COMPARE") return "compare";
      if (eventType === "RELEASE_NODE") return "release";
      if (eventType.startsWith("ROTATE_")) return "zig";
      return "done";
    }
    if (eventType === "ROTATE_ZIG") return "zig";
    if (eventType === "ROTATE_ZIG_ZIG") return "zig_zig";
    if (eventType === "ROTATE_ZIG_ZAG") return "zig_zag";
    if (eventType === "COMPARE" || eventType === "ALLOCATE_NODE") return "compare";
    return "done";
  }

  if (implMode === "btree" || implMode === "bplus") {
    if (op.includes("RANGE_SCAN")) {
      if (eventType === "LEAF_LINK_STEP") return "leaf_step";
      if (eventType === "VISIT_NODE" || eventType === "COMPARE") return "visit";
      return "done";
    }
    if (op.includes("SEARCH")) {
      if (eventType === "COMPARE") return "compare";
      if (eventType === "VISIT_NODE") return "visit";
      return "done";
    }
    if (op.includes("DELETE")) {
      if (eventType === "REDISTRIBUTE") return "redistribute";
      if (eventType === "MERGE_NODES") return "merge";
      if (eventType === "RELEASE_NODE" || eventType === "COMPARE" || eventType === "VISIT_NODE") {
        return "release";
      }
      return "done";
    }
    if (eventType === "SPLIT_NODE" || eventType === "SPLIT_LEAF" || eventType === "SPLIT_INTERNAL") {
      return "split";
    }
    if (eventType === "ALLOCATE_NODE") return "alloc";
    if (eventType === "VISIT_NODE" || eventType === "COMPARE") return "visit";
    return "done";
  }

  // AVL default
  if (op.includes("SEARCH")) {
    if (eventType === "COMPARE") return "compare";
    if (eventType === "VISIT_NODE") return "visit";
    return "done";
  }
  if (op.includes("DELETE")) {
    if (eventType === "COMPARE") return "compare";
    if (eventType === "RELEASE_NODE") return "release";
    if (eventType === "UPDATE_BALANCE") return "update_bf";
    if (eventType.startsWith("ROTATE_")) return "rotate";
    return "done";
  }
  if (eventType === "COMPARE") return "compare";
  if (eventType === "ALLOCATE_NODE") return "alloc";
  if (eventType === "UPDATE_BALANCE") return "update_bf";
  if (eventType.startsWith("ROTATE_")) return "rotate";
  return "done";
}

function describeEvent(
  implMode: AdvancedTreeImplMode,
  ev: TraceEvent,
  trace: ExecutionTrace
): { label: string; explanation: string; role: AdvVisualRole } {
  const pl = ev.payload ?? {};
  const val = pl.value ?? pl.current ?? pl.pivot ?? pl.node ?? pl.promoted ?? pl.copied_up;
  switch (ev.event_type) {
    case "COMPARE":
      return {
        label: `Compare @ ${pl.current ?? ev.node_id ?? "node"}`,
        explanation:
          pl.target !== undefined
            ? `Comparing node key ${pl.current ?? "?"} against target ${pl.target} (${String(
                pl.comparison ?? ""
              )}).`
            : `Comparing key ${val ?? "?"} along tree path.`,
        role: "comparing",
      };
    case "ALLOCATE_NODE":
      return {
        label: `Allocate ${val ?? "node"}`,
        explanation:
          implMode === "avl"
            ? `Allocated new leaf node ${pl.value ?? "?"} (height=${pl.height ?? 1}, BF=${pl.bf ?? 0}).`
            : `Allocated/placed key ${val ?? "?"} in ${implMode.toUpperCase()} structure.`,
        role: "allocated",
      };
    case "UPDATE_BALANCE":
      return {
        label: `Update BF (${pl.value ?? ev.node_id})`,
        explanation: `Updated node ${pl.value ?? "?"}: height=${pl.height ?? "?"}, BF=${
          pl.bf ?? "?"
        } (height(left) - height(right)).`,
        role: "visiting",
      };
    case "ROTATE_LL":
      return {
        label: `LL Right Rotation @ ${pl.pivot ?? "?"}`,
        explanation: `BF = +2 Left-Left imbalance at ${pl.pivot ?? "?"}: executed Single Right Rotation to restore AVL balance.`,
        role: "rotating",
      };
    case "ROTATE_RR":
      return {
        label: `RR Left Rotation @ ${pl.pivot ?? "?"}`,
        explanation: `BF = -2 Right-Right imbalance at ${pl.pivot ?? "?"}: executed Single Left Rotation to restore AVL balance.`,
        role: "rotating",
      };
    case "ROTATE_LR":
      return {
        label: `LR Double Rotation @ ${pl.pivot ?? "?"}`,
        explanation: `Left-Right imbalance at ${pl.pivot ?? "?"}: rotated left child left, then rotated ${pl.pivot ?? "?"} right.`,
        role: "rotating",
      };
    case "ROTATE_RL":
      return {
        label: `RL Double Rotation @ ${pl.pivot ?? "?"}`,
        explanation: `Right-Left imbalance at ${pl.pivot ?? "?"}: rotated right child right, then rotated ${pl.pivot ?? "?"} left.`,
        role: "rotating",
      };
    case "ROTATE_ZIG":
      return {
        label: `Splay Zig @ ${pl.node ?? "?"}`,
        explanation: `Parent is root: applied single Zig (${String(pl.type ?? "")}) rotation to move ${
          pl.node ?? "target"
        } to root.`,
        role: "rotating",
      };
    case "ROTATE_ZIG_ZIG":
      return {
        label: `Splay Zig-Zig @ ${pl.node ?? "?"}`,
        explanation: `Linear chain via grandparent ${pl.grandparent ?? "?"}: applied Zig-Zig (${String(
          pl.type ?? ""
        )}) rotation toward root.`,
        role: "rotating",
      };
    case "ROTATE_ZIG_ZAG":
      return {
        label: `Splay Zig-Zag @ ${pl.node ?? "?"}`,
        explanation: `Mixed turn via grandparent ${pl.grandparent ?? "?"}: applied Zig-Zag (${String(
          pl.type ?? ""
        )}) double rotation toward root.`,
        role: "rotating",
      };
    case "SPLIT_NODE":
      return {
        label: `Split & Promote ${pl.promoted ?? "?"}`,
        explanation: `Full Order-${pl.order ?? 3} B-Tree node split: promoted median ${
          pl.promoted ?? "?"
        } up to parent, dividing keys into ${pl.left_id ?? "left"} and ${pl.right_id ?? "right"}.`,
        role: "splitting",
      };
    case "SPLIT_LEAF":
      return {
        label: `B+ Leaf Split (Copy ${pl.copied_up ?? "?"})`,
        explanation: `Overflowing B+ leaf split into ${pl.left_id ?? "left"} -> ${
          pl.right_id ?? "right"
        }; separator ${pl.copied_up ?? "?"} was COPIED up so leaves retain all keys.`,
        role: "splitting",
      };
    case "SPLIT_INTERNAL":
      return {
        label: `B+ Internal Split (Promote ${pl.promoted ?? "?"})`,
        explanation: `Internal B+ routing node overflowed and promoted routing separator ${
          pl.promoted ?? "?"
        } upward.`,
        role: "splitting",
      };
    case "REDISTRIBUTE":
      return {
        label: "Borrow / Redistribute Key",
        explanation: `Child underflow resolved by borrowing a sibling key through parent separator.`,
        role: "rotating",
      };
    case "MERGE_NODES":
      return {
        label: "Merge Underflowing Nodes",
        explanation: `Sibling could not spare a key — merged two children with parent separator.`,
        role: "merging",
      };
    case "LEAF_LINK_STEP":
      return {
        label: `Leaf Link Step -> [${String(pl.collected ?? "")}]`,
        explanation: `Followed B+ leaf->next pointer during range scan; emitted matched leaf keys.`,
        role: "traversed",
      };
    case "ALLOCATE_CHAR":
      return {
        label: `Allocate '${String(pl.char ?? "?")}'`,
        explanation: `Created new Trie edge & character node '${String(pl.char ?? "?")}'.`,
        role: "allocated",
      };
    case "MARK_END":
      return {
        label: `Mark End '${String(pl.word ?? "")}'`,
        explanation: `Set is_end = true on terminal character node for '${String(pl.word ?? "")}'.`,
        role: "traversed",
      };
    case "UNMARK_END":
      return {
        label: `Unmark End '${String(pl.word ?? "")}'`,
        explanation: `Cleared is_end = false for '${String(
          pl.word ?? ""
        )}' while keeping any shared child prefixes intact.`,
        role: "deleting",
      };
    case "PRUNE_NODE":
      return {
        label: `Prune Unused '${String(pl.char ?? "")}'`,
        explanation: `Bottom-up prune freed '${String(
          pl.char ?? ""
        )}' because !is_end and zero child links remained.`,
        role: "deleting",
      };
    case "RELEASE_NODE":
      return {
        label: `Delete Node ${pl.value ?? ev.node_id ?? ""}`,
        explanation: `Removed target key ${pl.value ?? ""} from the tree.`,
        role: "deleting",
      };
    case "VISIT_NODE":
      return {
        label: `Visit ${pl.char ? `'${String(pl.char)}'` : ev.node_id ?? "node"}`,
        explanation: pl.shared
          ? `Traversed existing shared Trie character '${String(pl.char ?? "")}'.`
          : `Visited ${ev.node_id ?? "node"} along search/traversal path.`,
        role: "visiting",
      };
    case "OPERATION_ERROR":
      return {
        label: "Operation Notice",
        explanation: trace.validation.message || `Error: ${String(pl.error ?? "invalid operation")}.`,
        role: "deleting",
      };
    case "OPERATION_COMPLETE":
    default:
      return {
        label: "Operation Complete",
        explanation:
          trace.validation.message || `${implMode.toUpperCase()} operation completed natively in C11.`,
        role: "traversed",
      };
  }
}

export function buildAdvancedTreeTraceFrames(
  trace: ExecutionTrace
): AdvancedTreeAnimationFrame[] {
  const implMode = getImpl(trace);
  const order = trace.final_state.order ?? trace.initial_state.order ?? 3;
  const initTree = trace.initial_state.tree_nodes ?? [];
  const finalTree = trace.final_state.tree_nodes ?? initTree;
  const beforeRot = trace.final_state.before_rotation_nodes ?? null;
  const rotationKind = trace.final_state.rotation ?? null;

  const initMulti = trace.initial_state.multi_nodes ?? [];
  const finalMulti = trace.final_state.multi_nodes ?? initMulti;
  const initLeaf = trace.initial_state.leaf_chain ?? [];
  const finalLeaf = trace.final_state.leaf_chain ?? initLeaf;
  const scanValues = trace.final_state.scan_values ?? [];

  const initTrie = trace.initial_state.trie_nodes ?? [];
  const finalTrie = trace.final_state.trie_nodes ?? initTrie;
  const initWords = trace.initial_state.words ?? [];
  const finalWords = trace.final_state.words ?? initWords;

  const events = trace.events ?? [];
  if (events.length === 0) {
    return [
      {
        stepIndex: 0,
        implMode,
        order,
        eventType: "OPERATION_COMPLETE",
        stepLabel: "Ready",
        explanation: trace.validation.message || `${implMode.toUpperCase()} state loaded from C11.`,
        pointerSummary: `impl = ${implMode.toUpperCase()} | size = ${trace.final_state.size}`,
        activeNodeId: null,
        highlightIds: [],
        roleById: {},
        treeNodes: finalTree,
        beforeRotationNodes: beforeRot,
        rotationKind,
        multiNodes: finalMulti,
        leafChain: finalLeaf,
        scanValues,
        trieNodes: finalTrie,
        words: finalWords,
        found: trace.final_state.found ?? null,
        prefixMatch: trace.final_state.prefix_match ?? null,
        inorderValues: trace.final_state.nodes ?? [],
        activeLineId: "done",
        isNativeEngine: true,
      },
    ];
  }

  let hasMutatedStructure = false;
  let hasRotated = false;
  let passedPreRotateUpdate = false;

  return events.map((ev, idx) => {
    if (
      ev.event_type === "ALLOCATE_NODE" ||
      ev.event_type === "RELEASE_NODE" ||
      ev.event_type === "SPLIT_NODE" ||
      ev.event_type === "SPLIT_LEAF" ||
      ev.event_type === "SPLIT_INTERNAL" ||
      ev.event_type === "REDISTRIBUTE" ||
      ev.event_type === "MERGE_NODES" ||
      ev.event_type === "ALLOCATE_CHAR" ||
      ev.event_type === "MARK_END" ||
      ev.event_type === "UNMARK_END" ||
      ev.event_type === "PRUNE_NODE" ||
      ev.event_type === "OPERATION_COMPLETE"
    ) {
      hasMutatedStructure = true;
    }
    if (ev.event_type.startsWith("ROTATE_")) {
      hasRotated = true;
    }
    if (ev.event_type === "UPDATE_BALANCE") {
      passedPreRotateUpdate = true;
    }

    const { label, explanation, role } = describeEvent(implMode, ev, trace);
    const activeId = ev.node_id ?? null;
    const roleById: Record<string, AdvVisualRole> = {};
    if (activeId) roleById[activeId] = role;

    // For AVL/Splay: before rotation fires, show pre-rotation tree if available
    let shownTreeNodes: TreeNodeSnapshot[];
    if (beforeRot && beforeRot.length > 0 && !hasRotated) {
      shownTreeNodes = hasMutatedStructure || passedPreRotateUpdate ? beforeRot : initTree;
    } else if (hasRotated || hasMutatedStructure || trace.operation.toUpperCase() === "CREATE") {
      shownTreeNodes = finalTree;
    } else {
      shownTreeNodes = initTree;
    }

    const showAfterMulti = hasMutatedStructure || ev.event_type === "OPERATION_COMPLETE";
    const shownMulti = showAfterMulti ? finalMulti : initMulti;
    const shownLeaf = showAfterMulti ? finalLeaf : initLeaf;
    const shownTrie = showAfterMulti ? finalTrie : initTrie;
    const shownWords = showAfterMulti ? finalWords : initWords;

    const ptrParts = [
      `impl=${implMode.toUpperCase()}${implMode === "btree" || implMode === "bplus" ? ` (Order ${order})` : ""}`,
      rotationKind && hasRotated ? `rotation=${rotationKind}` : null,
      ev.pointers?.root ? `root=${String(ev.pointers.root)}` : null,
      `steps=${ev.counters?.steps ?? idx + 1}`,
    ].filter(Boolean);

    return {
      stepIndex: idx,
      implMode,
      order,
      eventType: ev.event_type,
      stepLabel: label,
      explanation,
      pointerSummary: ptrParts.join(" | "),
      activeNodeId: activeId,
      highlightIds: activeId ? [activeId] : [],
      roleById,
      treeNodes: shownTreeNodes,
      beforeRotationNodes: beforeRot,
      rotationKind: hasRotated || ev.event_type === "OPERATION_COMPLETE" ? rotationKind : null,
      multiNodes: shownMulti,
      leafChain: shownLeaf,
      scanValues: ev.event_type === "OPERATION_COMPLETE" ? scanValues : [],
      trieNodes: shownTrie,
      words: shownWords,
      found:
        ev.event_type === "OPERATION_COMPLETE" ? trace.final_state.found ?? null : null,
      prefixMatch:
        ev.event_type === "OPERATION_COMPLETE" ? trace.final_state.prefix_match ?? null : null,
      inorderValues:
        hasMutatedStructure || ev.event_type === "OPERATION_COMPLETE"
          ? trace.final_state.nodes ?? []
          : trace.initial_state.nodes ?? [],
      activeLineId: mapActiveLineId(implMode, trace.operation, ev.event_type),
      isNativeEngine: true,
    };
  });
}
