import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HashingStudio } from "../components/topics/hashing/HashingStudio";
import { buildHashingTraceFrames } from "../components/topics/hashing/hashingTracePlayer";
import { HashingVisualizer } from "../components/topics/hashing/HashingVisualizer";
import { useProgressStore } from "../stores/progress-store";
import type { ExecutionTrace } from "../lib/api";

describe("Hashing Trace Player & Bucket Visualizer", () => {
  it("builds Separate Chaining collision frames with hash pipeline & linked bucket chains", () => {
    const trace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "hash-chaining-INSERT-4",
      operation: "INSERT",
      initial_state: {
        impl: "chaining",
        capacity: 7,
        size: 1,
        tombstones: 0,
        load_factor: 0.14,
        buckets: [
          { index: 0, state: "occupied", key: 7, value: 70, chain: [{ key: 7, value: 70 }] },
          { index: 1, state: "empty", key: null, value: null, chain: [] },
        ],
      },
      final_state: {
        impl: "chaining",
        capacity: 7,
        size: 2,
        tombstones: 0,
        load_factor: 0.29,
        hash_meta: {
          key: 14,
          hash1: 0,
          hash2: 0,
          secondary_prime: 5,
          final_index: 0,
          probe_sequence: [0],
          collisions: 1,
          wrapped: false,
          formula: "h(14) = 14 % 7 = 0",
        },
        buckets: [
          {
            index: 0,
            state: "occupied",
            key: 7,
            value: 70,
            chain: [
              { key: 7, value: 70 },
              { key: 14, value: 140 },
            ],
          },
          { index: 1, state: "empty", key: null, value: null, chain: [] },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "HASH_COMPUTE",
          node_id: "slot-0",
          payload: { key: 14, hash1: 0, formula: "h(14) = 14 % 7 = 0" },
          pointers: {},
          counters: { visits: 0, allocations: 0, steps: 1 },
        },
        {
          step: 2,
          event_type: "COLLISION",
          node_id: "slot-0",
          payload: { key: 14, index: 0, occupied_key: 7, probe_step: 0 },
          pointers: {},
          counters: { visits: 0, allocations: 0, steps: 2 },
        },
        {
          step: 3,
          event_type: "ALLOCATE_CHAIN_NODE",
          node_id: "chain-0-1",
          payload: { bucket: 0, key: 14, value: 140, chain_pos: 1 },
          pointers: {},
          counters: { visits: 1, allocations: 1, steps: 3 },
        },
      ],
      validation: { valid: true, message: "Collision resolved via chain" },
      counters: { visits: 1, allocations: 1, steps: 3 },
    };

    const frames = buildHashingTraceFrames(trace);
    expect(frames.length).toBe(3);
    expect(frames[0].activeLineId).toBe("hash");
    expect(frames[1].activeLineId).toBe("collision");
    expect(frames[2].activeLineId).toBe("alloc_chain");

    render(<HashingVisualizer frame={frames[2]} />);
    expect(screen.getByTestId("hash-pipeline")).toBeDefined();
    expect(screen.getByTestId("hash-chaining-buckets")).toBeDefined();
    expect(screen.getAllByText(/140/).length).toBeGreaterThan(0);
  });

  it("renders Open Addressing tombstone slots, wraparound badge, and rehash move banner", () => {
    const openTrace: ExecutionTrace = {
      schema_version: "1.0.0",
      operation_id: "hash-linear_probing-REHASH-2",
      operation: "REHASH",
      initial_state: { impl: "linear_probing", capacity: 5, size: 1, tombstones: 1, buckets: [] },
      final_state: {
        impl: "linear_probing",
        capacity: 11,
        size: 1,
        tombstones: 0,
        load_factor: 0.09,
        buckets: [
          { index: 0, state: "tombstone", key: null, value: null, chain: [] },
          { index: 1, state: "occupied", key: 5, value: 50, chain: [] },
        ],
      },
      events: [
        {
          step: 1,
          event_type: "REHASH_MOVE",
          node_id: "slot-5",
          payload: { key: 5, value: 50, old_index: 0, new_index: 5, new_capacity: 11 },
          pointers: {},
          counters: { visits: 0, allocations: 1, steps: 1 },
        },
        {
          step: 2,
          event_type: "OPERATION_COMPLETE",
          node_id: null,
          payload: {},
          pointers: {},
          counters: { visits: 0, allocations: 1, steps: 2 },
        },
      ],
      validation: { valid: true, message: "Rehashed 5 -> 11" },
      counters: { visits: 0, allocations: 1, steps: 2 },
    };

    const frames = buildHashingTraceFrames(openTrace);
    expect(frames[0].activeLineId).toBe("rehash_move");
    render(<HashingVisualizer frame={frames[1]} />);
    expect(screen.getByTestId("hash-rehash-banner")).toBeDefined();
    expect(screen.getByTestId("hash-open-slots")).toBeDefined();
    expect(screen.getByText(/TOMBSTONE/)).toBeDefined();
  });
});

describe("HashingStudio UI", () => {
  beforeEach(() => {
    useProgressStore.getState().resetTopicProgress("hash-tables");
  });

  it("renders Concept lessons, Try It technique switcher, and offline AI Tutor", () => {
    render(
      <MemoryRouter>
        <HashingStudio
          topicId="hash-tables"
          topicTitle="Hashing"
          categoryTitle="Hashing"
          topicPath="/learn/hashing"
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Stage 01: Learn Hashing Concepts/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /03 Try It Yourself/i }));
    expect(screen.getByText(/Stage 03: Interactive Hash Table Sandbox/i)).toBeDefined();
    expect(screen.getByRole("button", { name: "Double Hashing" })).toBeDefined();
    expect(screen.getByRole("button", { name: /Resize & Rehash/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /07 AI Tutor/i }));
    expect(screen.getByText(/Live Gemini \/ LLM API calls are not connected yet/i)).toBeDefined();
  });
});
