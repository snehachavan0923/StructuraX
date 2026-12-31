from enum import IntEnum

from pydantic import BaseModel, Field


class SllOperationType(IntEnum):
    CREATE = 0
    INSERT_FRONT = 1
    INSERT_BACK = 2
    INSERT_AT = 3
    DELETE_FRONT = 4
    DELETE_BACK = 5
    DELETE_AT = 6
    SEARCH = 7
    TRAVERSE = 8
    DISPLAY = 9
    REVERSE_ITERATIVE = 10
    REVERSE_RECURSIVE = 11
    MERGE = 12


class DllOperationType(IntEnum):
    CREATE = 0
    INSERT_FRONT = 1
    INSERT_BACK = 2
    INSERT_AT = 3
    INSERT_BEFORE = 4
    INSERT_AFTER = 5
    DELETE_FRONT = 6
    DELETE_BACK = 7
    DELETE_AT = 8
    DELETE_VALUE = 9
    TRAVERSE_FORWARD = 10
    TRAVERSE_BACKWARD = 11
    SEARCH = 12
    DISPLAY = 13
    REVERSE = 14
    MERGE = 15


class CllOperationType(IntEnum):
    CREATE = 0
    INSERT_FRONT = 1
    INSERT_BACK = 2
    INSERT_AT = 3
    DELETE_FRONT = 4
    DELETE_BACK = 5
    DELETE_AT = 6
    SEARCH = 7
    TRAVERSE = 8
    DISPLAY = 9
    REVERSE = 10
    MERGE = 11


class PolyOperationType(IntEnum):
    CREATE = 0
    DISPLAY = 1
    ADD = 2
    SUBTRACT = 3
    MULTIPLY = 4


class StackOperationType(IntEnum):
    CREATE = 0
    PUSH = 1
    POP = 2
    PEEK = 3
    IS_EMPTY = 4
    IS_FULL = 5
    DISPLAY = 6


class QueueOperationType(IntEnum):
    CREATE = 0
    ENQUEUE = 1
    DEQUEUE = 2
    PEEK_FRONT = 3
    PEEK_REAR = 4
    IS_EMPTY = 5
    IS_FULL = 6
    DISPLAY = 7
    INSERT_FRONT = 8
    DELETE_REAR = 9


class TreeOperationType(IntEnum):
    CREATE = 0
    INSERT = 1
    SEARCH = 2
    DELETE = 3
    PREORDER = 4
    INORDER = 5
    POSTORDER = 6
    LEVELORDER = 7


class HeapOperationType(IntEnum):
    CREATE = 0
    INSERT = 1
    EXTRACT = 2
    PEEK = 3
    BUILD = 4
    HEAPSORT = 5
    DISPLAY = 6


class AdvancedTreeOperationType(IntEnum):
    CREATE = 0
    INSERT = 1
    SEARCH = 2
    DELETE = 3
    PREFIX_SEARCH = 4
    RANGE_SCAN = 5


class GraphOperationType(IntEnum):
    CREATE = 0
    ADD_VERTEX = 1
    REMOVE_VERTEX = 2
    ADD_EDGE = 3
    REMOVE_EDGE = 4
    BFS = 5
    DFS = 6
    CYCLE_DETECT = 7
    CONNECTED_COMPONENTS = 8
    DIJKSTRA = 9


class HashOperationType(IntEnum):
    CREATE = 0
    INSERT = 1
    SEARCH = 2
    DELETE = 3
    REHASH = 4


class SegmentTreeOperationType(IntEnum):
    BUILD = 0
    RANGE_SUM = 1
    POINT_UPDATE = 2
    TOTAL_SUM = 3


class ExecutionRunRequest(BaseModel):
    topic: str = "singly_linked_list"
    operation: int = 1
    current_list: list[int] = Field(default_factory=list)
    initial_priorities: list[int] = Field(default_factory=list)
    initial_words: str = ""
    serialized_state: str = ""
    value: int = 0
    key: int | None = None
    position: int = 0
    target_value: int = 0
    directed: bool = False
    weighted: bool = False
    vertex_u: int | None = None
    vertex_v: int | None = None
    source_vertex: int | None = None
    target_vertex: int | None = None
    weight: int = 1
    impl_mode: str = "array"
    capacity: int = 5
    order: int = 3
    front_index: int = 0
    rear_index: int = -1
    priority: int = 1
    word: str = ""
    coeffs1: list[int] = Field(default_factory=list)
    exps1: list[int] = Field(default_factory=list)
    coeffs2: list[int] = Field(default_factory=list)
    exps2: list[int] = Field(default_factory=list)


class PredictionCheckRequest(BaseModel):
    topic: str = "singly_linked_list"
    scenario_id: str
    selected_option_id: str


class PredictionCheckResponse(BaseModel):
    is_correct: bool
    explanation: str
    expected_event_type: str


class DebuggingCheckRequest(BaseModel):
    topic: str = "singly_linked_list"
    challenge_id: str
    action: str
    target_node_id: str | None = None
    target_value: int | None = None


class DebuggingCheckResponse(BaseModel):
    resolved: bool
    message: str
    fixed_state: list[int]


class QuizSubmitRequest(BaseModel):
    topic: str = "singly_linked_list"
    answers: dict[str, str]  # question_id -> selected_option_id


class QuizSubmitResponse(BaseModel):
    score: int
    total: int
    passed: bool
    results: dict[str, bool]
    explanations: dict[str, str]
