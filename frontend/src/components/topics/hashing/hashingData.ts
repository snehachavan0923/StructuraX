import { HashOperationType } from "../../../lib/api";

export type HashImplMode =
  | "chaining"
  | "linear_probing"
  | "quadratic_probing"
  | "double_hashing";

export interface HashingConceptLesson {
  id: string;
  title: string;
  badge: string;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  codeHighlight: string;
}

export const HASH_CONCEPT_LESSONS: HashingConceptLesson[] = [
  {
    id: "hash-functions-index",
    title: "1. Hash Tables, Hash Functions & Index Mapping",
    badge: "Hash Function • O(1)",
    summary:
      "A Hash Table stores key-value pairs in an indexed bucket array of size `capacity`, using a hash function `h(key) = ((key % capacity) + capacity) % capacity` to map arbitrary keys into `[0..capacity - 1]` for average O(1) lookup.",
    analogy:
      "Like organizing lockers numbered 0 to 6 using the remainder of your badge ID divided by 7: you jump straight to locker `ID % 7` without scanning every locker in the hallway.",
    keyTakeaways: [
      "Primary index formula: `h(key) = ((key % cap) + cap) % cap` ensures non-negative array indices even for negative keys.",
      "Average Insert, Search, and Delete run in O(1) time when load factor stays low and keys distribute evenly.",
      "Prime table capacities (`5, 7, 11, 13, 19`) reduce regular multiples aligning into the same bucket.",
      "A collision happens whenever two distinct keys hash to the exact same initial bucket index (e.g., `7 % 7 == 0` and `14 % 7 == 0`).",
    ],
    codeHighlight: "int idx = ((key % capacity) + capacity) % capacity;",
  },
  {
    id: "separate-chaining",
    title: "2. Open Hashing / Separate Chaining (Linked Lists)",
    badge: "Separate Chaining",
    summary:
      "Separate Chaining lets each bucket index `buckets[idx]` hold a singly linked list of entries that hash to `idx`. Colliding keys simply append to that bucket's chain instead of probing other table slots.",
    analogy:
      "Imagine hanging a vertical folder hook at locker #0: if keys 7, 14, and 21 all map to slot 0, they clip together as `[7] -> [14] -> [21] -> NULL` without overflowing neighboring lockers.",
    keyTakeaways: [
      "Insert checks the bucket's chain for duplicate keys, then allocates and links a new node.",
      "Search hashes once to `idx`, then traverses only `buckets[idx]`'s short linked list.",
      "Delete unlinks the matching node (updating `buckets[idx]` if it was head) and calls `free()` cleanly.",
      "Separate Chaining never runs out of fixed slots when `size > capacity` (load factor can exceed 1.0), though long chains slow lookups.",
    ],
    codeHighlight: "buckets[idx] -> [k1|v1] -> [k2|v2] -> NULL // No tombstones needed!",
  },
  {
    id: "open-addressing-linear-quad",
    title: "3. Open Addressing: Linear & Quadratic Probing",
    badge: "Linear vs Quadratic",
    summary:
      "Closed Hashing (Open Addressing) stores all entries directly inside the table array. On collision at `h1`, Linear Probing steps `+1` (`(h1 + i) % cap`) while Quadratic Probing leaps `+i^2` (`(h1 + i*i) % cap`) wrapping around `% capacity`.",
    analogy:
      "If your reserved parking spot #4 is taken: Linear Probing checks #5, wraps around to #0, #1... while Quadratic Probing hops farther (`+1, +4, +9` spots away) to avoid forming dense bumper-to-bumper blocks.",
    keyTakeaways: [
      "Linear Probing `(h1 + i) % cap`: simple and cache-friendly, but creates long contiguous occupied runs (primary clustering).",
      "Quadratic Probing `(h1 + i^2) % cap`: reduces primary clustering by widening step distances.",
      "Wraparound uses `% capacity` whenever `h1 + offset >= capacity`, looping cleanly back to slot `0`.",
      "Both require `load_factor <= 1.0`; inserting into a completely full table returns Table Full error.",
    ],
    codeHighlight: "Linear: (h1 + i) % cap  |  Quadratic: (h1 + i * i) % cap",
  },
  {
    id: "double-hashing-tombstones",
    title: "4. Double Hashing & Tombstone Deletion",
    badge: "Double Hashing • Tombstones",
    summary:
      "Double Hashing uses a second hash `h2(key) = R - (|key| % R)` (with prime `R < cap`) so colliding keys probe with unique stride `(h1 + i * h2) % cap`. Deleting in open addressing marks `TOMBSTONE` rather than `EMPTY` so downstream search probes never stop early!",
    analogy:
      "A `TOMBSTONE` is like a 'Detour Ahead' cone at an empty stall: drivers searching for a car parked farther down keep following the detour, while new parkers can reuse the spot.",
    keyTakeaways: [
      "Secondary hash `h2(k) = R - (|k| % R)` stays strictly in `[1..R]`, never returning 0 and visiting every slot for prime `capacity`.",
      "Marking a deleted open-address slot as `EMPTY` breaks Search for keys placed past it during earlier collisions!",
      "Search skips `TOMBSTONE` and stops ONLY on a true `EMPTY` slot (or full sweep); Insert recycles the first seen `TOMBSTONE` after finishing duplicate check.",
      "Many tombstones degrade search speed because probes must still step past them until a Rehash clears them.",
    ],
    codeHighlight: "h2 = R - (|k| % R);  if (slot[i] == TOMBSTONE) keepProbing(); // STOP only on EMPTY",
  },
  {
    id: "load-factor-rehashing",
    title: "5. Load Factor, Resizing & Boundary Edge Cases",
    badge: "Load Factor • Rehash",
    summary:
      "Load factor `alpha = size / capacity` measures table fullness. As `alpha` rises (e.g., `>= 0.70` in open addressing), collisions spike; Resizing allocates a larger prime capacity and rehashes every live key modulo `newCap`, clearing tombstones.",
    analogy:
      "When a 5-shelf library hits 80% capacity and books spill onto wrong shelves, moving to an 11-shelf bookcase and re-indexing every book by `ID % 11` restores instant lookup.",
    keyTakeaways: [
      "Load Factor `alpha = size / capacity` (e.g., 4 items in capacity 7 -> `alpha = 0.57`).",
      "You CANNOT just copy old indices into a larger table — keys MUST be rehashed via `key % newCapacity`!",
      "Rehashing discards accumulated `TOMBSTONE` slots cleanly (`tombstones = 0`).",
      "Edge cases guarded by C11 engine: duplicate keys rejected, missing keys reported cleanly, full table overflow blocked.",
    ],
    codeHighlight: "newCap = nextPrime(oldCap); for (entry in oldTable) insertNew(entry.key % newCap);",
  },
];

export interface HashingAnimationPreset {
  id: string;
  label: string;
  shortDesc: string;
  implMode: HashImplMode;
  capacity: number;
  operation: number;
  serializedState: string;
  key: number;
  value: number;
  opKey: string;
}

export const HASH_ANIMATION_PRESETS: HashingAnimationPreset[] = [
  {
    id: "hash-chaining-collision",
    label: "1. Chaining: Collision Insert (14)",
    shortDesc:
      "Key 14 hashes to 14 % 7 = 0, collides with 7 at bucket 0, walks chain checking duplicates, and appends [14 | 140].",
    implMode: "chaining",
    capacity: 7,
    operation: HashOperationType.INSERT,
    serializedState: "M=0;C=7;B=0~7:70|2~9:90",
    key: 14,
    value: 140,
    opKey: "chaining_1",
  },
  {
    id: "hash-chaining-delete",
    label: "2. Chaining: Unlink Head (7)",
    shortDesc:
      "Deletes key 7 from bucket 0 chain [7 -> 14], rewiring bucket[0] head directly to [14 | 140].",
    implMode: "chaining",
    capacity: 7,
    operation: HashOperationType.DELETE,
    serializedState: "M=0;C=7;B=0~7:70+14:140|2~9:90",
    key: 7,
    value: 0,
    opKey: "chaining_3",
  },
  {
    id: "hash-linear-wrap",
    label: "3. Linear Probing: Wraparound (14)",
    shortDesc:
      "Cap=5: key 14 maps to 4 (occupied by 9), wraps around % 5 to slot 0 (occupied by 5), lands cleanly at slot 1.",
    implMode: "linear_probing",
    capacity: 5,
    operation: HashOperationType.INSERT,
    serializedState: "M=1;C=5;S=O:5:50,E,E,E,O:9:90",
    key: 14,
    value: 140,
    opKey: "linear_1",
  },
  {
    id: "hash-quadratic-probe",
    label: "4. Quadratic Probing: +i^2 (14)",
    shortDesc:
      "Cap=7: key 14 maps to 0 (occupied), probes 0 + 1^2 = 1 (occupied), then leaps to 0 + 2^2 = 4.",
    implMode: "quadratic_probing",
    capacity: 7,
    operation: HashOperationType.INSERT,
    serializedState: "M=2;C=7;S=O:7:70,O:1:10,E,E,E,E,E",
    key: 14,
    value: 140,
    opKey: "quadratic_1",
  },
  {
    id: "hash-double-hashing",
    label: "5. Double Hashing: h2 Step (10)",
    shortDesc:
      "Cap=7, R=5: key 10 maps to h1=3 (occupied), computes h2=5-(10%5)=5, probes (3+5)%7 = 1.",
    implMode: "double_hashing",
    capacity: 7,
    operation: HashOperationType.INSERT,
    serializedState: "M=3;C=7;S=E,E,E,O:3:30,E,E,E",
    key: 10,
    value: 100,
    opKey: "double_1",
  },
  {
    id: "hash-tombstone-search",
    label: "6. Open Search Past Tombstone (14)",
    shortDesc:
      "Slot 4 holds TOMBSTONE and slot 0 is occupied; Search for 14 probes 4(T) -> 0(O:5) -> 1(O:14 FOUND)!",
    implMode: "linear_probing",
    capacity: 5,
    operation: HashOperationType.SEARCH,
    serializedState: "M=1;C=5;S=O:5:50,O:14:140,E,E,T",
    key: 14,
    value: 0,
    opKey: "open_2",
  },
  {
    id: "hash-resize-rehash",
    label: "7. Resize & Rehash (Cap 5 -> 11)",
    shortDesc:
      "Expands capacity 5 -> 11, purges tombstones, and rehashes live keys (5, 7) to their new mod-11 indices.",
    implMode: "linear_probing",
    capacity: 5,
    operation: HashOperationType.REHASH,
    serializedState: "M=1;C=5;S=O:5:50,T,O:7:70,E,E",
    key: 0,
    value: 0,
    opKey: "rehash",
  },
];

export interface HashingPredictScenario {
  id: string;
  title: string;
  category: string;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
}

export const HASH_PREDICT_SCENARIOS: HashingPredictScenario[] = [
  {
    id: "pred_hash_linear_wrap",
    title: "Scenario 1: Linear Probing Wraparound",
    category: "Linear Probing",
    setup: "Capacity = 5. Slot 4 holds key 9; slots 0..3 are EMPTY. Next operation: INSERT key 14.",
    question: "Where does key 14 land after colliding at 14 % 5 = 4?",
    options: [
      { id: "opt_hash_wrap_to_0", label: "Wraps around (4 + 1) % 5 = 0 and inserts into slot 0" },
      { id: "opt_hash_overflow_err", label: "Fails immediately with IndexOutOfBounds at index 5" },
      { id: "opt_hash_overwrite_4", label: "Overwrites key 9 in slot 4" },
    ],
  },
  {
    id: "pred_hash_quadratic_probe",
    title: "Scenario 2: Quadratic Probing Offset Jump",
    category: "Quadratic Probing",
    setup: "Capacity = 7. Slots 0 and 1 are OCCUPIED; slot 4 is EMPTY. Next operation: INSERT key 14 (h1 = 0).",
    question: "Which slot does Quadratic Probing `(h1 + i^2) % 7` select?",
    options: [
      { id: "opt_hash_quad_slot_2", label: "Slot 2 (step +2 linear)" },
      {
        id: "opt_hash_quad_slot_4",
        label: "Probes 0 -> 1 -> (0 + 2^2) % 7 = 4 and inserts into slot 4",
      },
      { id: "opt_hash_quad_slot_6", label: "Slot 6" },
    ],
  },
  {
    id: "pred_hash_double_step",
    title: "Scenario 3: Double Hashing Probe Stride",
    category: "Double Hashing",
    setup: "Capacity = 7, R = 5. Slot 3 is OCCUPIED. Insert key 10 (`h1 = 10 % 7 = 3`, `h2 = 5 - (10 % 5) = 5`).",
    question: "Where does Double Hashing probe immediately after colliding at slot 3?",
    options: [
      { id: "opt_hash_double_slot_4", label: "Slot 4 (adding fixed step +1)" },
      {
        id: "opt_hash_double_slot_1",
        label: "Computes (3 + 5) % 7 = 1 and probes slot 1",
      },
      { id: "opt_hash_double_slot_0", label: "Slot 0" },
    ],
  },
  {
    id: "pred_hash_tombstone_search",
    title: "Scenario 4: Searching Past a Tombstone",
    category: "Open Addressing • Tombstone",
    setup: "Linear Probing Cap = 5: [O:5, TOMBSTONE, O:15, EMPTY, EMPTY]. Key 15 was probed past slot 1 before slot 1 was deleted.",
    question: "What happens when searching for key 15 (`15 % 5 = 0`)?",
    options: [
      { id: "opt_hash_stop_at_tombstone", label: "Stops at TOMBSTONE slot 1 and returns Not Found" },
      {
        id: "opt_hash_skip_tombstone",
        label: "Skips TOMBSTONE at slot 1 and continues probing to find 15 at slot 2",
      },
      { id: "opt_hash_rehash_on_search", label: "Triggers full table resize during search" },
    ],
  },
  {
    id: "pred_hash_chaining_delete",
    title: "Scenario 5: Separate Chaining Head Deletion",
    category: "Separate Chaining",
    setup: "Bucket 0 holds chain `7 -> 14 -> NULL`. Next operation: DELETE key 7.",
    question: "What happens to node 14 after deleting node 7?",
    options: [
      { id: "opt_hash_wipe_bucket_0", label: "Entire bucket 0 chain resets to NULL, losing 14" },
      { id: "opt_hash_mark_tombstone_chain", label: "Bucket 0 converts into an open-addressing tombstone" },
      {
        id: "opt_hash_unlink_head_14",
        label: "Unlinks head 7, frees it, and updates buckets[0] head cleanly to 14 -> NULL",
      },
    ],
  },
];

export interface HashingDebugChallenge {
  id: string;
  title: string;
  category: string;
  symptom: string;
  buggyCode: string;
  options: { action: string; label: string }[];
}

export const HASH_DEBUG_CHALLENGES: HashingDebugChallenge[] = [
  {
    id: "debug_hash_missing_modulo_wrap",
    title: "Bug 1: Negative Key / Missing Modulo Wraparound",
    category: "Hash Indexing Bug",
    symptom:
      "Inserting key -3 computes `-3 % 7 = -3` in C, indexing `slots[-3]` out of bounds!",
    buggyCode: `int hash_idx(int key, int cap) {
  // BUG: negative remainder in C & no wraparound mod!
  return key % cap;
}`,
    options: [
      {
        action: "use_positive_mod_capacity",
        label: "Return ((key % cap) + cap) % cap for non-negative indices inside [0..cap-1]",
      },
      { action: "clamp_negative_to_zero", label: "Map all negative keys straight to slot 0" },
    ],
  },
  {
    id: "debug_hash_delete_sets_empty",
    title: "Bug 2: Open-Address Delete Sets Slot to EMPTY Instead of TOMBSTONE",
    category: "Tombstone Deletion Bug",
    symptom:
      "After deleting key 10 at slot 1, Search for colliding key 17 at slot 2 suddenly stops at slot 1 and reports Not Found!",
    buggyCode: `void open_delete(int idx) {
  // BUG: breaks every downstream probe chain!
  slots[idx].state = SLOT_EMPTY;
  size--;
}`,
    options: [
      {
        action: "mark_tombstone_instead",
        label: "Set slots[idx].state = SLOT_TOMBSTONE (size--, tombstones++) so probe chains stay intact",
      },
      { action: "shift_only_zero", label: "Leave slots[idx].state = SLOT_OCCUPIED" },
    ],
  },
  {
    id: "debug_hash_search_stops_tombstone",
    title: "Bug 3: Search Halts Early on TOMBSTONE Slot",
    category: "Probe Termination Bug",
    symptom:
      "Search exits loop whenever `state != SLOT_OCCUPIED`, returning false misses whenever a TOMBSTONE sits between `h1` and the target key.",
    buggyCode: `int open_search(int key) {
  for (int i = 0; i < cap; i++) {
    int idx = probe(h1, i);
    // BUG: stops on TOMBSTONE instead of EMPTY only!
    if (slots[idx].state != SLOT_OCCUPIED) return -1;
    if (slots[idx].key == key) return idx;
  }
}`,
    options: [
      {
        action: "continue_past_tombstone",
        label: "Stop ONLY on SLOT_EMPTY; continue probing when hitting SLOT_TOMBSTONE",
      },
      { action: "skip_probe_modulo", label: "Check only index h1 without probing" },
    ],
  },
  {
    id: "debug_hash_double_h2_zero",
    title: "Bug 4: Double Hashing Step h2(k) Can Become 0",
    category: "Double Hashing Bug",
    symptom:
      "Using `h2 = key % R` computes `h2(10) = 10 % 5 = 0`, trapping probe index at slot 3 forever `(3 + i*0) % 7`!",
    buggyCode: `int h2(int key, int R) {
  // BUG: multiples of R yield step = 0!
  return abs(key) % R;
}`,
    options: [
      {
        action: "h2_prime_minus_mod",
        label: "Use h2 = R - (abs(key) % R) so secondary step always lies in [1..R]",
      },
      { action: "use_constant_step_zero", label: "Force h2 to 0 on multiples of R" },
    ],
  },
  {
    id: "debug_hash_chain_lose_head",
    title: "Bug 5: Deleting Chain Head Loses Rest of Bucket List",
    category: "Separate Chaining Bug",
    symptom:
      "Deleting the first node in bucket 0 calls `buckets[idx] = NULL` instead of `cur->next`, dropping every subsequent key in that chain!",
    buggyCode: `void chain_delete(int idx, node *cur, node *prev) {
  if (prev) prev->next = cur->next;
  // BUG: drops rest of chain if cur is head!
  else buckets[idx] = NULL;
  free(cur);
}`,
    options: [
      {
        action: "update_bucket_head_or_prev",
        label: "Set buckets[idx] = cur->next when prev == NULL before freeing cur",
      },
      { action: "skip_free_cur", label: "Do not update buckets[idx] at all" },
    ],
  },
];

export interface HashingQuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

export const HASH_QUIZ_QUESTIONS: HashingQuizQuestion[] = [
  {
    id: "q1",
    question: "How does a modulo hash function map integer keys safely into a table of size `cap`?",
    options: [
      { id: "q1_opt_a", label: "key * cap directly without modulo" },
      { id: "q1_opt_b", label: "Always hashes every key to index 0" },
      {
        id: "q1_opt_c",
        label: "((key % cap) + cap) % cap compresses keys cleanly into non-negative indices [0..cap-1]",
      },
    ],
  },
  {
    id: "q2",
    question: "How does Open Hashing (Separate Chaining) resolve two keys hashing to the same bucket index?",
    options: [
      {
        id: "q2_opt_a",
        label: "Stores colliding entries together in a per-bucket linked list (`buckets[idx]` chain)",
      },
      { id: "q2_opt_b", label: "Searches linearly across adjacent array slots" },
      { id: "q2_opt_c", label: "Marks previous keys as tombstones" },
    ],
  },
  {
    id: "q3",
    question: "What clustering problem affects Linear Probing (`(h1 + i) % cap`) as load factor rises?",
    options: [
      { id: "q3_opt_a", label: "Pointer leak across linked buckets" },
      {
        id: "q3_opt_b",
        label: "Primary clustering: long contiguous blocks of occupied slots grow and lengthen probes",
      },
      { id: "q3_opt_c", label: "Infinite stack recursion" },
    ],
  },
  {
    id: "q4",
    question: "Why does Double Hashing use `h2(k) = R - (|k| % R)` (for prime `R < cap`)?",
    options: [
      {
        id: "q4_opt_a",
        label: "Guarantees non-zero key-specific step sizes in [1..R], avoiding both 0-step loops and clustering",
      },
      { id: "q4_opt_b", label: "Allows h2(k) == 0 so colliding keys stay in slot h1" },
      { id: "q4_opt_c", label: "Eliminates needing a primary hash h1" },
    ],
  },
  {
    id: "q5",
    question: "Why must Open Addressing mark deleted slots as `TOMBSTONE` instead of `EMPTY`?",
    options: [
      { id: "q5_opt_a", label: "To double the table's capacity immediately on every delete" },
      { id: "q5_opt_b", label: "To prevent duplicate keys from ever being stored anywhere" },
      {
        id: "q5_opt_c",
        label: "So Search keeps probing past deleted slots instead of falsely stopping at a premature EMPTY hole",
      },
    ],
  },
  {
    id: "q6",
    question: "What happens during Resize & Rehash when load factor `alpha = size / capacity` grows too high?",
    options: [
      { id: "q6_opt_a", label: "Old bucket indices are copied verbatim to the same slots in a bigger array" },
      {
        id: "q6_opt_b",
        label: "Allocates larger prime capacity, clears tombstones, and recomputes `key % newCapacity` for every entry",
      },
      { id: "q6_opt_c", label: "Drops half the occupied keys to lower load factor" },
    ],
  },
];

export function getCuratedHashTutorReply(prompt: string): {
  answer: string;
  keyRule: string;
} {
  const q = prompt.toLowerCase();
  if (q.includes("chain")) {
    return {
      answer:
        "Separate Chaining (Open Hashing) attaches a linked list to every bucket index. Colliding keys link into `buckets[idx]` without touching other slots, and deletion simply unlinks and frees the target node.",
      keyRule: "Separate Chaining handles alpha > 1.0 gracefully via per-bucket linked lists.",
    };
  }
  if (q.includes("linear") || q.includes("quadratic") || q.includes("cluster")) {
    return {
      answer:
        "Linear Probing tries `h1, (h1+1)%cap, (h1+2)%cap...` which causes primary clustering as contiguous occupied runs merge together. Quadratic Probing tries `(h1 + i^2) % cap`, spreading probes out in increasing jumps (+1, +4, +9).",
      keyRule: "Linear: +i (primary clustering) | Quadratic: +i^2 (spreads collisions).",
    };
  }
  if (q.includes("double")) {
    return {
      answer:
        "Double Hashing computes a second key-dependent step `h2(k) = R - (|k| % R)` (with prime `R < capacity`), probing `(h1 + i * h2) % capacity`. Because `h2(k)` is in `[1..R]` and `capacity` is prime, probe sequences never stall at 0 and separate colliding keys.",
      keyRule: "h2(k) = R - (|k| % R) is NEVER 0 and breaks secondary clustering.",
    };
  }
  if (q.includes("tombstone") || q.includes("delete")) {
    return {
      answer:
        "In Open Addressing, erasing a key directly back to EMPTY breaks future searches for any key placed later along that probe chain. Marking `TOMBSTONE` tells Search to keep probing while letting Insert recycle the slot.",
      keyRule: "Search stops ONLY on EMPTY (not TOMBSTONE); Insert reuses first seen TOMBSTONE.",
    };
  }
  if (q.includes("load") || q.includes("rehash") || q.includes("resize")) {
    return {
      answer:
        "Load factor `alpha = size / capacity` measures crowding. Rehashing allocates a larger prime capacity, discards accumulated tombstones, and reinserts every live key using its new `key % newCapacity` index.",
      keyRule: "Never copy raw indices on resize — re-hash every key modulo newCapacity!",
    };
  }
  return {
    answer:
      "Topic 12 covers Hash Functions (`((key % cap) + cap) % cap`), Collision Resolution via Separate Chaining vs. Open Addressing (Linear Probing, Quadratic Probing, Double Hashing), TOMBSTONE deletion, Load Factor (`size / capacity`), and Resizing/Rehashing.",
    keyRule: "Every hash calculation, collision, probe step, tombstone, and rehash runs natively in C11.",
  };
}
