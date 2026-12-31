import axios from "axios";

export type AccessTokenProvider = () => Promise<string | null>;
export type UnauthorizedHandler = (status: number, detail?: string) => void;

let accessTokenProvider: AccessTokenProvider | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerAccessTokenProvider(provider: AccessTokenProvider | null): void {
  accessTokenProvider = provider;
}

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export interface ComponentHealth {
  status: string;
  detail?: string;
  version?: string;
}

export interface HealthResponse {
  status: string;
  api: string;
  database: ComponentHealth;
  engine: ComponentHealth;
  checked_at: string;
}

export const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? "/api/v1" : "http://127.0.0.1:8011/api/v1"),
  headers: {
    Accept: "application/json",
  },
  timeout: 35000,
});

apiClient.interceptors.request.use(async (config) => {
  if (accessTokenProvider) {
    const token = await accessTokenProvider();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401 || status === 403) {
      const detail =
        axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
          ? error.response.data.detail
          : undefined;
      unauthorizedHandler?.(status, detail);
    }
    return Promise.reject(error);
  },
);

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await apiClient.get<HealthResponse>("/health");
  return response.data;
}

export interface TraceEvent {
  step: number;
  event_type: string;
  node_id: string | null;
  payload: Record<string, unknown>;
  pointers: Record<string, unknown>;
  counters: Record<string, number>;
}

export interface TreeNodeSnapshot {
  id: string;
  value: number;
  left_id: string | null;
  right_id: string | null;
  parent_id: string | null;
  depth: number;
  array_index: number;
  degree: number;
  height?: number;
  balance_factor?: number;
}

export interface MultiWayNodeSnapshot {
  id: string;
  keys: number[];
  child_ids: string[];
  next_id: string | null;
  is_leaf: boolean;
  depth: number;
  index_in_level: number;
}

export interface BPlusLeafChainItem {
  id: string;
  keys: number[];
  next_id: string | null;
}

export interface TrieNodeSnapshot {
  id: string;
  label: string;
  parent_id: string | null;
  is_end: boolean;
  depth: number;
}

export interface GraphVertexSnapshot {
  id: string;
  index: number;
  label: string;
  in_degree: number;
  out_degree: number;
  degree: number;
  component: number;
  dist: number | null;
  pred: number | null;
}

export interface GraphEdgeSnapshot {
  id: string;
  from: number;
  to: number;
  weight: number;
}

export interface GraphAdjMatrix {
  labels: number[];
  rows: (number | null)[][];
}

export interface GraphAdjListEntry {
  vertex: number;
  neighbors: { to: number; weight: number }[];
}

export interface HashBucketSnapshot {
  index: number;
  state: "empty" | "occupied" | "tombstone";
  key: number | null;
  value: number | null;
  chain: { key: number; value: number }[];
}

export interface HashMetaSnapshot {
  key: number;
  hash1: number;
  hash2: number;
  secondary_prime: number;
  final_index: number;
  probe_sequence: number[];
  collisions: number;
  wrapped: boolean;
  formula: string;
}

export interface ExecutionTrace {
  schema_version: "1.0.0";
  operation_id: string;
  operation: string;
  initial_state: {
    size: number;
    nodes?: number[];
    priorities?: number[];
    slots?: (number | null)[];
    head?: string | null;
    tail?: string | null;
    root?: string | null;
    height?: number;
    levels?: number;
    preorder?: number[];
    inorder?: number[];
    postorder?: number[];
    levelorder?: number[];
    traversal_order?: number[];
    tree_nodes?: TreeNodeSnapshot[];
    found?: boolean;
    delete_case?: "leaf" | "one_child" | "two_children";
    sorted_from?: number;
    serialized?: string;
    order?: number;
    rotation?: string;
    before_rotation_nodes?: TreeNodeSnapshot[];
    multi_nodes?: MultiWayNodeSnapshot[];
    leaf_chain?: BPlusLeafChainItem[];
    scan_values?: number[];
    words?: string[];
    trie_nodes?: TrieNodeSnapshot[];
    prefix_match?: boolean;
    edge_count?: number;
    directed?: boolean;
    weighted?: boolean;
    vertices?: GraphVertexSnapshot[];
    edges?: GraphEdgeSnapshot[];
    adj_matrix?: GraphAdjMatrix;
    adj_list?: GraphAdjListEntry[];
    has_cycle?: boolean;
    cycle_path?: number[];
    component_count?: number;
    components?: number[][];
    source?: number;
    distances?: Record<string, number | null>;
    predecessors?: Record<string, number | null>;
    tombstones?: number;
    load_factor?: number;
    hash_meta?: HashMetaSnapshot;
    buckets?: HashBucketSnapshot[];
    is_circular?: boolean;
    terms?: { coeff: number; exp: number }[];
    expression?: string;
    capacity?: number;
    top_index?: number;
    front_index?: number;
    rear_index?: number;
    impl?:
    | "array"
    | "linear_array"
    | "linked_list"
    | "circular"
    | "deque"
    | "priority"
    | "max_heap"
    | "min_heap"
    | "avl"
    | "btree"
    | "bplus"
    | "splay"
    | "trie"
    | "graph"
    | "chaining"
    | "linear_probing"
    | "quadratic_probing"
    | "double_hashing";
    is_empty?: boolean;
    is_full?: boolean;
    result_value?: number;
    total_minutes?: number;
    ops_count?: number;
    array?: number[];
    tree_array?: number[];
    result_minutes?: number;
    query_range?: [number, number];
  };
  final_state: {
    size: number;
    nodes?: number[];
    priorities?: number[];
    slots?: (number | null)[];
    head?: string | null;
    tail?: string | null;
    root?: string | null;
    height?: number;
    levels?: number;
    preorder?: number[];
    inorder?: number[];
    postorder?: number[];
    levelorder?: number[];
    traversal_order?: number[];
    tree_nodes?: TreeNodeSnapshot[];
    found?: boolean;
    delete_case?: "leaf" | "one_child" | "two_children";
    sorted_from?: number;
    serialized?: string;
    order?: number;
    rotation?: string;
    before_rotation_nodes?: TreeNodeSnapshot[];
    multi_nodes?: MultiWayNodeSnapshot[];
    leaf_chain?: BPlusLeafChainItem[];
    scan_values?: number[];
    words?: string[];
    trie_nodes?: TrieNodeSnapshot[];
    prefix_match?: boolean;
    edge_count?: number;
    directed?: boolean;
    weighted?: boolean;
    vertices?: GraphVertexSnapshot[];
    edges?: GraphEdgeSnapshot[];
    adj_matrix?: GraphAdjMatrix;
    adj_list?: GraphAdjListEntry[];
    has_cycle?: boolean;
    cycle_path?: number[];
    component_count?: number;
    components?: number[][];
    source?: number;
    distances?: Record<string, number | null>;
    predecessors?: Record<string, number | null>;
    tombstones?: number;
    load_factor?: number;
    hash_meta?: HashMetaSnapshot;
    buckets?: HashBucketSnapshot[];
    is_circular?: boolean;
    terms?: { coeff: number; exp: number }[];
    expression?: string;
    capacity?: number;
    top_index?: number;
    front_index?: number;
    rear_index?: number;
    impl?:
    | "array"
    | "linear_array"
    | "linked_list"
    | "circular"
    | "deque"
    | "priority"
    | "max_heap"
    | "min_heap"
    | "avl"
    | "btree"
    | "bplus"
    | "splay"
    | "trie"
    | "graph"
    | "chaining"
    | "linear_probing"
    | "quadratic_probing"
    | "double_hashing";
    is_empty?: boolean;
    is_full?: boolean;
    result_value?: number;
    total_minutes?: number;
    ops_count?: number;
    array?: number[];
    tree_array?: number[];
    result_minutes?: number;
    query_range?: [number, number];
  };
  events: TraceEvent[];
  validation: {
    valid: boolean;
    message: string;
  };
  counters: {
    visits: number;
    allocations: number;
    steps: number;
  };
}

export const SllOperationType = {
  CREATE: 0,
  INSERT_FRONT: 1,
  INSERT_BACK: 2,
  INSERT_AT: 3,
  DELETE_FRONT: 4,
  DELETE_BACK: 5,
  DELETE_AT: 6,
  SEARCH: 7,
  TRAVERSE: 8,
  DISPLAY: 9,
  REVERSE_ITERATIVE: 10,
  REVERSE_RECURSIVE: 11,
  MERGE: 12,
} as const;
export type SllOperationType = (typeof SllOperationType)[keyof typeof SllOperationType];

export const DllOperationType = {
  CREATE: 0,
  INSERT_FRONT: 1,
  INSERT_BACK: 2,
  INSERT_AT: 3,
  INSERT_BEFORE: 4,
  INSERT_AFTER: 5,
  DELETE_FRONT: 6,
  DELETE_BACK: 7,
  DELETE_AT: 8,
  DELETE_VALUE: 9,
  TRAVERSE_FORWARD: 10,
  TRAVERSE_BACKWARD: 11,
  SEARCH: 12,
  DISPLAY: 13,
  REVERSE: 14,
  MERGE: 15,
} as const;
export type DllOperationType = (typeof DllOperationType)[keyof typeof DllOperationType];

export const CllOperationType = {
  CREATE: 0,
  INSERT_FRONT: 1,
  INSERT_BACK: 2,
  INSERT_AT: 3,
  DELETE_FRONT: 4,
  DELETE_BACK: 5,
  DELETE_AT: 6,
  SEARCH: 7,
  TRAVERSE: 8,
  DISPLAY: 9,
  REVERSE: 10,
  MERGE: 11,
} as const;
export type CllOperationType = (typeof CllOperationType)[keyof typeof CllOperationType];

export interface PolyTermInput {
  coefficient: number;
  exponent: number;
}

export const PolyOperationType = {
  CREATE: 0,
  DISPLAY: 1,
  ADD: 2,
  SUBTRACT: 3,
  MULTIPLY: 4,
} as const;
export type PolyOperationType = (typeof PolyOperationType)[keyof typeof PolyOperationType];

export const StackOperationType = {
  CREATE: 0,
  PUSH: 1,
  POP: 2,
  PEEK: 3,
  IS_EMPTY: 4,
  IS_FULL: 5,
  DISPLAY: 6,
} as const;
export type StackOperationType = (typeof StackOperationType)[keyof typeof StackOperationType];

export const QueueOperationType = {
  CREATE: 0,
  ENQUEUE: 1,
  DEQUEUE: 2,
  PEEK_FRONT: 3,
  PEEK_REAR: 4,
  IS_EMPTY: 5,
  IS_FULL: 6,
  DISPLAY: 7,
  INSERT_FRONT: 8,
  DELETE_REAR: 9,
} as const;
export type QueueOperationType = (typeof QueueOperationType)[keyof typeof QueueOperationType];

export const TreeOperationType = {
  CREATE: 0,
  INSERT: 1,
  SEARCH: 2,
  DELETE: 3,
  PREORDER: 4,
  INORDER: 5,
  POSTORDER: 6,
  LEVELORDER: 7,
} as const;
export type TreeOperationType = (typeof TreeOperationType)[keyof typeof TreeOperationType];

export const HeapOperationType = {
  CREATE: 0,
  INSERT: 1,
  EXTRACT: 2,
  PEEK: 3,
  BUILD: 4,
  HEAPSORT: 5,
  DISPLAY: 6,
} as const;
export type HeapOperationType = (typeof HeapOperationType)[keyof typeof HeapOperationType];

export const AdvancedTreeOperationType = {
  CREATE: 0,
  INSERT: 1,
  SEARCH: 2,
  DELETE: 3,
  PREFIX_SEARCH: 4,
  RANGE_SCAN: 5,
} as const;
export type AdvancedTreeOperationType =
  (typeof AdvancedTreeOperationType)[keyof typeof AdvancedTreeOperationType];

export const GraphOperationType = {
  CREATE: 0,
  ADD_VERTEX: 1,
  REMOVE_VERTEX: 2,
  ADD_EDGE: 3,
  REMOVE_EDGE: 4,
  BFS: 5,
  DFS: 6,
  CYCLE_DETECT: 7,
  CONNECTED_COMPONENTS: 8,
  DIJKSTRA: 9,
} as const;
export type GraphOperationType =
  (typeof GraphOperationType)[keyof typeof GraphOperationType];

export const HashOperationType = {
  CREATE: 0,
  INSERT: 1,
  SEARCH: 2,
  DELETE: 3,
  REHASH: 4,
} as const;
export type HashOperationType =
  (typeof HashOperationType)[keyof typeof HashOperationType];

export interface ExecutionRunParams {
  topic?: string;
  operation: number;
  current_list?: number[];
  initial_priorities?: number[];
  initial_words?: string;
  serialized_state?: string;
  value?: number;
  key?: number;
  position?: number;
  target_value?: number;
  directed?: boolean;
  weighted?: boolean;
  vertex_u?: number;
  vertex_v?: number;
  source_vertex?: number;
  target_vertex?: number;
  weight?: number;
  impl_mode?:
  | "array"
  | "linear_array"
  | "linked_list"
  | "circular"
  | "deque"
  | "priority"
  | "max"
  | "min"
  | "max_heap"
  | "min_heap"
  | "avl"
  | "btree"
  | "bplus"
  | "splay"
  | "trie"
  | "chaining"
  | "linear_probing"
  | "quadratic_probing"
  | "double_hashing";
  capacity?: number;
  order?: number;
  front_index?: number;
  rear_index?: number;
  priority?: number;
  word?: string;
  coeffs1?: number[];
  exps1?: number[];
  coeffs2?: number[];
  exps2?: number[];
  poly1_terms?: PolyTermInput[];
  poly2_terms?: PolyTermInput[];
}

export async function runExecution(params: ExecutionRunParams): Promise<ExecutionTrace> {
  const coeffs1 = params.coeffs1 ?? params.poly1_terms?.map((t) => t.coefficient) ?? [];
  const exps1 = params.exps1 ?? params.poly1_terms?.map((t) => t.exponent) ?? [];
  const coeffs2 = params.coeffs2 ?? params.poly2_terms?.map((t) => t.coefficient) ?? [];
  const exps2 = params.exps2 ?? params.poly2_terms?.map((t) => t.exponent) ?? [];

  const response = await apiClient.post<ExecutionTrace>("/execution/run", {
    topic: params.topic ?? "singly_linked_list",
    operation: params.operation,
    current_list: params.current_list ?? [],
    initial_priorities: params.initial_priorities ?? [],
    initial_words: params.initial_words ?? "",
    serialized_state: params.serialized_state ?? "",
    value: params.value ?? 0,
    key: params.key,
    position: params.position ?? 0,
    target_value: params.target_value ?? 0,
    directed: params.directed ?? false,
    weighted: params.weighted ?? false,
    vertex_u: params.vertex_u,
    vertex_v: params.vertex_v,
    source_vertex: params.source_vertex,
    target_vertex: params.target_vertex,
    weight: params.weight ?? 1,
    impl_mode: params.impl_mode ?? "array",
    capacity: params.capacity ?? 5,
    order: params.order ?? 3,
    front_index: params.front_index ?? 0,
    rear_index: params.rear_index ?? -1,
    priority: params.priority ?? 1,
    word: params.word ?? "",
    coeffs1,
    exps1,
    coeffs2,
    exps2,
  });
  return response.data;
}

export async function checkPrediction(
  scenarioId: string,
  optionId: string,
  topic: string = "singly_linked_list"
): Promise<{
  is_correct: boolean;
  explanation: string;
  expected_event_type: string;
}> {
  const response = await apiClient.post("/execution/predict/check", {
    topic,
    scenario_id: scenarioId,
    selected_option_id: optionId,
  });
  return response.data;
}

export async function checkDebugging(
  challengeId: string,
  action: string,
  topic: string = "singly_linked_list"
): Promise<{
  resolved: boolean;
  message: string;
  fixed_state: number[];
}> {
  const response = await apiClient.post("/execution/debug/check", {
    topic,
    challenge_id: challengeId,
    action,
  });
  return response.data;
}

export async function submitQuiz(
  answers: Record<string, string>,
  topic: string = "singly_linked_list"
): Promise<{
  score: number;
  total: number;
  passed: boolean;
  results: Record<string, boolean>;
  explanations: Record<string, string>;
}> {
  const response = await apiClient.post("/execution/quiz/submit", {
    topic,
    answers,
  });
  return response.data;
}

export interface StudentProfileResponse {
  id: number;
  student_uuid: string;
  role: string;
  account_status: string;
  auth0_sub: string;
  email: string | null;
  email_verified: boolean;
  name: string | null;
  picture: string | null;
  last_login_at: string;
  created_at: string;
  updated_at: string;
}

export interface StudentProfileSyncPayload {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export interface RemoteTopicProgressItem {
  topic_id: string;
  completed_stages: string[];
  topic_details: Record<string, unknown>;
  concepts_viewed: boolean;
  operations_explored: string[];
  interactive_attempts: number;
  predictions_answered: number;
  debugging_completed: number;
  quiz_score: number;
  quiz_total: number;
  updated_at: string;
}

export interface ProgressSnapshotResponse {
  student_id: number;
  last_visited_topic: { id: string; title: string; path: string } | null;
  recent_activity: Array<{
    id: string;
    topicId: string;
    topicTitle: string;
    stageTitle: string;
    timestamp: string;
  }>;
  saved_topics: string[];
  topics: Record<string, RemoteTopicProgressItem>;
}

export interface ExecutionLogItem {
  id: number;
  topic_id: string;
  operation: string;
  input_state: Record<string, unknown>;
  output_state: Record<string, unknown>;
  event_count: number;
  is_valid: boolean;
  created_at: string;
}

export async function fetchCurrentStudent(): Promise<StudentProfileResponse> {
  const response = await apiClient.get<StudentProfileResponse>("/auth/me");
  return response.data;
}

export async function syncCurrentStudentProfile(
  payload: StudentProfileSyncPayload,
): Promise<StudentProfileResponse> {
  const response = await apiClient.put<StudentProfileResponse>("/auth/me", payload);
  return response.data;
}

export async function fetchMyProgress(): Promise<ProgressSnapshotResponse> {
  const response = await apiClient.get<ProgressSnapshotResponse>("/progress");
  return response.data;
}

export async function saveMyLearningState(payload: {
  last_visited_topic: { id: string; title: string; path: string } | null;
  recent_activity: Array<{
    id: string;
    topicId: string;
    topicTitle: string;
    stageTitle: string;
    timestamp: string;
  }>;
  saved_topics: string[];
}): Promise<ProgressSnapshotResponse> {
  const response = await apiClient.put<ProgressSnapshotResponse>("/progress/state", payload);
  return response.data;
}

export async function upsertMyTopicProgress(
  topicId: string,
  payload: {
    completed_stages: string[];
    topic_details: Record<string, unknown>;
  },
): Promise<RemoteTopicProgressItem> {
  const response = await apiClient.put<RemoteTopicProgressItem>(
    `/progress/topics/${encodeURIComponent(topicId)}`,
    payload,
  );
  return response.data;
}

export async function resetMyTopicProgress(topicId: string): Promise<void> {
  await apiClient.delete(`/progress/topics/${encodeURIComponent(topicId)}`);
}

export async function fetchMyExecutions(): Promise<ExecutionLogItem[]> {
  const response = await apiClient.get<ExecutionLogItem[]>("/progress/executions");
  return response.data;
}

export interface BookmarkItem {
  id: string;
  topic_id: string;
  created_at: string;
}

export interface ActivityItem {
  id: string;
  activity_type: string;
  topic_id: string | null;
  description: string;
  stage_or_operation: string | null;
  timestamp: string;
}

export async function fetchMyBookmarks(): Promise<BookmarkItem[]> {
  const response = await apiClient.get<BookmarkItem[]>("/progress/bookmarks");
  return response.data;
}

export async function saveMyBookmark(topicId: string): Promise<BookmarkItem> {
  const response = await apiClient.put<BookmarkItem>(
    `/progress/bookmarks/${encodeURIComponent(topicId)}`,
  );
  return response.data;
}

export async function removeMyBookmark(topicId: string): Promise<void> {
  await apiClient.delete(`/progress/bookmarks/${encodeURIComponent(topicId)}`);
}

export async function fetchMyActivities(): Promise<ActivityItem[]> {
  const response = await apiClient.get<ActivityItem[]>("/progress/activities");
  return response.data;
}

export async function createMyActivity(payload: {
  activity_type: string;
  topic_id?: string;
  description: string;
  stage_or_operation?: string;
}): Promise<ActivityItem> {
  const response = await apiClient.post<ActivityItem>("/progress/activities", payload);
  return response.data;
}

export interface TutorHistoryMessage {
  role: "student" | "tutor";
  content: string;
}

export interface TutorChatRequest {
  question: string;
  topic_id: string;
  learning_stage: string;
  selected_operation?: string | null;
  execution_context?: Record<string, unknown> | null;
  history: TutorHistoryMessage[];
}

export interface TutorChatResponse {
  answer: string;
  provider: "live_gemini" | "curated_offline";
  model: string | null;
  fallback_reason: string | null;
}

export interface StudyHourRecordItem {
  id: number;
  study_date: string;
  duration_minutes: number;
  automatic_minutes: number;
  manual_minutes: number;
  source: "automatic" | "manual" | "mixed";
  hours_decimal: number;
  updated_at: string;
}

export interface TodayStudySummaryItem {
  study_date: string;
  automatic_minutes: number;
  manual_minutes: number;
  combined_minutes: number;
}

export interface StudySessionItem {
  id: string;
  topic_id: string | null;
  topic_title: string | null;
  status: "studying" | "paused" | "idle" | "ended";
  started_at: string;
  last_activity_at: string;
  ended_at: string | null;
  accumulated_seconds: number;
  duration_minutes: number;
  study_date: string;
  source: "automatic";
}

export interface StudyChartPointItem {
  study_date: string;
  label: string;
  duration_minutes: number;
  hours_decimal: number;
}

export interface MostProductiveDayItem {
  study_date: string;
  duration_minutes: number;
  hours_decimal: number;
}

export interface StudyHoursSummaryItem {
  period: "week" | "month";
  total_minutes: number;
  total_hours: number;
  daily_average_minutes: number;
  daily_average_hours: number;
  recorded_days: number;
  most_productive_day: MostProductiveDayItem | null;
  study_streak_days: number;
  all_time_minutes: number;
  segment_tree_array_size: number;
}

export interface StudyHoursDashboardResponse {
  records: StudyHourRecordItem[];
  chart_series: StudyChartPointItem[];
  summary: StudyHoursSummaryItem;
  today_summary: TodayStudySummaryItem;
  session_history: StudySessionItem[];
}

export interface StudySessionActionResponse {
  session: StudySessionItem | null;
  today: TodayStudySummaryItem;
  already_ended: boolean;
}

export interface StudyRangeQueryResponse {
  start_date: string;
  end_date: string;
  total_minutes: number;
  total_hours: number;
  days_in_range: number;
  recorded_days_in_range: number;
  daily_minutes: number[];
  tree_array: number[];
  ops_count: number;
  c_engine_trace: ExecutionTrace;
}

export interface ComplexityComparisonItem {
  operation: string;
  segment_tree: string;
  brute_force: string;
}

export interface BenchmarkMeasurementItem {
  size: number;
  seg_build_time_us: number;
  seg_build_ops: number;
  seg_query_time_us: number;
  seg_query_ops: number;
  brute_query_time_us: number;
  brute_query_ops: number;
  seg_update_time_us: number;
  seg_update_ops: number;
  brute_update_time_us: number;
  brute_update_ops: number;
  checksum_match: boolean;
}

export interface StudyBenchmarkResponse {
  schema_version: string;
  queries_per_size: number;
  theoretical_complexities: ComplexityComparisonItem[];
  measurements: BenchmarkMeasurementItem[];
}

export async function fetchStudyHoursDashboard(
  period: "week" | "month" = "week",
): Promise<StudyHoursDashboardResponse> {
  const response = await apiClient.get<StudyHoursDashboardResponse>("/study-hours", {
    params: { period },
  });
  return response.data;
}

export async function upsertStudyHourRecord(payload: {
  study_date: string;
  hours: number;
  minutes: number;
}): Promise<StudyHourRecordItem> {
  const response = await apiClient.put<StudyHourRecordItem>("/study-hours", payload);
  return response.data;
}

export async function updateStudyHourRecord(
  recordId: number,
  payload: {
    study_date?: string;
    hours?: number;
    minutes?: number;
  },
): Promise<StudyHourRecordItem> {
  const response = await apiClient.patch<StudyHourRecordItem>(
    `/study-hours/${recordId}`,
    payload,
  );
  return response.data;
}

export async function deleteStudyHourRecord(recordId: number): Promise<void> {
  await apiClient.delete(`/study-hours/${recordId}`);
}

export async function queryStudyHoursRange(payload: {
  start_date: string;
  end_date: string;
}): Promise<StudyRangeQueryResponse> {
  const response = await apiClient.post<StudyRangeQueryResponse>(
    "/study-hours/range-query",
    payload,
  );
  return response.data;
}

export async function fetchStudyHoursBenchmark(
  queriesPerSize = 500,
): Promise<StudyBenchmarkResponse> {
  const response = await apiClient.get<StudyBenchmarkResponse>("/study-hours/benchmark", {
    params: { queries_per_size: queriesPerSize },
  });
  return response.data;
}

export async function fetchCurrentStudySession(): Promise<StudySessionActionResponse> {
  const response = await apiClient.get<StudySessionActionResponse>("/study-sessions/current");
  return response.data;
}

export async function startStudySessionApi(payload: {
  topic_id?: string | null;
  topic_title?: string | null;
}): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    "/study-sessions/start",
    payload,
  );
  return response.data;
}

export async function heartbeatStudySessionApi(
  sessionId: string,
  payload: {
    topic_id?: string | null;
    topic_title?: string | null;
    idempotency_key?: string;
  },
): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    `/study-sessions/${encodeURIComponent(sessionId)}/heartbeat`,
    payload,
  );
  return response.data;
}

export async function pauseStudySessionApi(
  sessionId: string,
  payload: {
    reason: "paused" | "idle";
    idempotency_key?: string;
  },
): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    `/study-sessions/${encodeURIComponent(sessionId)}/pause`,
    payload,
  );
  return response.data;
}

export async function resumeStudySessionApi(
  sessionId: string,
  payload: {
    topic_id?: string | null;
    topic_title?: string | null;
    idempotency_key?: string;
  },
): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    `/study-sessions/${encodeURIComponent(sessionId)}/resume`,
    payload,
  );
  return response.data;
}

export async function endStudySessionApi(
  sessionId: string,
  payload: {
    idempotency_key?: string;
  } = {},
): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    `/study-sessions/${encodeURIComponent(sessionId)}/end`,
    payload,
  );
  return response.data;
}

export async function recoverStudySessionApi(payload: {
  finalize: boolean;
  client_last_activity_at?: string | null;
  topic_id?: string | null;
  topic_title?: string | null;
}): Promise<StudySessionActionResponse> {
  const response = await apiClient.post<StudySessionActionResponse>(
    "/study-sessions/recover",
    payload,
  );
  return response.data;
}

export function getApiBaseUrl(): string {
  return String(
    apiClient.defaults.baseURL ||
      import.meta.env.VITE_API_BASE_URL ||
      (import.meta.env.DEV ? "/api/v1" : "http://127.0.0.1:8011/api/v1"),
  );
}

export class TutorResponseError extends Error {
  readonly incomplete: boolean;

  constructor(incomplete: boolean) {
    super(
      incomplete
        ? "The tutor response was incomplete."
        : "The tutor returned an invalid response.",
    );
    this.name = "TutorResponseError";
    this.incomplete = incomplete;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTutorChatResponse(value: unknown): value is TutorChatResponse {
  return (
    isRecord(value) &&
    typeof value.answer === "string" &&
    value.answer.trim().length > 0 &&
    (value.provider === "live_gemini" || value.provider === "curated_offline") &&
    (typeof value.model === "string" || value.model === null) &&
    (typeof value.fallback_reason === "string" || value.fallback_reason === null)
  );
}

export async function chatWithTutor(
  payload: TutorChatRequest,
): Promise<TutorChatResponse> {
  const response = await apiClient.post<TutorChatResponse>("/ai-tutor/chat", payload, {
    timeout: 100000,
  });
  const data: unknown = response.data;
  if (!isTutorChatResponse(data)) {
    const hasPartialAnswer =
      isRecord(data) && typeof data.answer === "string" && data.answer.trim().length > 0;
    throw new TutorResponseError(hasPartialAnswer);
  }
  return data;
}
