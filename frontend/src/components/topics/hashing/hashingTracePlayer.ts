import type { ExecutionTrace, HashBucketSnapshot, HashMetaSnapshot } from "../../../lib/api";
import type { HashImplMode } from "./hashingData";

export interface HashPipelineState {
  key: number | null;
  value: number | null;
  hash1: number | null;
  hash2: number | null;
  secondaryPrime: number | null;
  formula: string;
  finalIndex: number | null;
  phase: "ready" | "hash_fn" | "collision" | "probe" | "resolved" | "rehash" | "error";
}

export interface HashRehashMove {
  key: number;
  value: number;
  oldIndex: number;
  newIndex: number;
}

export interface HashingAnimationFrame {
  stepIndex: number;
  implMode: HashImplMode;
  operation: string;
  eventType: string;
  stepLabel: string;
  explanation: string;
  pointerSummary: string;
  capacity: number;
  size: number;
  tombstones: number;
  loadFactor: number;
  buckets: HashBucketSnapshot[];
  activeBucketIndex: number | null;
  collisionIndex: number | null;
  activeChainPos: number | null;
  probeSequence: number[];
  wrapped: boolean;
  pipeline: HashPipelineState;
  rehashMoves: HashRehashMove[];
  found: boolean | null;
  validationValid: boolean;
  activeLineId: string;
  isNativeEngine: boolean;
}

function getImpl(trace: ExecutionTrace): HashImplMode {
  const raw = trace.final_state.impl ?? trace.initial_state.impl ?? "linear_probing";
  if (
    raw === "chaining" ||
    raw === "linear_probing" ||
    raw === "quadratic_probing" ||
    raw === "double_hashing"
  ) {
    return raw;
  }
  return "linear_probing";
}

function mapActiveLineId(
  implMode: HashImplMode,
  operation: string,
  eventType: string
): string {
  const op = operation.toUpperCase();
  if (op === "REHASH") {
    if (eventType === "REHASH_MOVE") return "rehash_move";
    if (eventType === "OPERATION_COMPLETE") return "done";
    return "alloc_new";
  }
  if (op === "CREATE") {
    return eventType === "OPERATION_COMPLETE" ? "done" : "init";
  }
  if (implMode === "chaining") {
    if (eventType === "HASH_COMPUTE") return "hash";
    if (eventType === "COLLISION") return "collision";
    if (eventType === "VISIT_CHAIN_NODE") return "visit_chain";
    if (eventType === "ALLOCATE_CHAIN_NODE") return "alloc_chain";
    if (eventType === "UNLINK_CHAIN_NODE") return "unlink_chain";
    return "done";
  }
  if (eventType === "HASH_COMPUTE") return "hash";
  if (eventType === "COLLISION") return "collision";
  if (eventType === "PROBE_STEP") return "probe";
  if (eventType === "INSERT_SLOT") return "insert_slot";
  if (eventType === "MARK_TOMBSTONE") return "tombstone";
  return "done";
}

export function buildHashingTraceFrames(trace: ExecutionTrace): HashingAnimationFrame[] {
  const implMode = getImpl(trace);
  const initBuckets = trace.initial_state.buckets ?? [];
  const finalBuckets = trace.final_state.buckets ?? initBuckets;
  const initCap = trace.initial_state.capacity ?? finalBuckets.length ?? 7;
  const finalCap = trace.final_state.capacity ?? finalBuckets.length ?? initCap;
  const initSize = trace.initial_state.size ?? 0;
  const finalSize = trace.final_state.size ?? 0;
  const initTombs = trace.initial_state.tombstones ?? 0;
  const finalTombs = trace.final_state.tombstones ?? 0;
  const initLf = trace.initial_state.load_factor ?? (initCap > 0 ? initSize / initCap : 0);
  const finalLf = trace.final_state.load_factor ?? (finalCap > 0 ? finalSize / finalCap : 0);
  const meta: HashMetaSnapshot | undefined = trace.final_state.hash_meta;

  const events = trace.events ?? [];
  if (events.length === 0) {
    return [
      {
        stepIndex: 0,
        implMode,
        operation: trace.operation,
        eventType: "READY",
        stepLabel: "Ready",
        explanation: trace.validation.message || "Hash table initialized.",
        pointerSummary: `mode=${implMode} | cap=${finalCap} | size=${finalSize}`,
        capacity: finalCap,
        size: finalSize,
        tombstones: finalTombs,
        loadFactor: finalLf,
        buckets: finalBuckets,
        activeBucketIndex: null,
        collisionIndex: null,
        activeChainPos: null,
        probeSequence: [],
        wrapped: false,
        pipeline: {
          key: null,
          value: null,
          hash1: null,
          hash2: null,
          secondaryPrime: null,
          formula: `h(k) = ((k % ${finalCap}) + ${finalCap}) % ${finalCap}`,
          finalIndex: null,
          phase: "ready",
        },
        rehashMoves: [],
        found: trace.final_state.found ?? null,
        validationValid: trace.validation.valid,
        activeLineId: "done",
        isNativeEngine: true,
      },
    ];
  }

  let hasMutated = false;
  let runningKey: number | null = meta?.key ?? null;
  let runningVal: number | null = null;
  let runningH1: number | null = meta?.hash1 ?? null;
  let runningH2: number | null = meta?.hash2 ?? null;
  let runningR: number | null = meta?.secondary_prime ?? null;
  let runningFormula = meta?.formula ?? "";
  let runningProbes: number[] = [];
  let runningWrapped = false;
  const rehashMoves: HashRehashMove[] = [];

  return events.map((ev, idx) => {
    const pl = ev.payload ?? {};
    let activeIdx: number | null = null;
    let collisionIdx: number | null = null;
    let chainPos: number | null = null;
    let phase: HashPipelineState["phase"] = "hash_fn";
    let stepLabel = ev.event_type;
    let explanation = trace.validation.message || "Executing hashing step.";

    switch (ev.event_type) {
      case "HASH_COMPUTE":
        runningKey = typeof pl.key === "number" ? pl.key : runningKey;
        runningH1 = typeof pl.hash1 === "number" ? pl.hash1 : runningH1;
        runningH2 = typeof pl.hash2 === "number" ? pl.hash2 : 0;
        runningR = typeof pl.secondary_prime === "number" ? pl.secondary_prime : runningR;
        runningFormula = typeof pl.formula === "string" ? pl.formula : runningFormula;
        activeIdx = runningH1;
        phase = "hash_fn";
        stepLabel = `Hash h(${runningKey}) = ${runningH1}`;
        explanation = `Applied hash function: ${runningFormula}`;
        break;
      case "COLLISION":
        collisionIdx = typeof pl.index === "number" ? pl.index : runningH1;
        activeIdx = collisionIdx;
        phase = "collision";
        stepLabel = `Collision @ Slot ${collisionIdx}`;
        explanation = `Slot ${collisionIdx} is already occupied by key ${pl.occupied_key ?? "?"}! Resolving collision...`;
        break;
      case "PROBE_STEP": {
        const pIdx = typeof pl.index === "number" ? pl.index : 0;
        activeIdx = pIdx;
        if (!runningProbes.includes(pIdx)) runningProbes = [...runningProbes, pIdx];
        if (pl.wrapped) runningWrapped = true;
        phase = "probe";
        stepLabel = `Probe #${pl.probe_step ?? 0} -> Slot ${pIdx}`;
        explanation = `Inspected slot ${pIdx} (${String(pl.slot_state ?? "empty")})${
          pl.wrapped ? " [wrapped modulo capacity]" : ""
        }.`;
        break;
      }
      case "VISIT_CHAIN_NODE":
        activeIdx = typeof pl.bucket === "number" ? pl.bucket : runningH1;
        chainPos = typeof pl.chain_pos === "number" ? pl.chain_pos : 0;
        if (activeIdx !== null && !runningProbes.includes(activeIdx)) {
          runningProbes = [activeIdx];
        }
        phase = "probe";
        stepLabel = `Check Bucket ${activeIdx} Node[${chainPos}]`;
        explanation = `Comparing chain node key ${pl.key ?? "?"} against target ${pl.target ?? "?"}.`;
        break;
      case "ALLOCATE_CHAIN_NODE":
        hasMutated = true;
        activeIdx = typeof pl.bucket === "number" ? pl.bucket : runningH1;
        chainPos = typeof pl.chain_pos === "number" ? pl.chain_pos : 0;
        runningVal = typeof pl.value === "number" ? pl.value : runningVal;
        phase = "resolved";
        stepLabel = `Append Chain Node (${pl.key ?? "?"} | ${pl.value ?? "?"})`;
        explanation = `Allocated chain node (${pl.key ?? "?"}, ${pl.value ?? "?"}) into bucket ${activeIdx} position ${chainPos}.`;
        break;
      case "UNLINK_CHAIN_NODE":
        hasMutated = true;
        activeIdx = typeof pl.bucket === "number" ? pl.bucket : runningH1;
        chainPos = typeof pl.chain_pos === "number" ? pl.chain_pos : 0;
        phase = "resolved";
        stepLabel = `Unlink Node @ Bucket ${activeIdx}`;
        explanation = `Removed key ${pl.key ?? "?"} from bucket ${activeIdx} linked list and freed memory.`;
        break;
      case "INSERT_SLOT":
        hasMutated = true;
        activeIdx = typeof pl.index === "number" ? pl.index : 0;
        runningVal = typeof pl.value === "number" ? pl.value : runningVal;
        if (!runningProbes.includes(activeIdx)) runningProbes = [...runningProbes, activeIdx];
        phase = "resolved";
        stepLabel = `Insert Slot ${activeIdx}`;
        explanation = pl.from_tombstone
          ? `Recycled TOMBSTONE at slot ${activeIdx} to insert key ${pl.key ?? "?"} (val=${pl.value ?? "?"}).`
          : `Inserted key ${pl.key ?? "?"} (val=${pl.value ?? "?"}) at open slot ${activeIdx}.`;
        break;
      case "MARK_TOMBSTONE":
        hasMutated = true;
        activeIdx = typeof pl.index === "number" ? pl.index : 0;
        phase = "resolved";
        stepLabel = `Mark Tombstone @ Slot ${activeIdx}`;
        explanation = `Deleted key ${pl.deleted_key ?? "?"} at slot ${activeIdx} and marked TOMBSTONE so downstream probe chains remain reachable.`;
        break;
      case "REHASH_MOVE":
        hasMutated = true;
        activeIdx = typeof pl.new_index === "number" ? pl.new_index : 0;
        rehashMoves.push({
          key: Number(pl.key ?? 0),
          value: Number(pl.value ?? 0),
          oldIndex: Number(pl.old_index ?? 0),
          newIndex: Number(pl.new_index ?? 0),
        });
        phase = "rehash";
        stepLabel = `Rehash ${pl.key ?? "?"}: ${pl.old_index} -> ${pl.new_index}`;
        explanation = `Moved key ${pl.key ?? "?"} from old slot ${pl.old_index} to new slot ${pl.new_index} (% ${pl.new_capacity}).`;
        break;
      case "OPERATION_ERROR":
        phase = "error";
        stepLabel = "Validation Notice";
        explanation = trace.validation.message || `Error: ${String(pl.error ?? "invalid operation")}`;
        break;
      case "OPERATION_COMPLETE":
      default:
        hasMutated = true;
        activeIdx = meta?.final_index ?? activeIdx;
        phase = trace.validation.valid ? "resolved" : "error";
        stepLabel = "Operation Complete";
        explanation = trace.validation.message || `${trace.operation} finished.`;
        break;
    }

    const useFinal =
      hasMutated || trace.operation === "CREATE" || ev.event_type === "OPERATION_COMPLETE";
    const curBuckets = useFinal ? finalBuckets : initBuckets;
    const curCap = useFinal ? finalCap : initCap;
    const curSize = useFinal ? finalSize : initSize;
    const curTombs = useFinal ? finalTombs : initTombs;
    const curLf = useFinal ? finalLf : initLf;

    const ptrParts = [
      `mode=${implMode}`,
      runningH1 !== null ? `h1=${runningH1}` : null,
      runningH2 && implMode === "double_hashing" ? `h2=${runningH2}` : null,
      `cap=${curCap}`,
      `alpha=${curLf.toFixed(2)}`,
      `steps=${ev.counters?.steps ?? idx + 1}`,
    ].filter(Boolean);

    return {
      stepIndex: idx,
      implMode,
      operation: trace.operation,
      eventType: ev.event_type,
      stepLabel,
      explanation,
      pointerSummary: ptrParts.join(" | "),
      capacity: curCap,
      size: curSize,
      tombstones: curTombs,
      loadFactor: curLf,
      buckets: curBuckets,
      activeBucketIndex: activeIdx,
      collisionIndex: collisionIdx,
      activeChainPos: chainPos,
      probeSequence: [...runningProbes],
      wrapped: runningWrapped,
      pipeline: {
        key: runningKey,
        value: runningVal,
        hash1: runningH1,
        hash2: runningH2,
        secondaryPrime: runningR,
        formula: runningFormula || `h(k) = ((k % ${curCap}) + ${curCap}) % ${curCap}`,
        finalIndex: useFinal ? meta?.final_index ?? null : null,
        phase,
      },
      rehashMoves: [...rehashMoves],
      found:
        ev.event_type === "OPERATION_COMPLETE" ? trace.final_state.found ?? null : null,
      validationValid: trace.validation.valid,
      activeLineId: mapActiveLineId(implMode, trace.operation, ev.event_type),
      isNativeEngine: true,
    };
  });
}
