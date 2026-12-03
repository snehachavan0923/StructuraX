export interface AlgorithmLine {
  id: string;
  text: string;
  explanation: string;
  indent?: number;
}

export interface AlgorithmDefinition {
  id: string;
  topic:
    | "singly_linked_list"
    | "doubly_linked_list"
    | "circular_linked_list"
    | "polynomial_applications"
    | "stacks"
    | "queues"
    | "trees"
    | "heaps"
    | "advanced_trees"
    | "graphs"
    | "hashing";
  operationName: string;
  title: string;
  lines: AlgorithmLine[];
}

export const ALGORITHM_DEFINITIONS: Record<string, AlgorithmDefinition> = {
  // ==========================================
  // SINGLY LINKED LIST ALGORITHMS
  // ==========================================
  "sll_create": {
    id: "sll_create",
    topic: "singly_linked_list",
    operationName: "CREATE",
    title: "SLL: Create Empty List",
    lines: [
      { id: "init", text: "head = NULL;", explanation: "Initialize head pointer to NULL representing an empty list." },
      { id: "done", text: "return head;", explanation: "Empty list successfully initialized." },
    ],
  },
  "sll_insert_front": {
    id: "sll_insert_front",
    topic: "singly_linked_list",
    operationName: "INSERT_FRONT",
    title: "SLL: Insert at Beginning",
    lines: [
      { id: "alloc", text: "newNode = (node_t *)malloc(sizeof(node_t));", explanation: "Allocate memory on the heap for the new node." },
      { id: "set_data", text: "newNode->data = value;", explanation: "Assign payload value into the allocated node." },
      { id: "set_next", text: "newNode->next = head;", explanation: "Connect new node's next pointer to the current head." },
      { id: "update_head", text: "head = newNode;", explanation: "Redirect head pointer to anchor at the new node." },
      { id: "done", text: "return head;", explanation: "Front insertion complete in O(1) time." },
    ],
  },
  "sll_insert_back": {
    id: "sll_insert_back",
    topic: "singly_linked_list",
    operationName: "INSERT_BACK",
    title: "SLL: Insert at End",
    lines: [
      { id: "alloc", text: "newNode = (node_t *)malloc(sizeof(node_t));", explanation: "Allocate heap memory for the new node." },
      { id: "set_data", text: "newNode->data = value; newNode->next = NULL;", explanation: "Initialize payload value and set next to NULL." },
      { id: "check_empty", text: "if (head == NULL) { head = newNode; return head; }", explanation: "If list is empty, new node becomes the head." },
      { id: "find_tail", text: "curr = head; while (curr->next != NULL) curr = curr->next;", explanation: "Traverse list to reach the final node." },
      { id: "link_tail", text: "curr->next = newNode;", explanation: "Link the final node's next pointer to the new node." },
      { id: "done", text: "return head;", explanation: "Back insertion complete." },
    ],
  },
  "sll_insert_at": {
    id: "sll_insert_at",
    topic: "singly_linked_list",
    operationName: "INSERT_AT",
    title: "SLL: Insert at Position",
    lines: [
      { id: "alloc", text: "newNode = (node_t *)malloc(sizeof(node_t));", explanation: "Allocate memory for the new node." },
      { id: "set_data", text: "newNode->data = value;", explanation: "Set value in the newly allocated node." },
      { id: "find_pos", text: "curr = head; for (i = 0; i < pos - 1; i++) curr = curr->next;", explanation: "Advance pointer to predecessor at position - 1." },
      { id: "link_new", text: "newNode->next = curr->next;", explanation: "Link new node's next pointer to predecessor's successor." },
      { id: "link_curr", text: "curr->next = newNode;", explanation: "Connect predecessor's next pointer to the new node." },
      { id: "done", text: "return head;", explanation: "Node spliced into position." },
    ],
  },
  "sll_delete_front": {
    id: "sll_delete_front",
    topic: "singly_linked_list",
    operationName: "DELETE_FRONT",
    title: "SLL: Delete from Beginning",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return NULL;", explanation: "Guard check against deleting from an empty list." },
      { id: "temp_head", text: "temp = head;", explanation: "Store reference to current head node before advancing." },
      { id: "advance_head", text: "head = head->next;", explanation: "Advance head pointer to the second node." },
      { id: "free", text: "free(temp);", explanation: "Deallocate heap memory of the deleted node." },
      { id: "done", text: "return head;", explanation: "Head node successfully removed." },
    ],
  },
  "sll_delete_back": {
    id: "sll_delete_back",
    topic: "singly_linked_list",
    operationName: "DELETE_BACK",
    title: "SLL: Delete from End",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return NULL;", explanation: "Cannot delete from an empty list." },
      { id: "find_tail", text: "while (curr->next != NULL) { prev = curr; curr = curr->next; }", explanation: "Scan to locate last node and its predecessor." },
      { id: "unlink_tail", text: "prev->next = NULL;", explanation: "Terminate list before the last node with NULL." },
      { id: "free", text: "free(curr);", explanation: "Release memory of the removed tail node." },
      { id: "done", text: "return head;", explanation: "Tail node successfully removed." },
    ],
  },
  "sll_delete_at": {
    id: "sll_delete_at",
    topic: "singly_linked_list",
    operationName: "DELETE_AT",
    title: "SLL: Delete at Position",
    lines: [
      { id: "find_pos", text: "for (i = 0; i < pos - 1; i++) prev = prev->next;", explanation: "Navigate to the node immediately before the target." },
      { id: "temp", text: "target = prev->next;", explanation: "Hold pointer to the target node to be removed." },
      { id: "unlink", text: "prev->next = target->next;", explanation: "Bypass target node by linking predecessor directly to successor." },
      { id: "free", text: "free(target);", explanation: "Free memory occupied by the target node." },
      { id: "done", text: "return head;", explanation: "Node successfully removed at position." },
    ],
  },
  "sll_search": {
    id: "sll_search",
    topic: "singly_linked_list",
    operationName: "SEARCH",
    title: "SLL: Search for Value",
    lines: [
      { id: "init", text: "curr = head;", explanation: "Initialize scan pointer at the head node." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Iterate through nodes until reaching list termination." },
      { id: "compare", text: "    if (curr->data == key) return FOUND;", indent: 1, explanation: "Compare node payload against target search key." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Advance to the next node in the sequence." },
      { id: "not_found", text: "return NOT_FOUND;", explanation: "Reached end of list without detecting the target value." },
    ],
  },
  "sll_traverse": {
    id: "sll_traverse",
    topic: "singly_linked_list",
    operationName: "TRAVERSE",
    title: "SLL: Sequential Traversal",
    lines: [
      { id: "init", text: "curr = head;", explanation: "Start traversal at the head of the list." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Continue while current pointer references a valid node." },
      { id: "visit", text: "    visit(curr->data);", indent: 1, explanation: "Process or print data in the current node." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Step forward using node's next pointer." },
      { id: "done", text: "return;", explanation: "Finished traversing all nodes in the list." },
    ],
  },
  "sll_reverse": {
    id: "sll_reverse",
    topic: "singly_linked_list",
    operationName: "REVERSE",
    title: "SLL: Reverse Iterative",
    lines: [
      { id: "init", text: "prev = NULL; curr = head;", explanation: "Initialize pointers: prev starts at NULL, curr at head." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Iterate through each node in the list." },
      { id: "save_next", text: "    next = curr->next;", indent: 1, explanation: "Store next node before breaking the forward pointer." },
      { id: "reverse_ptr", text: "    curr->next = prev;", indent: 1, explanation: "Reverse link: make current node point backward to prev." },
      { id: "advance", text: "    prev = curr; curr = next;", indent: 1, explanation: "Advance sliding window forward by one position." },
      { id: "update_head", text: "head = prev;", explanation: "Re-anchor head to the new front (former tail)." },
    ],
  },

  // ==========================================
  // DOUBLY LINKED LIST ALGORITHMS
  // ==========================================
  "dll_create": {
    id: "dll_create",
    topic: "doubly_linked_list",
    operationName: "CREATE",
    title: "DLL: Create Empty List",
    lines: [
      { id: "init", text: "head = NULL; tail = NULL;", explanation: "Initialize both head and tail pointers to NULL." },
      { id: "done", text: "return;", explanation: "Empty doubly linked list created." },
    ],
  },
  "dll_insert_front": {
    id: "dll_insert_front",
    topic: "doubly_linked_list",
    operationName: "INSERT_FRONT",
    title: "DLL: Insert at Beginning",
    lines: [
      { id: "alloc", text: "newNode = (dll_node_t *)malloc(sizeof(dll_node_t));", explanation: "Allocate memory for node containing prev, data, and next." },
      { id: "set_data", text: "newNode->data = value; newNode->prev = NULL;", explanation: "Set value; front node has prev = NULL." },
      { id: "set_next", text: "newNode->next = head;", explanation: "Link new node's next pointer forward to current head." },
      { id: "set_prev", text: "if (head != NULL) head->prev = newNode; else tail = newNode;", explanation: "Update old head's prev pointer back to new node." },
      { id: "update_head", text: "head = newNode;", explanation: "Update head pointer to anchor at new node." },
      { id: "done", text: "return head;", explanation: "Bidirectional front insertion complete." },
    ],
  },
  "dll_insert_back": {
    id: "dll_insert_back",
    topic: "doubly_linked_list",
    operationName: "INSERT_BACK",
    title: "DLL: Insert at End",
    lines: [
      { id: "alloc", text: "newNode = (dll_node_t *)malloc(sizeof(dll_node_t));", explanation: "Allocate heap memory for the new node." },
      { id: "set_data", text: "newNode->data = value; newNode->next = NULL;", explanation: "Set value; terminal tail node has next = NULL." },
      { id: "set_prev", text: "newNode->prev = tail;", explanation: "Link new node's prev pointer backward to current tail." },
      { id: "set_next", text: "if (tail != NULL) tail->next = newNode; else head = newNode;", explanation: "Link current tail's next pointer forward to new node." },
      { id: "update_tail", text: "tail = newNode;", explanation: "Update tail pointer to reference new node." },
      { id: "done", text: "return head;", explanation: "Bidirectional back insertion complete in O(1)." },
    ],
  },
  "dll_insert_at": {
    id: "dll_insert_at",
    topic: "doubly_linked_list",
    operationName: "INSERT_AT",
    title: "DLL: Insert at Position",
    lines: [
      { id: "alloc", text: "newNode = (dll_node_t *)malloc(sizeof(dll_node_t));", explanation: "Allocate heap memory for the interior node." },
      { id: "find_pos", text: "curr = head; for (i = 0; i < pos - 1; i++) curr = curr->next;", explanation: "Advance pointer to predecessor at position - 1." },
      { id: "set_next", text: "newNode->next = curr->next; newNode->prev = curr;", explanation: "Link new node to both adjacent neighbors." },
      { id: "link_succ", text: "if (curr->next != NULL) curr->next->prev = newNode;", explanation: "Update successor's prev pointer backward to new node." },
      { id: "link_curr", text: "curr->next = newNode;", explanation: "Update predecessor's next pointer forward to new node." },
      { id: "done", text: "return head;", explanation: "Four bidirectional pointers successfully synchronized." },
    ],
  },
  "dll_delete_front": {
    id: "dll_delete_front",
    topic: "doubly_linked_list",
    operationName: "DELETE_FRONT",
    title: "DLL: Delete from Beginning",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return NULL;", explanation: "Cannot delete from an empty doubly linked list." },
      { id: "temp_head", text: "temp = head;", explanation: "Store reference to current head node." },
      { id: "advance_head", text: "head = head->next;", explanation: "Advance head pointer to the successor node." },
      { id: "unlink_prev", text: "if (head != NULL) head->prev = NULL; else tail = NULL;", explanation: "Sever backward link from new head to NULL." },
      { id: "free", text: "free(temp);", explanation: "Release memory of deallocated head node." },
      { id: "done", text: "return head;", explanation: "Front node unlinked and freed in O(1)." },
    ],
  },
  "dll_delete_back": {
    id: "dll_delete_back",
    topic: "doubly_linked_list",
    operationName: "DELETE_BACK",
    title: "DLL: Delete from End",
    lines: [
      { id: "check_empty", text: "if (tail == NULL) return NULL;", explanation: "Cannot delete from empty list." },
      { id: "temp_tail", text: "temp = tail;", explanation: "Store reference to current tail node." },
      { id: "retreat_tail", text: "tail = tail->prev;", explanation: "Retreat tail pointer backward using prev reference." },
      { id: "unlink_next", text: "if (tail != NULL) tail->next = NULL; else head = NULL;", explanation: "Sever forward link on new tail to NULL." },
      { id: "free", text: "free(temp);", explanation: "Release memory of the removed tail node." },
      { id: "done", text: "return head;", explanation: "Tail node unlinked in O(1) without scanning." },
    ],
  },
  "dll_delete_at": {
    id: "dll_delete_at",
    topic: "doubly_linked_list",
    operationName: "DELETE_AT",
    title: "DLL: Delete at Position",
    lines: [
      { id: "find_pos", text: "curr = head; for (i = 0; i < pos; i++) curr = curr->next;", explanation: "Traverse directly to target node." },
      { id: "link_prev", text: "curr->prev->next = curr->next;", explanation: "Link predecessor's next pointer around curr." },
      { id: "link_next", text: "if (curr->next != NULL) curr->next->prev = curr->prev;", explanation: "Link successor's prev pointer back around curr." },
      { id: "free", text: "free(curr);", explanation: "Deallocate memory of unlinked node." },
      { id: "done", text: "return head;", explanation: "Node excised from both directions." },
    ],
  },
  "dll_traverse_forward": {
    id: "dll_traverse_forward",
    topic: "doubly_linked_list",
    operationName: "TRAVERSE_FORWARD",
    title: "DLL: Forward Traversal",
    lines: [
      { id: "init", text: "curr = head;", explanation: "Start forward traversal at head node." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Loop until advancing past terminal NULL." },
      { id: "visit", text: "    visit(curr->data);", indent: 1, explanation: "Process data at current node." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Follow next pointer forward." },
      { id: "done", text: "return;", explanation: "Forward traversal complete." },
    ],
  },
  "dll_traverse_backward": {
    id: "dll_traverse_backward",
    topic: "doubly_linked_list",
    operationName: "TRAVERSE_BACKWARD",
    title: "DLL: Backward Traversal",
    lines: [
      { id: "init", text: "curr = tail;", explanation: "Start backward traversal at tail node." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Loop backward until reaching NULL boundary before head." },
      { id: "visit", text: "    visit(curr->data);", indent: 1, explanation: "Process data at current node." },
      { id: "retreat", text: "    curr = curr->prev;", indent: 1, explanation: "Follow prev pointer backward." },
      { id: "done", text: "return;", explanation: "Backward traversal complete." },
    ],
  },
  "dll_search": {
    id: "dll_search",
    topic: "doubly_linked_list",
    operationName: "SEARCH",
    title: "DLL: Search for Value",
    lines: [
      { id: "init", text: "curr = head;", explanation: "Begin search at head node." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Scan through nodes in forward sequence." },
      { id: "compare", text: "    if (curr->data == key) return FOUND;", indent: 1, explanation: "Compare node value with target key." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Advance to next node." },
      { id: "not_found", text: "return NOT_FOUND;", explanation: "Search finished without finding value." },
    ],
  },
  "dll_reverse": {
    id: "dll_reverse",
    topic: "doubly_linked_list",
    operationName: "REVERSE",
    title: "DLL: Reverse List",
    lines: [
      { id: "init", text: "curr = head;", explanation: "Initialize traversal at head node." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Iterate across all nodes in the list." },
      { id: "swap", text: "    temp = curr->prev; curr->prev = curr->next; curr->next = temp;", indent: 1, explanation: "Swap prev and next pointers for current node." },
      { id: "advance", text: "    curr = curr->prev; // advances along swapped pointer", indent: 1, explanation: "Advance to next node via swapped pointer." },
      { id: "swap_ends", text: "temp = head; head = tail; tail = temp;", explanation: "Swap head and tail pointers to finalize reversal." },
      { id: "done", text: "return head;", explanation: "Doubly linked list fully inverted." },
    ],
  },

  // ==========================================
  // CIRCULAR LINKED LIST ALGORITHMS
  // ==========================================
  "cll_create": {
    id: "cll_create",
    topic: "circular_linked_list",
    operationName: "CREATE",
    title: "CLL: Create Empty List",
    lines: [
      { id: "init", text: "head = NULL; tail = NULL;", explanation: "Initialize empty circular list with NULL head and tail." },
      { id: "done", text: "return;", explanation: "Empty circular list ready." },
    ],
  },
  "cll_insert_front": {
    id: "cll_insert_front",
    topic: "circular_linked_list",
    operationName: "INSERT_FRONT",
    title: "CLL: Insert at Beginning",
    lines: [
      { id: "alloc", text: "newNode = (cll_node_t *)malloc(sizeof(cll_node_t));", explanation: "Allocate memory on the heap for the new node." },
      { id: "set_data", text: "newNode->data = value;", explanation: "Store payload value in newly allocated node." },
      { id: "check_empty", text: "if (head == NULL) { head = newNode; tail = newNode; newNode->next = newNode; }", explanation: "If list is empty, node forms a self-loop pointing to itself." },
      { id: "link_new", text: "newNode->next = head;", explanation: "Connect new node's next pointer to current head." },
      { id: "link_tail", text: "tail->next = newNode; // preserves circular loop", explanation: "Redirect tail->next to new node so ring remains closed." },
      { id: "update_head", text: "head = newNode;", explanation: "Update head pointer to anchor at new node." },
      { id: "done", text: "return head;", explanation: "Circular front insertion complete in O(1)." },
    ],
  },
  "cll_insert_back": {
    id: "cll_insert_back",
    topic: "circular_linked_list",
    operationName: "INSERT_BACK",
    title: "CLL: Insert at End",
    lines: [
      { id: "alloc", text: "newNode = (cll_node_t *)malloc(sizeof(cll_node_t));", explanation: "Allocate heap memory for the new node." },
      { id: "set_data", text: "newNode->data = value;", explanation: "Assign payload value." },
      { id: "check_empty", text: "if (head == NULL) { head = newNode; tail = newNode; newNode->next = newNode; }", explanation: "Single node loops to itself." },
      { id: "link_tail", text: "tail->next = newNode;", explanation: "Link old tail's next pointer to new node." },
      { id: "link_new", text: "newNode->next = head; // closes circular loop", explanation: "Link new node's next pointer back to head to close the ring." },
      { id: "update_tail", text: "tail = newNode;", explanation: "Update tail pointer to reference new node." },
      { id: "done", text: "return head;", explanation: "Circular back insertion complete in O(1)." },
    ],
  },
  "cll_insert_at": {
    id: "cll_insert_at",
    topic: "circular_linked_list",
    operationName: "INSERT_AT",
    title: "CLL: Insert at Position",
    lines: [
      { id: "alloc", text: "newNode = (cll_node_t *)malloc(sizeof(cll_node_t));", explanation: "Allocate heap memory for the new node." },
      { id: "find_pos", text: "curr = head; for (i = 0; i < pos - 1; i++) curr = curr->next;", explanation: "Advance to predecessor node before position." },
      { id: "link_new", text: "newNode->next = curr->next;", explanation: "Link new node to successor." },
      { id: "link_curr", text: "curr->next = newNode;", explanation: "Link predecessor to new node." },
      { id: "done", text: "return head;", explanation: "Node inserted into circular sequence." },
    ],
  },
  "cll_delete_front": {
    id: "cll_delete_front",
    topic: "circular_linked_list",
    operationName: "DELETE_FRONT",
    title: "CLL: Delete from Beginning",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return NULL;", explanation: "Cannot delete from empty circular list." },
      { id: "target", text: "target = head;", explanation: "Store reference to current head node." },
      { id: "check_single", text: "if (head == tail) { head = NULL; tail = NULL; }", explanation: "Deleting sole remaining node resets head and tail to NULL." },
      { id: "advance_head", text: "head = target->next;", explanation: "Advance head to next node in the cycle." },
      { id: "link_tail", text: "tail->next = head; // rewires tail to new head", explanation: "Reconnect tail->next to new head to maintain circular ring." },
      { id: "free", text: "free(target);", explanation: "Free memory of unlinked head node." },
      { id: "done", text: "return head;", explanation: "Front node deleted while preserving circular ring." },
    ],
  },
  "cll_delete_back": {
    id: "cll_delete_back",
    topic: "circular_linked_list",
    operationName: "DELETE_BACK",
    title: "CLL: Delete from End",
    lines: [
      { id: "check_empty", text: "if (tail == NULL) return NULL;", explanation: "Cannot delete from empty list." },
      { id: "target", text: "target = tail;", explanation: "Store reference to current tail node." },
      { id: "check_single", text: "if (head == tail) { head = NULL; tail = NULL; }", explanation: "Deleting sole node empties the list." },
      { id: "find_pred", text: "curr = head; while (curr->next != tail) curr = curr->next;", explanation: "Traverse to find predecessor of tail (O(n))." },
      { id: "link_tail", text: "curr->next = head; tail = curr; // preserves circle", explanation: "Link predecessor to head and update tail." },
      { id: "free", text: "free(target);", explanation: "Free allocated memory of old tail node." },
      { id: "done", text: "return head;", explanation: "Tail deleted and circular loop closed." },
    ],
  },
  "cll_delete_at": {
    id: "cll_delete_at",
    topic: "circular_linked_list",
    operationName: "DELETE_AT",
    title: "CLL: Delete at Position",
    lines: [
      { id: "find_pos", text: "curr = head; for (i = 0; i < pos - 1; i++) curr = curr->next;", explanation: "Scan to predecessor of target index." },
      { id: "target", text: "target = curr->next;", explanation: "Hold reference to target node." },
      { id: "link_curr", text: "curr->next = target->next; if (target == tail) tail = curr;", explanation: "Bypass target node in circular chain." },
      { id: "free", text: "free(target);", explanation: "Free memory of deleted node." },
      { id: "done", text: "return head;", explanation: "Node unlinked from circle." },
    ],
  },
  "cll_search": {
    id: "cll_search",
    topic: "circular_linked_list",
    operationName: "SEARCH",
    title: "CLL: Search for Value",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return NOT_FOUND;", explanation: "Empty list check." },
      { id: "init", text: "curr = head;", explanation: "Start search at head node." },
      { id: "do_loop", text: "do {", explanation: "Begin circular do-while loop to visit all nodes." },
      { id: "compare", text: "    if (curr->data == key) return FOUND;", indent: 1, explanation: "Compare current node value with search key." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Advance to next node in circle." },
      { id: "while", text: "} while (curr != head);", explanation: "Stop when pointer returns to head to avoid infinite loop." },
      { id: "not_found", text: "return NOT_FOUND;", explanation: "Full circle traversed without match." },
    ],
  },
  "cll_traverse": {
    id: "cll_traverse",
    topic: "circular_linked_list",
    operationName: "TRAVERSE",
    title: "CLL: Circular Traversal",
    lines: [
      { id: "check_empty", text: "if (head == NULL) return;", explanation: "Check if list is empty before traversing." },
      { id: "init", text: "curr = head;", explanation: "Initialize current pointer at head." },
      { id: "do_loop", text: "do {", explanation: "Execute do-while loop body at least once." },
      { id: "visit", text: "    visit(curr->data);", indent: 1, explanation: "Visit and process current node." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Advance to next node in the ring." },
      { id: "while", text: "} while (curr != head); // loop terminates at head", explanation: "Safely terminate traversal when curr circles back to head." },
      { id: "done", text: "return;", explanation: "One full revolution completed." },
    ],
  },
  "cll_reverse": {
    id: "cll_reverse",
    topic: "circular_linked_list",
    operationName: "REVERSE",
    title: "CLL: Reverse Circular List",
    lines: [
      { id: "init", text: "prev = tail; curr = head; old_head = head;", explanation: "prev starts at tail so old head will point to old tail." },
      { id: "do_loop", text: "do {", explanation: "Iterate across the circular ring." },
      { id: "save_next", text: "    next = curr->next;", indent: 1, explanation: "Save forward pointer before reversing." },
      { id: "reverse_ptr", text: "    curr->next = prev;", indent: 1, explanation: "Reverse pointer to point backward." },
      { id: "advance", text: "    prev = curr; curr = next;", indent: 1, explanation: "Advance pointers around circle." },
      { id: "while", text: "} while (curr != old_head);", explanation: "Terminate when full revolution completes." },
      { id: "swap_ends", text: "head = tail; tail = old_head;", explanation: "Swap head and tail to restore circular invariants in reverse." },
    ],
  },

  // ==========================================
  // POLYNOMIAL LINKED LIST ALGORITHMS
  // ==========================================
  "poly_display": {
    id: "poly_display",
    topic: "polynomial_applications",
    operationName: "DISPLAY",
    title: "POLY: Build & Traverse Terms",
    lines: [
      { id: "init", text: "head = NULL; curr = poly1.head;", explanation: "Skip any 0-coefficient terms and initialize traversal at the highest-degree term." },
      { id: "loop", text: "while (curr != NULL) {", explanation: "Iterate sequentially through each term node in the linked list." },
      { id: "visit", text: "    visit(curr->coeff, curr->exp);", indent: 1, explanation: "Read node's coefficient and exponent and clone term into result list." },
      { id: "advance", text: "    curr = curr->next;", indent: 1, explanation: "Follow next pointer toward lower-exponent terms until NULL." },
      { id: "done", text: "return result.head;", explanation: "All non-zero terms traversed and displayed." },
    ],
  },
  "poly_add": {
    id: "poly_add",
    topic: "polynomial_applications",
    operationName: "ADD",
    title: "POLY: Add Two Polynomials",
    lines: [
      { id: "init", text: "p1 = poly1.head; p2 = poly2.head; result = NULL;", explanation: "Position pointers at the highest-degree terms of P(x) and Q(x)." },
      { id: "loop", text: "while (p1 != NULL || p2 != NULL) {", explanation: "Continue until every term from both polynomials is processed." },
      { id: "match_exp", text: "    if (p1 && p2 && p1->exp == p2->exp) {", indent: 1, explanation: "Exponents match! Combine coefficients: sum = p1->coeff + p2->coeff." },
      { id: "insert_sum", text: "        if (sum != 0) append(result, sum, p1->exp);", indent: 2, explanation: "Append combined term unless sum == 0; advance both p1 and p2." },
      { id: "take_p1", text: "    } else if (!p2 || (p1 && p1->exp > p2->exp)) {", indent: 1, explanation: "P(x) has the larger exponent: append p1->coeff * x^(p1->exp) and advance p1." },
      { id: "take_p2", text: "    } else { append(result, p2->coeff, p2->exp); p2 = p2->next; }", indent: 1, explanation: "Q(x) has the larger exponent: append p2->coeff * x^(p2->exp) and advance p2." },
      { id: "done", text: "return result;", explanation: "Addition complete in O(m + n) linear time." },
    ],
  },
  "poly_subtract": {
    id: "poly_subtract",
    topic: "polynomial_applications",
    operationName: "SUBTRACT",
    title: "POLY: Subtract P(x) - Q(x)",
    lines: [
      { id: "init", text: "p1 = poly1.head; p2 = poly2.head; result = NULL;", explanation: "Start two pointers at the highest-degree terms of P(x) and Q(x)." },
      { id: "loop", text: "while (p1 != NULL || p2 != NULL) {", explanation: "Walk both sorted lists while any terms remain." },
      { id: "match_exp", text: "    if (p1 && p2 && p1->exp == p2->exp) {", indent: 1, explanation: "Exponents match! Compute difference: diff = p1->coeff - p2->coeff." },
      { id: "insert_diff", text: "        if (diff != 0) append(result, diff, p1->exp);", indent: 2, explanation: "Append difference term unless diff == 0; advance both p1 and p2." },
      { id: "take_p1", text: "    } else if (!p2 || (p1 && p1->exp > p2->exp)) {", indent: 1, explanation: "P(x) exponent is larger: copy p1 term unchanged and advance p1." },
      { id: "take_p2_neg", text: "    } else { append(result, -p2->coeff, p2->exp); p2 = p2->next; }", indent: 1, explanation: "Q(x) exponent is larger: negate -p2->coeff, append, and advance p2." },
      { id: "done", text: "return result;", explanation: "Subtraction complete in O(m + n) linear time." },
    ],
  },
  "poly_multiply": {
    id: "poly_multiply",
    topic: "polynomial_applications",
    operationName: "MULTIPLY",
    title: "POLY: Multiply P(x) * Q(x)",
    lines: [
      { id: "init", text: "int accum[101] = {0};", explanation: "Initialize degree accumulator array for products up to degree 100." },
      { id: "outer_loop", text: "for (p1 = poly1.head; p1 != NULL; p1 = p1->next)", explanation: "Select one term from P(x) to distribute across Q(x)." },
      { id: "mul_term", text: "    for (p2 = poly2.head; p2 != NULL; p2 = p2->next)", indent: 1, explanation: "Multiply coefficients and add exponents into accum[e1 + e2]." },
      { id: "accum", text: "        accum[p1->exp + p2->exp] += p1->coeff * p2->coeff;", indent: 2, explanation: "Accumulate like-exponent products in descending degree table." },
      { id: "emit_term", text: "for (e = 100; e >= 0; e--) if (accum[e] != 0) append(accum[e], e);", explanation: "Build sorted result linked list skipping any zero-sum terms." },
      { id: "done", text: "return result;", explanation: "Polynomial multiplication complete in O(m * n + D)." },
    ],
  },

  // ==========================================
  // STACK ALGORITHMS (ARRAY & LINKED LIST + APPS)
  // ==========================================
  "stack_array_create": {
    id: "stack_array_create",
    topic: "stacks",
    operationName: "CREATE",
    title: "STACK (Array): Initialize",
    lines: [
      { id: "init", text: "int stack[MAX];", explanation: "Allocate fixed-capacity contiguous array buffer." },
      { id: "update_top", text: "int top = -1;", explanation: "Set top = -1 to represent an empty stack." },
      { id: "done", text: "return;", explanation: "Array stack initialized in O(1)." },
    ],
  },
  "stack_array_push": {
    id: "stack_array_push",
    topic: "stacks",
    operationName: "PUSH",
    title: "STACK (Array): Push Element",
    lines: [
      { id: "check_full", text: "if (top == MAX - 1)", explanation: "Check whether top has already reached the final slot index." },
      { id: "overflow", text: "    return STACK_OVERFLOW;", indent: 1, explanation: "Buffer is full; reject push cleanly with Stack Overflow error." },
      { id: "else_branch", text: "else {", explanation: "Space is available inside the fixed array." },
      { id: "top_inc", text: "    top++;", indent: 1, explanation: "Advance TOP index upward to the next free array slot." },
      { id: "store_item", text: "    stack[top] = item;", indent: 1, explanation: "Store the new item at stack[top]." },
      { id: "done", text: "}", explanation: "Push complete in O(1) time." },
    ],
  },
  "stack_array_pop": {
    id: "stack_array_pop",
    topic: "stacks",
    operationName: "POP",
    title: "STACK (Array): Pop Element",
    lines: [
      { id: "check_empty", text: "if (top == -1)", explanation: "Check whether stack is empty before reading." },
      { id: "underflow", text: "    return STACK_UNDERFLOW;", indent: 1, explanation: "No elements present; report Stack Underflow." },
      { id: "read_top", text: "item = stack[top];", explanation: "Read current top element before removing." },
      { id: "top_dec", text: "top--;", explanation: "Move TOP index downward by 1, shrinking active stack." },
      { id: "done", text: "return item;", explanation: "Return popped LIFO element in O(1)." },
    ],
  },
  "stack_array_peek": {
    id: "stack_array_peek",
    topic: "stacks",
    operationName: "PEEK",
    title: "STACK (Array): Peek Top",
    lines: [
      { id: "check_empty", text: "if (top == -1) return UNDERFLOW;", explanation: "Verify at least one item is on the stack." },
      { id: "peek_val", text: "return stack[top];", explanation: "Inspect top element without modifying top index." },
    ],
  },
  "stack_array_status": {
    id: "stack_array_status",
    topic: "stacks",
    operationName: "STATUS",
    title: "STACK (Array): isEmpty / isFull / Display",
    lines: [
      { id: "init", text: "// Check boundary state or traverse top -> 0", explanation: "Examine array top index against -1 and capacity - 1." },
      { id: "check_status", text: "isEmpty = (top == -1); isFull = (top == MAX - 1);", explanation: "Compare top index against empty (-1) and full (MAX - 1) limits." },
      { id: "visit_slot", text: "for (i = top; i >= 0; i--) visit(stack[i]);", explanation: "Scan downward from top to index 0 to display LIFO order." },
      { id: "done", text: "return;", explanation: "Inspection complete." },
    ],
  },
  "stack_linked_create": {
    id: "stack_linked_create",
    topic: "stacks",
    operationName: "CREATE",
    title: "STACK (Linked List): Initialize",
    lines: [
      { id: "init", text: "node_t *top = NULL;", explanation: "Initialize top pointer to NULL representing an empty linked stack." },
      { id: "done", text: "return top;", explanation: "Linked stack ready to grow dynamically." },
    ],
  },
  "stack_linked_push": {
    id: "stack_linked_push",
    topic: "stacks",
    operationName: "PUSH",
    title: "STACK (Linked List): Push Node",
    lines: [
      { id: "alloc", text: "newNode = (node_t *)malloc(sizeof(node_t));", explanation: "Allocate heap memory for a new stack node." },
      { id: "set_data", text: "newNode->data = item;", explanation: "Store payload value in newly allocated node." },
      { id: "set_next", text: "newNode->next = top;", explanation: "Point new node downward to the current top node." },
      { id: "update_top", text: "top = newNode;", explanation: "Update top pointer to reference the new node." },
      { id: "done", text: "return top;", explanation: "Dynamic O(1) push complete (no fixed capacity limit)." },
    ],
  },
  "stack_linked_pop": {
    id: "stack_linked_pop",
    topic: "stacks",
    operationName: "POP",
    title: "STACK (Linked List): Pop Node",
    lines: [
      { id: "check_empty", text: "if (top == NULL)", explanation: "Check whether linked stack top pointer is NULL." },
      { id: "underflow", text: "    return STACK_UNDERFLOW;", indent: 1, explanation: "Stack is empty; trigger Stack Underflow error." },
      { id: "temp", text: "temp = top; val = temp->data;", explanation: "Save pointer to top node so we can free() it safely." },
      { id: "update_top", text: "top = top->next;", explanation: "Advance top pointer down to the second node." },
      { id: "free", text: "free(temp);", explanation: "Deallocate heap memory of popped node." },
      { id: "done", text: "return val;", explanation: "Popped LIFO value in O(1)." },
    ],
  },
  "stack_linked_peek": {
    id: "stack_linked_peek",
    topic: "stacks",
    operationName: "PEEK",
    title: "STACK (Linked List): Peek Top",
    lines: [
      { id: "check_empty", text: "if (top == NULL) return UNDERFLOW;", explanation: "Guard against dereferencing NULL top pointer." },
      { id: "peek_val", text: "return top->data;", explanation: "Read top node's value without unlinking or freeing it." },
    ],
  },
  "stack_linked_status": {
    id: "stack_linked_status",
    topic: "stacks",
    operationName: "STATUS",
    title: "STACK (Linked List): Status & Display",
    lines: [
      { id: "init", text: "curr = top;", explanation: "Start status check or top-to-bottom traversal at top pointer." },
      { id: "check_status", text: "isEmpty = (top == NULL); isFull = false;", explanation: "Linked stack is empty when top == NULL and grows via malloc()." },
      { id: "visit_slot", text: "while (curr != NULL) { visit(curr->data); curr = curr->next; }", explanation: "Traverse downward from top through next pointers to NULL." },
      { id: "done", text: "return;", explanation: "Inspection complete." },
    ],
  },
  "stack_app_infix_postfix": {
    id: "stack_app_infix_postfix",
    topic: "stacks",
    operationName: "INFIX_POSTFIX",
    title: "APP: Infix to Postfix (Shunting-Yard)",
    lines: [
      { id: "init", text: "opStack = []; postfix = \"\";", explanation: "Initialize empty operator stack and output string." },
      { id: "operand", text: "if (isOperand(ch)) append(postfix, ch);", explanation: "Operands preserve relative order and go directly to output." },
      { id: "lparen", text: "else if (ch == '(') push(opStack, ch);", explanation: "Push '(' to fence off a sub-expression scope." },
      { id: "rparen", text: "else if (ch == ')') popUntil('(');", explanation: "Pop operators to output until matching '(' is removed." },
      { id: "operator", text: "else { while (prec(top) >= prec(ch)) popToOut(); push(ch); }", explanation: "Pop higher/equal precedence operators, then push incoming operator." },
      { id: "flush", text: "while (!empty(opStack)) popToOut();", explanation: "Flush all remaining operators onto postfix output." },
    ],
  },
  "stack_app_infix_prefix": {
    id: "stack_app_infix_prefix",
    topic: "stacks",
    operationName: "INFIX_PREFIX",
    title: "APP: Infix to Prefix Conversion",
    lines: [
      { id: "init", text: "rev = reverseAndSwapParens(infix);", explanation: "Reverse expression and swap '(' <-> ')' so prefix reduces to postfix." },
      { id: "operand", text: "if (isOperand(ch)) append(tempOut, ch);", explanation: "Send operands directly to intermediate output." },
      { id: "operator", text: "else processOperatorStack(opStack, ch);", explanation: "Handle parentheses and operator precedence on opStack." },
      { id: "flush", text: "while (!empty(opStack)) popToOut();", explanation: "Flush remaining operators to tempOut." },
      { id: "reverse_out", text: "prefix = reverse(tempOut);", explanation: "Reverse intermediate output to obtain final Prefix expression." },
    ],
  },
  "stack_app_eval_postfix": {
    id: "stack_app_eval_postfix",
    topic: "stacks",
    operationName: "EVAL_POSTFIX",
    title: "APP: Postfix Expression Evaluation",
    lines: [
      { id: "init", text: "valStack = [];", explanation: "Initialize operand value stack." },
      { id: "push_num", text: "if (isNumber(tok)) push(valStack, number(tok));", explanation: "Push numeric operand onto operand stack." },
      { id: "eval_op", text: "else { right = pop(); left = pop(); push(left op right); }", explanation: "Pop right then left operand, compute result, and push it back." },
      { id: "done", text: "return pop(valStack);", explanation: "Final value remaining on stack is the expression result." },
    ],
  },
  "stack_app_eval_prefix": {
    id: "stack_app_eval_prefix",
    topic: "stacks",
    operationName: "EVAL_PREFIX",
    title: "APP: Prefix Expression Evaluation",
    lines: [
      { id: "init", text: "valStack = []; scanRightToLeft(tokens);", explanation: "Scan prefix tokens from right to left." },
      { id: "push_num", text: "if (isNumber(tok)) push(valStack, number(tok));", explanation: "Push operand onto stack." },
      { id: "eval_op", text: "else { left = pop(); right = pop(); push(left op right); }", explanation: "Notice right-to-left scan: first popped is LEFT operand!" },
      { id: "done", text: "return pop(valStack);", explanation: "Final item on operand stack is the evaluated answer." },
    ],
  },
  "stack_app_parentheses": {
    id: "stack_app_parentheses",
    topic: "stacks",
    operationName: "PARENTHESES",
    title: "APP: Parenthesis & Bracket Balancing",
    lines: [
      { id: "init", text: "symStack = [];", explanation: "Initialize empty symbol stack." },
      { id: "open", text: "if (ch in '({[') push(symStack, ch);", explanation: "Push opening bracket awaiting a matching closer." },
      { id: "close", text: "else if (ch in ')}]') { if (empty || !match(pop(), ch)) return FALSE; }", explanation: "Pop last opener and verify types match (e.g. '(' matches ')')." },
      { id: "done", text: "return isEmpty(symStack);", explanation: "Balanced if and only if stack ends completely empty." },
    ],
  },
  "stack_app_hanoi": {
    id: "stack_app_hanoi",
    topic: "stacks",
    operationName: "TOWER_OF_HANOI",
    title: "APP: Tower of Hanoi (Call Stack)",
    lines: [
      { id: "init", text: "pushFrame(callStack, Hanoi(n, src, aux, dst));", explanation: "Push initial recursive problem onto the execution call stack." },
      { id: "sub_left", text: "if (n > 1) solve(n - 1, src, dst, aux);", explanation: "Recursively move top n - 1 smaller disks out of the way to auxiliary rod." },
      { id: "move_disk", text: "moveDisk(src -> dst); // Largest exposed disk", explanation: "Pop/push single disk directly from source rod stack to target rod stack." },
      { id: "sub_right", text: "if (n > 1) solve(n - 1, aux, src, dst);", explanation: "Move the n - 1 disks from auxiliary rod onto destination rod." },
      { id: "done", text: "return; // Frame popped (2^N - 1 moves total)", explanation: "All recursive call frames unwound cleanly." },
    ],
  },
  // ==========================================
  // QUEUE ALGORITHMS (Linear, Linked, Circular, Deque, Priority)
  // ==========================================
  "queue_linear_enqueue": {
    id: "queue_linear_enqueue",
    topic: "queues",
    operationName: "LINEAR_ENQUEUE",
    title: "LINEAR ARRAY: Enqueue",
    lines: [
      { id: "check_full", text: "if (rear == capacity - 1) return FULL_ERROR;", explanation: "Check if rear reached the physical array boundary (false overflow if front > 0)." },
      { id: "first_init", text: "if (front == -1) front = 0;", explanation: "When inserting into an empty queue, activate front at index 0." },
      { id: "update_rear", text: "rear = rear + 1;", explanation: "Advance rear index to the next sequential array slot." },
      { id: "write_slot", text: "queue[rear] = value;", explanation: "Write the incoming value into array slot queue[rear]." },
      { id: "done", text: "return SUCCESS;", explanation: "Enqueue completed in O(1) time." },
    ],
  },
  "queue_linear_dequeue": {
    id: "queue_linear_dequeue",
    topic: "queues",
    operationName: "LINEAR_DEQUEUE",
    title: "LINEAR ARRAY: Dequeue",
    lines: [
      { id: "check_empty", text: "if (front == -1 || front > rear) return UNDERFLOW;", explanation: "Reject dequeue if the queue contains no active elements." },
      { id: "read_val", text: "val = queue[front];", explanation: "Read the oldest item waiting at queue[front]." },
      { id: "update_front", text: "front = front + 1;", explanation: "Advance front forward, leaving the old slot vacated and unused." },
      { id: "reset_empty", text: "if (front > rear) { front = -1; rear = -1; }", explanation: "Reset markers only if that was the final item in the queue." },
      { id: "done", text: "return val;", explanation: "Dequeue completed in O(1) time." },
    ],
  },
  "queue_linear_status": {
    id: "queue_linear_status",
    topic: "queues",
    operationName: "QUEUE_STATUS",
    title: "QUEUE: Peek / Empty / Full / Display",
    lines: [
      { id: "check_status", text: "if (isEmpty()) return EMPTY;", explanation: "Inspect empty / full bounds before reading endpoints." },
      { id: "peek_val", text: "read queue[front] / queue[rear];", explanation: "Read target endpoint without removing any element." },
      { id: "visit_slot", text: "for (i = front -> rear) visit(queue[i]);", explanation: "Traverse from FRONT to REAR in FIFO order." },
      { id: "done", text: "return;", explanation: "Inspection finished without mutating the queue." },
    ],
  },
  "queue_linked_enqueue": {
    id: "queue_linked_enqueue",
    topic: "queues",
    operationName: "LINKED_ENQUEUE",
    title: "LINKED QUEUE: Enqueue",
    lines: [
      { id: "alloc", text: "newNode = malloc(sizeof(Node)); newNode->data = val;", explanation: "Allocate a heap node storing data and next = NULL." },
      { id: "link_rear", text: "if (front == NULL) front = rear = newNode; else rear->next = newNode;", explanation: "Attach new node after current rear (or initialize front if empty)." },
      { id: "update_rear", text: "rear = newNode;", explanation: "Move rear pointer to the newly appended tail node." },
      { id: "done", text: "return SUCCESS;", explanation: "Dynamic O(1) enqueue with no fixed capacity limit." },
    ],
  },
  "queue_linked_dequeue": {
    id: "queue_linked_dequeue",
    topic: "queues",
    operationName: "LINKED_DEQUEUE",
    title: "LINKED QUEUE: Dequeue",
    lines: [
      { id: "check_empty", text: "if (front == NULL) return UNDERFLOW;", explanation: "Cannot dequeue when front pointer is NULL." },
      { id: "save_temp", text: "temp = front; val = temp->data;", explanation: "Capture old front node and read its value before relinking." },
      { id: "update_front", text: "front = front->next;", explanation: "Advance front pointer to the second node in line." },
      { id: "reset_rear", text: "if (front == NULL) rear = NULL;", explanation: "Clear rear to NULL when removing the sole remaining node." },
      { id: "free_node", text: "free(temp); return val;", explanation: "Release old front node heap memory to prevent leaks." },
    ],
  },
  "queue_linked_status": {
    id: "queue_linked_status",
    topic: "queues",
    operationName: "LINKED_STATUS",
    title: "LINKED QUEUE: Peek & Display",
    lines: [
      { id: "check_status", text: "if (front == NULL) return EMPTY;", explanation: "Check whether linked queue has at least one node." },
      { id: "visit_slot", text: "curr = front; while (curr) { visit(curr); curr = curr->next; }", explanation: "Walk pointer chain from front to rear." },
      { id: "done", text: "return;", explanation: "Traversal complete." },
    ],
  },
  "queue_circular_enqueue": {
    id: "queue_circular_enqueue",
    topic: "queues",
    operationName: "CIRCULAR_ENQUEUE",
    title: "CIRCULAR QUEUE: Modulo Enqueue",
    lines: [
      { id: "check_full", text: "if ((rear + 1) % cap == front) return OVERFLOW;", explanation: "Queue is full when next wrapped slot collides with front." },
      { id: "first_init", text: "if (front == -1) front = rear = 0;", explanation: "For an empty queue, place both front and rear at slot 0." },
      { id: "update_rear", text: "else rear = (rear + 1) % cap;", explanation: "Wrap rear around to slot 0 using modulo arithmetic." },
      { id: "write_slot", text: "queue[rear] = value;", explanation: "Store value into the circular buffer at queue[rear]." },
      { id: "done", text: "return SUCCESS;", explanation: "Freed front slots reused without shifting array elements." },
    ],
  },
  "queue_circular_dequeue": {
    id: "queue_circular_dequeue",
    topic: "queues",
    operationName: "CIRCULAR_DEQUEUE",
    title: "CIRCULAR QUEUE: Modulo Dequeue",
    lines: [
      { id: "check_empty", text: "if (front == -1) return UNDERFLOW;", explanation: "Empty queue cannot be dequeued." },
      { id: "read_val", text: "val = queue[front]; queue[front] = NULL;", explanation: "Read oldest item and vacate queue[front] for later reuse." },
      { id: "single_reset", text: "if (front == rear) { front = -1; rear = -1; }", explanation: "If dequeuing the sole remaining element, reset queue to empty." },
      { id: "update_front", text: "else front = (front + 1) % cap;", explanation: "Advance front clockwise using modulo wraparound." },
      { id: "done", text: "return val;", explanation: "O(1) circular dequeue finished." },
    ],
  },
  "queue_deque_insert_front": {
    id: "queue_deque_insert_front",
    topic: "queues",
    operationName: "DEQUE_INSERT_FRONT",
    title: "DEQUE: Insert Front",
    lines: [
      { id: "check_full", text: "if (size == capacity) return OVERFLOW;", explanation: "Verify free capacity exists in the double-ended circular array." },
      { id: "wrap_front", text: "front = (front - 1 + capacity) % capacity;", explanation: "Step front backward counterclockwise with positive modulo wraparound." },
      { id: "write_slot", text: "deque[front] = value;", explanation: "Insert new element directly at the new FRONT slot." },
      { id: "done", text: "return SUCCESS;", explanation: "Insert-at-front completed in O(1) time." },
    ],
  },
  "queue_deque_delete_rear": {
    id: "queue_deque_delete_rear",
    topic: "queues",
    operationName: "DEQUE_DELETE_REAR",
    title: "DEQUE: Delete Rear",
    lines: [
      { id: "check_empty", text: "if (size == 0) return UNDERFLOW;", explanation: "Cannot delete rear from an empty deque." },
      { id: "read_val", text: "val = deque[rear]; deque[rear] = NULL;", explanation: "Read and clear element at current REAR index." },
      { id: "wrap_rear", text: "rear = (rear - 1 + capacity) % capacity;", explanation: "Step rear backward modulo capacity (or reset if empty)." },
      { id: "done", text: "return val;", explanation: "Delete-at-rear completed in O(1) time." },
    ],
  },
  "queue_priority_enqueue": {
    id: "queue_priority_enqueue",
    topic: "queues",
    operationName: "PRIORITY_ENQUEUE",
    title: "PRIORITY QUEUE: Sorted Insert (Min Priority #)",
    lines: [
      { id: "check_full", text: "if (size == capacity) return OVERFLOW;", explanation: "Ensure capacity remains before inserting prioritized item." },
      { id: "compare_prio", text: "while (i >= 0 && prio[i] > newPrio)", explanation: "Compare priorities: lower number means higher urgency (FIFO on ties)." },
      { id: "shift_right", text: "items[i + 1] = items[i]; i--;", explanation: "Shift lower-priority items right to preserve priority order." },
      { id: "write_slot", text: "items[i + 1] = { value, newPrio };", explanation: "Place incoming item at its sorted priority position." },
      { id: "done", text: "return SUCCESS;", explanation: "Highest-priority item sits directly at FRONT." },
    ],
  },
  "queue_priority_dequeue": {
    id: "queue_priority_dequeue",
    topic: "queues",
    operationName: "PRIORITY_DEQUEUE",
    title: "PRIORITY QUEUE: Serve Highest Priority",
    lines: [
      { id: "check_empty", text: "if (size == 0) return UNDERFLOW;", explanation: "Reject dequeue if priority queue is empty." },
      { id: "read_val", text: "top = items[0];", explanation: "Element at FRONT always has the smallest/highest priority number." },
      { id: "update_front", text: "front = front + 1;", explanation: "Remove highest-priority element and expose next urgent item." },
      { id: "done", text: "return top.value;", explanation: "Served highest-priority element." },
    ],
  },
  // ==========================================
  // BINARY SEARCH TREE & TRAVERSAL ALGORITHMS
  // ==========================================
  "tree_create": {
    id: "tree_create",
    topic: "trees",
    operationName: "TREE_CREATE",
    title: "BST: Initialize Empty Tree",
    lines: [
      { id: "init", text: "TreeNode* root = NULL;", explanation: "Start with an empty Binary Search Tree whose root pointer is NULL." },
      { id: "done", text: "return root; // height = -1, size = 0", explanation: "Tree ready for root insertion." },
    ],
  },
  "tree_insert": {
    id: "tree_insert",
    topic: "trees",
    operationName: "BST_INSERT",
    title: "BST: Insert Node",
    lines: [
      { id: "check_null", text: "if (root == NULL) return createNode(value);", explanation: "If tree or branch is NULL, create and attach the new node here." },
      { id: "compare", text: "if (value == curr->data) return DUPLICATE_ERROR;", explanation: "Compare target key with current node (duplicates are rejected)." },
      { id: "branch", text: "curr = (value < curr->data) ? curr->left : curr->right;", explanation: "Descend left for smaller keys, right for larger keys." },
      { id: "alloc_link", text: "parent->child = createNode(value);", explanation: "Allocate new heap node and attach parent's left or right pointer." },
      { id: "done", text: "return root;", explanation: "Insertion preserved BST sorted invariant." },
    ],
  },
  "tree_search": {
    id: "tree_search",
    topic: "trees",
    operationName: "BST_SEARCH",
    title: "BST: Search Key",
    lines: [
      { id: "check_null", text: "if (curr == NULL) return NOT_FOUND;", explanation: "Reaching NULL means the key is absent from the BST." },
      { id: "compare", text: "if (target == curr->data) return FOUND;", explanation: "Compare target key against current node value." },
      { id: "branch", text: "curr = (target < curr->data) ? curr->left : curr->right;", explanation: "Eliminate half the tree by taking left or right branch." },
      { id: "found_node", text: "return curr; // Match located", explanation: "Target node found cleanly in O(h) comparisons." },
      { id: "done", text: "return;", explanation: "Search finished." },
    ],
  },
  "tree_delete": {
    id: "tree_delete",
    topic: "trees",
    operationName: "BST_DELETE",
    title: "BST: Delete Node (Leaf / 1-Child / 2-Children)",
    lines: [
      { id: "compare", text: "findNode(root, target); // Descend left or right", explanation: "Compare target key down the BST until locating the target node." },
      { id: "leaf_case", text: "if (!left && !right) { free(node); return NULL; }", explanation: "Case 1 (Leaf): node has 0 children — unlink and free safely." },
      { id: "one_child", text: "if (!left || !right) { child = left ? left : right; free(node); return child; }", explanation: "Case 2 (One Child): promote sole non-NULL child before freeing node." },
      { id: "find_succ", text: "succ = minNode(node->right); // Leftmost in right subtree", explanation: "Case 3 (Two Children): locate smallest key in right subtree (inorder successor)." },
      { id: "replace_val", text: "node->data = succ->data; node->right = delete(node->right, succ->data);", explanation: "Copy successor key into target node, then delete successor node." },
      { id: "done", text: "return root;", explanation: "BST invariant preserved after deletion." },
    ],
  },
  "tree_preorder": {
    id: "tree_preorder",
    topic: "trees",
    operationName: "PREORDER",
    title: "TREE: Preorder Traversal (Root -> L -> R)",
    lines: [
      { id: "check_empty", text: "if (node == NULL) return;", explanation: "Base case: return on empty subtree." },
      { id: "visit_step", text: "visit(node->data); // Emit node first", explanation: "Process/print current node BEFORE descending into children." },
      { id: "recurse_l", text: "preorder(node->left);", explanation: "Traverse left subtree recursively." },
      { id: "recurse_r", text: "preorder(node->right);", explanation: "Traverse right subtree recursively." },
      { id: "done", text: "return;", explanation: "Preorder sequence complete (useful to clone BST shape)." },
    ],
  },
  "tree_inorder": {
    id: "tree_inorder",
    topic: "trees",
    operationName: "INORDER",
    title: "TREE: Inorder Traversal (L -> Root -> R)",
    lines: [
      { id: "check_empty", text: "if (node == NULL) return;", explanation: "Base case: return when child is NULL." },
      { id: "go_left", text: "inorder(node->left); // Descend left first", explanation: "Explore entire left subtree (smaller keys) first." },
      { id: "visit_step", text: "visit(node->data); // Emit sorted node", explanation: "Visit node in between left and right subtrees -> ascending order!" },
      { id: "go_right", text: "inorder(node->right);", explanation: "Explore right subtree (larger keys)." },
      { id: "done", text: "return;", explanation: "Inorder traversal yields sorted BST keys." },
    ],
  },
  "tree_postorder": {
    id: "tree_postorder",
    topic: "trees",
    operationName: "POSTORDER",
    title: "TREE: Postorder Traversal (L -> R -> Root)",
    lines: [
      { id: "check_empty", text: "if (node == NULL) return;", explanation: "Base case: stop at NULL leaf edges." },
      { id: "go_children", text: "postorder(node->left); postorder(node->right);", explanation: "Visit BOTH left and right subtrees before parent." },
      { id: "visit_step", text: "visit(node->data); // Parent visited last", explanation: "Emit parent only after all descendants finish (ideal for tree free())." },
      { id: "done", text: "return;", explanation: "Postorder traversal complete." },
    ],
  },
  "tree_levelorder": {
    id: "tree_levelorder",
    topic: "trees",
    operationName: "LEVELORDER",
    title: "TREE: Level-Order Traversal (BFS Queue)",
    lines: [
      { id: "check_empty", text: "if (root == NULL) return; enqueue(q, root);", explanation: "Seed FIFO queue with root node at level 0." },
      { id: "visit_step", text: "curr = dequeue(q); visit(curr->data);", explanation: "Dequeue front node and emit in breadth-first top-to-bottom order." },
      { id: "enqueue_kids", text: "if (curr->left) enqueue(curr->left); if (curr->right) enqueue(curr->right);", explanation: "Push non-NULL left and right children onto queue rear." },
      { id: "done", text: "return; // Repeat while !empty(q)", explanation: "All levels visited left-to-right." },
    ],
  },
  // ==========================================
  // BINARY HEAP & HEAP SORT ALGORITHMS
  // ==========================================
  "heap_create": {
    id: "heap_create",
    topic: "heaps",
    operationName: "HEAP_CREATE",
    title: "HEAP: Initialize Empty Heap",
    lines: [
      { id: "init", text: "heap.size = 0; heap.capacity = cap;", explanation: "Create an empty complete binary tree backed by a 0-indexed array." },
      { id: "done", text: "return heap;", explanation: "Heap ready for insertion or bottom-up build." },
    ],
  },
  "heap_insert": {
    id: "heap_insert",
    topic: "heaps",
    operationName: "HEAP_INSERT",
    title: "HEAP: Insert & Sift-Up (Heapify-Up)",
    lines: [
      { id: "check_full", text: "if (size == capacity) return OVERFLOW;", explanation: "Verify array space remains before appending." },
      { id: "append", text: "i = size++; heap[i] = value;", explanation: "Place incoming value at next complete-tree leaf slot heap[size - 1]." },
      { id: "compare_up", text: "while (i > 0 && violates(heap[(i - 1)/2], heap[i]))", explanation: "Compare child at index i with parent at (i - 1) / 2." },
      { id: "swap_up", text: "swap(heap[i], heap[parent]); i = parent;", explanation: "Bubble element upward until heap order property is restored." },
      { id: "done", text: "return SUCCESS;", explanation: "Insertion completed in O(log n) worst-case swaps." },
    ],
  },
  "heap_extract": {
    id: "heap_extract",
    topic: "heaps",
    operationName: "HEAP_EXTRACT",
    title: "HEAP: Extract Root & Sift-Down (Heapify-Down)",
    lines: [
      { id: "check_empty", text: "if (size == 0) return UNDERFLOW;", explanation: "Reject extraction when heap has zero elements." },
      { id: "read_root", text: "rootVal = heap[0]; // Capture min or max root", explanation: "Read highest/lowest key sitting at root index 0." },
      { id: "move_last", text: "heap[0] = heap[--size];", explanation: "Move last complete-tree leaf to index 0 to preserve complete shape." },
      { id: "compare_down", text: "pick best of (curr, 2*curr + 1, 2*curr + 2);", explanation: "Compare current node with its left (2i+1) and right (2i+2) children." },
      { id: "swap_down", text: "if (best != curr) { swap(heap[curr], heap[best]); curr = best; }", explanation: "Sift downward toward the stronger child until heap order holds." },
      { id: "done", text: "return rootVal;", explanation: "Extraction finished in O(log n) time." },
    ],
  },
  "heap_build": {
    id: "heap_build",
    topic: "heaps",
    operationName: "BUILD_HEAP",
    title: "HEAP: Bottom-Up Build Heap (Floyd O(n))",
    lines: [
      { id: "start_internal", text: "for (i = (n / 2) - 1; i >= 0; i--)", explanation: "Skip leaves — start at the last internal node (n / 2) - 1." },
      { id: "compare_down", text: "compare heap[i] with children 2i+1 and 2i+2;", explanation: "Check if subtree rooted at index i violates heap order." },
      { id: "swap_down", text: "swap(heap[i], heap[best]); heapifyDown(best);", explanation: "Sift down to turn subtree into a valid Max/Min Heap." },
      { id: "done", text: "return heap; // O(n) total work", explanation: "Entire array satisfies the heap invariant." },
    ],
  },
  "heap_heapsort": {
    id: "heap_heapsort",
    topic: "heaps",
    operationName: "HEAPSORT",
    title: "HEAP SORT: Build + Repeated Root Extraction",
    lines: [
      { id: "build_phase", text: "buildHeap(arr, n); // Phase 1: bottom-up O(n)", explanation: "Organize unsorted array into a valid binary heap." },
      { id: "extract_swap", text: "swap(arr[0], arr[--heapSize]);", explanation: "Move heap root into next slot of the growing sorted suffix." },
      { id: "compare_down", text: "compare arr[curr] with children < heapSize;", explanation: "Heapify down ONLY within active heap [0 .. heapSize - 1]." },
      { id: "swap_down", text: "swap(arr[curr], arr[best]);", explanation: "Restore root invariant before next extraction." },
      { id: "done", text: "return arr; // In-place O(n log n)", explanation: "All elements placed into final sorted array order." },
    ],
  },
  "heap_status": {
    id: "heap_status",
    topic: "heaps",
    operationName: "HEAP_PEEK_DISPLAY",
    title: "HEAP: Peek Root & Level-Order Display",
    lines: [
      { id: "check_empty", text: "if (size == 0) return UNDERFLOW;", explanation: "Verify heap is non-empty before inspecting root." },
      { id: "peek_root", text: "return heap[0]; // O(1) root inspection", explanation: "Read Max/Min root at index 0 without modifying heap." },
      { id: "visit_item", text: "for (i = 0; i < size; i++) visit(heap[i]);", explanation: "Inspect complete binary tree level by level across array slots." },
      { id: "done", text: "return;", explanation: "Inspection finished without mutating heap." },
    ],
  },
  // ==========================================
  // ADVANCED TREES (AVL, B-Tree, B+ Tree, Splay, Trie)
  // ==========================================
  "adv_avl_insert": {
    id: "adv_avl_insert",
    topic: "advanced_trees",
    operationName: "AVL_INSERT",
    title: "AVL: Insert & Rebalance (LL / RR / LR / RL)",
    lines: [
      { id: "compare", text: "if (key < n->key) insert(n->left); else insert(n->right);", explanation: "Descend BST path comparing incoming key against each node." },
      { id: "alloc", text: "node = createAVL(key); height = 1;", explanation: "Allocate leaf node with initial height 1 (balance factor = 0)." },
      { id: "update_bf", text: "bf = height(left) - height(right);", explanation: "Recompute height & balance factor unwinding back toward root." },
      { id: "rotate", text: "if (|bf| > 1) apply LL / RR / LR / RL rotation;", explanation: "Execute single (LL/RR) or double (LR/RL) rotation to restore |BF| <= 1." },
      { id: "done", text: "return root;", explanation: "All ancestors now satisfy AVL height balance." },
    ],
  },
  "adv_avl_delete": {
    id: "adv_avl_delete",
    topic: "advanced_trees",
    operationName: "AVL_DELETE",
    title: "AVL: Delete & Rebalance",
    lines: [
      { id: "compare", text: "locate target node via BST comparisons;", explanation: "Compare target key along BST path." },
      { id: "release", text: "remove leaf/1-child or swap inorder successor;", explanation: "Delete node safely using BST replacement rule." },
      { id: "update_bf", text: "bf = height(left) - height(right);", explanation: "Recalculate heights and balance factors moving upward." },
      { id: "rotate", text: "if (|bf| > 1) rebalance(node);", explanation: "Perform LL/RR/LR/RL rotation if deletion unbalances ancestor." },
      { id: "done", text: "return root;", explanation: "Deletion & rebalancing complete." },
    ],
  },
  "adv_avl_search": {
    id: "adv_avl_search",
    topic: "advanced_trees",
    operationName: "AVL_SEARCH",
    title: "AVL: Balanced O(log n) Search",
    lines: [
      { id: "compare", text: "if (target == curr->key) return FOUND;", explanation: "Compare target against current node key." },
      { id: "visit", text: "curr = (target < curr->key) ? left : right;", explanation: "Height guarantee ensures <= 1.44 log2(n) comparisons." },
      { id: "done", text: "return result;", explanation: "Search finished." },
    ],
  },
  "adv_btree_insert": {
    id: "adv_btree_insert",
    topic: "advanced_trees",
    operationName: "BTREE_INSERT",
    title: "B-TREE: Insert & Split Overflowing Node",
    lines: [
      { id: "visit", text: "descend sorted child range to target leaf;", explanation: "Select child pointer whose key interval brackets incoming key." },
      { id: "alloc", text: "insertSorted(leaf->keys, key);", explanation: "Place key in ascending order inside the multi-key leaf." },
      { id: "split", text: "if (node->n == order) promoteMedianAndSplit();", explanation: "Promote median key upward to parent and split keys left/right." },
      { id: "done", text: "return root;", explanation: "All B-Tree height & multi-key invariants preserved." },
    ],
  },
  "adv_btree_delete": {
    id: "adv_btree_delete",
    topic: "advanced_trees",
    operationName: "BTREE_DELETE",
    title: "B-TREE: Delete (Borrow / Merge)",
    lines: [
      { id: "release", text: "remove key from leaf (or replace internal w/ pred);", explanation: "Remove key from leaf or swap with inorder predecessor first." },
      { id: "redistribute", text: "if (sibling->n > minKeys) borrowViaParent();", explanation: "Redistribute a key from richer adjacent sibling through parent separator." },
      { id: "merge", text: "else merge(left, parentSep, right);", explanation: "Combine underfull child, parent separator, and sibling into one node." },
      { id: "done", text: "return root;", explanation: "Minimum key count preserved across tree." },
    ],
  },
  "adv_btree_search": {
    id: "adv_btree_search",
    topic: "advanced_trees",
    operationName: "BTREE_SEARCH",
    title: "B-TREE: Multi-Key Search",
    lines: [
      { id: "compare", text: "scan sorted keys[] inside node;", explanation: "Compare target against sorted keys inside current disk block/node." },
      { id: "visit", text: "descend child[i] if not found in node;", explanation: "Follow child pointer bracketing target key." },
      { id: "done", text: "return found;", explanation: "Multi-way search completed." },
    ],
  },
  "adv_bplus_insert": {
    id: "adv_bplus_insert",
    topic: "advanced_trees",
    operationName: "BPLUS_INSERT",
    title: "B+ TREE: Insert & Linked-Leaf Split",
    lines: [
      { id: "visit", text: "route via internal separators (key >= sep -> right);", explanation: "Traverse internal routing nodes down to leaf layer." },
      { id: "alloc", text: "insertSorted(leaf->keys, key);", explanation: "Store actual key inside linked leaf node." },
      { id: "split", text: "if (leaf->n == order) copyUp(newLeaf[0]); link next;", explanation: "Split leaf, chain left->next = right->next link, and copy separator up." },
      { id: "done", text: "return root;", explanation: "All leaves remain linked in ascending order." },
    ],
  },
  "adv_bplus_scan": {
    id: "adv_bplus_scan",
    topic: "advanced_trees",
    operationName: "BPLUS_SCAN",
    title: "B+ TREE: Range Scan via Leaf Links",
    lines: [
      { id: "visit", text: "locate first leaf >= startKey;", explanation: "Drop down to starting leaf holding lower-bound key." },
      { id: "leaf_step", text: "while (leaf != NULL) { emit keys; leaf = leaf->next; }", explanation: "Walk linked leaf->next pointers sequentially without re-descending root." },
      { id: "done", text: "return scanResults;", explanation: "Range scan complete in O(log n + k) steps." },
    ],
  },
  "adv_bplus_delete": {
    id: "adv_bplus_delete",
    topic: "advanced_trees",
    operationName: "BPLUS_DELETE",
    title: "B+ TREE: Delete & Maintain Leaf Links",
    lines: [
      { id: "release", text: "delete key from target leaf;", explanation: "Remove target key directly from leaf block." },
      { id: "redistribute", text: "if (underflow && sibling rich) borrowLeafKey();", explanation: "Borrow adjacent leaf key & update parent routing separator." },
      { id: "merge", text: "else mergeLeaves(); left->next = right->next;", explanation: "Merge underfull leaves while keeping next pointer chain unbroken." },
      { id: "done", text: "return root;", explanation: "B+ leaf chain invariant intact." },
    ],
  },
  "adv_splay_ops": {
    id: "adv_splay_ops",
    topic: "advanced_trees",
    operationName: "SPLAY_OPS",
    title: "SPLAY TREE: Access & Zig / Zig-Zig / Zig-Zag",
    lines: [
      { id: "compare", text: "descend BST to target (or last visited node);", explanation: "Walk BST path tracking deepest visited node." },
      { id: "zig", text: "if (parent == root) rotateZig(parent);", explanation: "Single rotation when target is a direct child of root." },
      { id: "zig_zig", text: "if (sameSide) rotate(grandparent); rotate(parent);", explanation: "Double top-down Zig-Zig rotation when node & parent align left-left or right-right." },
      { id: "zig_zag", text: "if (oppositeSides) rotate(parent); rotate(grandparent);", explanation: "Double Zig-Zag rotation when node & parent bend left-right or right-left." },
      { id: "done", text: "return newRoot; // Accessed node now at root", explanation: "Splaying moved accessed key to root." },
    ],
  },
  "adv_splay_delete": {
    id: "adv_splay_delete",
    topic: "advanced_trees",
    operationName: "SPLAY_DELETE",
    title: "SPLAY TREE: Splay & Split-Join Delete",
    lines: [
      { id: "compare", text: "splay target to root;", explanation: "Bring target (or closest node) up to root via Zig/Zig-Zig/Zig-Zag." },
      { id: "release", text: "L = root->left; R = root->right; free(root);", explanation: "Split into left and right subtrees and release target node." },
      { id: "zig", text: "splay max(L) to root of L; L->right = R;", explanation: "Lift maximum key of left subtree and attach right subtree." },
      { id: "done", text: "return L;", explanation: "Splay deletion finished." },
    ],
  },
  "adv_trie_insert": {
    id: "adv_trie_insert",
    topic: "advanced_trees",
    operationName: "TRIE_INSERT",
    title: "TRIE: Insert Word Character-by-Character",
    lines: [
      { id: "visit", text: "if (curr->child[ch]) reuse existing branch;", explanation: "Share common prefix nodes already allocated in Trie." },
      { id: "alloc", text: "else curr->child[ch] = createNode(ch);", explanation: "Allocate missing child node for next character." },
      { id: "mark", text: "curr->is_end = true;", explanation: "Mark terminal character node so exact search succeeds." },
      { id: "done", text: "return;", explanation: "Word inserted in O(length) time." },
    ],
  },
  "adv_trie_search": {
    id: "adv_trie_search",
    topic: "advanced_trees",
    operationName: "TRIE_SEARCH",
    title: "TRIE: Exact Word vs Prefix Check",
    lines: [
      { id: "visit", text: "for (ch in word) follow curr->child[ch];", explanation: "Step down character edges from root." },
      { id: "mark", text: "return curr != NULL && (isPrefix || curr->is_end);", explanation: "Exact search requires is_end == true; prefix search accepts any existing path." },
      { id: "done", text: "return result;", explanation: "Lookup finished in O(length) time." },
    ],
  },
  "adv_trie_delete": {
    id: "adv_trie_delete",
    topic: "advanced_trees",
    operationName: "TRIE_DELETE",
    title: "TRIE: Unmark Terminal & Prune Unused Suffix",
    lines: [
      { id: "unmark", text: "curr->is_end = false;", explanation: "Clear terminal word marker at end of deleted word." },
      { id: "prune", text: "if (!curr->is_end && noChildren(curr)) free(curr);", explanation: "Unwind bottom-up freeing unshared nodes without touching sibling prefixes." },
      { id: "done", text: "return;", explanation: "Word deleted cleanly while preserving shared prefixes." },
    ],
  },

  // ==========================================
  // TOPIC 11: GRAPHS ALGORITHMS
  // ==========================================
  "graph_create": {
    id: "graph_create",
    topic: "graphs",
    operationName: "CREATE",
    title: "GRAPH: Initialize Vertices & Representations",
    lines: [
      { id: "init", text: "init adjMatrix[V][V] = 0/INF; clear adjList[];", explanation: "Configure directed/undirected & weighted/unweighted flags and allocate starter vertices." },
      { id: "done", text: "return graph;", explanation: "Adjacency Matrix and Adjacency List synchronized." },
    ],
  },
  "graph_add_vertex": {
    id: "graph_add_vertex",
    topic: "graphs",
    operationName: "ADD_VERTEX",
    title: "GRAPH: Add Vertex",
    lines: [
      { id: "validate", text: "check bounds && !active[u];", explanation: "Ensure vertex index is within capacity and not already active." },
      { id: "alloc", text: "active[u] = 1; init adjList[u] = [];", explanation: "Register vertex row/column in Adjacency Matrix and slot in Adjacency List." },
      { id: "done", text: "return true;", explanation: "Vertex V_u ready for edge connections." },
    ],
  },
  "graph_remove_vertex": {
    id: "graph_remove_vertex",
    topic: "graphs",
    operationName: "REMOVE_VERTEX",
    title: "GRAPH: Remove Vertex & Incident Edges",
    lines: [
      { id: "validate", text: "check active[u];", explanation: "Verify target vertex exists in the graph." },
      { id: "clear_edges", text: "clear row u, col u; active[u] = 0;", explanation: "Delete every incoming and outgoing edge touching V_u before removing vertex." },
      { id: "done", text: "return true;", explanation: "Vertex removed cleanly without dangling edges." },
    ],
  },
  "graph_add_edge": {
    id: "graph_add_edge",
    topic: "graphs",
    operationName: "ADD_EDGE",
    title: "GRAPH: Add Edge (Matrix & List)",
    lines: [
      { id: "validate", text: "validate active(u, v) && !dup && weight >= 0;", explanation: "Guard against missing vertices, duplicate edges, and negative weights." },
      { id: "assign", text: "adj[u][v] = w; append(adjList[u], v, w);", explanation: "Record directed edge or weighted arc u -> v." },
      { id: "symmetrize", text: "if (!directed) adj[v][u] = w;", explanation: "Mirror symmetric entry v -> u when graph is undirected." },
      { id: "done", text: "return true;", explanation: "Edge committed to Adjacency Matrix and List." },
    ],
  },
  "graph_remove_edge": {
    id: "graph_remove_edge",
    topic: "graphs",
    operationName: "REMOVE_EDGE",
    title: "GRAPH: Remove Edge",
    lines: [
      { id: "validate", text: "check active(u, v) && edgeExists(u, v);", explanation: "Confirm both endpoints exist and edge u-v is present." },
      { id: "clear", text: "adj[u][v] = 0; if (!directed) adj[v][u] = 0;", explanation: "Clear matrix entries and remove neighbor from Adjacency List." },
      { id: "done", text: "return true;", explanation: "Edge removed from graph." },
    ],
  },
  "graph_bfs": {
    id: "graph_bfs",
    topic: "graphs",
    operationName: "BFS",
    title: "GRAPH: Breadth-First Search (Queue)",
    lines: [
      { id: "enqueue", text: "visited[v] = 1; enqueue(Q, v);", explanation: "Mark vertex visited immediately upon enqueue so it enters frontier once." },
      { id: "dequeue", text: "while (!empty(Q)) u = dequeue(Q);", explanation: "Pop front vertex from FIFO Queue to expand current distance layer." },
      { id: "check_edge", text: "for (nb in adjList[u]) inspect(u, nb);", explanation: "Examine each outgoing neighbor of u in ascending order." },
      { id: "done", text: "return traversalOrder;", explanation: "All vertices reachable from source visited level-by-level." },
    ],
  },
  "graph_dfs": {
    id: "graph_dfs",
    topic: "graphs",
    operationName: "DFS",
    title: "GRAPH: Depth-First Search (Recursion Stack)",
    lines: [
      { id: "push", text: "push(CallStack, u);", explanation: "Push current vertex onto recursion stack." },
      { id: "visit", text: "visited[u] = 1; record(u);", explanation: "Mark vertex visited and append to DFS traversal order." },
      { id: "check_edge", text: "for (nb in adjList[u]) if (!visited[nb]) dfs(nb);", explanation: "Recurse deep down the first unvisited neighbor branch." },
      { id: "pop", text: "pop(CallStack, u); // backtrack", explanation: "Exhausted neighbors — pop u and backtrack to caller." },
      { id: "done", text: "return traversalOrder;", explanation: "All reachable paths explored depth-first." },
    ],
  },
  "graph_cycle_directed": {
    id: "graph_cycle_directed",
    topic: "graphs",
    operationName: "CYCLE_DETECT_DIRECTED",
    title: "GRAPH: Directed Cycle Detection (3-Color DFS)",
    lines: [
      { id: "visit", text: "color[u] = VISITING (1); // active stack", explanation: "Mark u as VISITING while its DFS frame remains active." },
      { id: "check_edge", text: "for (nb in adjList[u]) check color[nb];", explanation: "Inspect directed neighbor color[nb]." },
      { id: "back_edge", text: "if (color[nb] == VISITING) return CYCLE;", explanation: "Edge into an active stack ancestor is a directed back edge -> cycle!" },
      { id: "done", text: "color[u] = DONE (2); return result;", explanation: "Finish component sweep without false DAG positives." },
    ],
  },
  "graph_cycle_undirected": {
    id: "graph_cycle_undirected",
    topic: "graphs",
    operationName: "CYCLE_DETECT_UNDIRECTED",
    title: "GRAPH: Undirected Cycle Detection (Parent-Aware)",
    lines: [
      { id: "visit", text: "visited[u] = 1;", explanation: "Mark current undirected vertex visited while carrying parent." },
      { id: "check_edge", text: "for (nb in adjList[u]) check nb vs parent;", explanation: "Inspect incident undirected neighbors." },
      { id: "cycle", text: "if (visited[nb] && (nb != parent || nb == u)) return CYCLE;", explanation: "Visited neighbor other than immediate DFS parent proves a cycle." },
      { id: "done", text: "return hasCycle;", explanation: "Cycle sweep across all components finished." },
    ],
  },
  "graph_components": {
    id: "graph_components",
    topic: "graphs",
    operationName: "CONNECTED_COMPONENTS",
    title: "GRAPH: Connected Components Discovery",
    lines: [
      { id: "sweep", text: "for (v in vertices) if (!visited[v]) newComponent++;", explanation: "Scan every vertex so disconnected islands are discovered." },
      { id: "assign", text: "traverse component BFS & set comp[u] = id;", explanation: "Label every reachable vertex in the current connected component." },
      { id: "done", text: "return components, count;", explanation: "All connected components partitioned." },
    ],
  },
  "graph_dijkstra": {
    id: "graph_dijkstra",
    topic: "graphs",
    operationName: "DIJKSTRA",
    title: "GRAPH: Dijkstra Shortest Path",
    lines: [
      { id: "check_neg", text: "guard non-negative edges; dist[src] = 0;", explanation: "Reject any negative weight and initialize source distance to 0." },
      { id: "pick_min", text: "u = unsettled vertex with min(dist[u]); settled[u] = 1;", explanation: "Greedily finalize the closest reachable unsettled vertex." },
      { id: "check_edge", text: "for (edge(u, v, w)) inspect dist[u] + w;", explanation: "Compare candidate path through u against current dist[v]." },
      { id: "relax", text: "if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; pred[v] = u; }", explanation: "Relax edge u->v when a shorter path is found." },
      { id: "done", text: "return dist[], pred[];", explanation: "Shortest distances computed (unreachable stay INF)." },
    ],
  },

  // ==========================================
  // TOPIC 12: HASHING ALGORITHMS
  // ==========================================
  "hash_create": {
    id: "hash_create",
    topic: "hashing",
    operationName: "CREATE",
    title: "HASHING: Initialize Table & Capacity",
    lines: [
      { id: "init", text: "alloc slots[0..capacity-1] = EMPTY; size = 0;", explanation: "Allocate bucket array with prime capacity and zero entries." },
      { id: "done", text: "return table;", explanation: "Hash table ready (load factor = 0.00)." },
    ],
  },
  "hash_chaining_insert": {
    id: "hash_chaining_insert",
    topic: "hashing",
    operationName: "CHAINING_INSERT",
    title: "SEPARATE CHAINING: Hash & Append Node",
    lines: [
      { id: "hash", text: "idx = ((key % cap) + cap) % cap;", explanation: "Compute non-negative bucket index using modulo hash function." },
      { id: "collision", text: "if (buckets[idx] != NULL) collisionDetected();", explanation: "Bucket already contains chain nodes; traverse chain to resolve." },
      { id: "visit_chain", text: "while (cur) { if (cur->key == key) error(DUP); cur = cur->next; }", explanation: "Walk bucket linked list checking for duplicate keys." },
      { id: "alloc_chain", text: "node = malloc(key, val); tail->next = node;", explanation: "Allocate new linked-list node and append to bucket chain." },
      { id: "done", text: "return size, loadFactor;", explanation: "Key stored cleanly in bucket chain without probing other slots." },
    ],
  },
  "hash_chaining_search": {
    id: "hash_chaining_search",
    topic: "hashing",
    operationName: "CHAINING_SEARCH",
    title: "SEPARATE CHAINING: Bucket & Chain Search",
    lines: [
      { id: "hash", text: "idx = ((key % cap) + cap) % cap;", explanation: "Jump directly to target bucket index in O(1)." },
      { id: "visit_chain", text: "for (cur = buckets[idx]; cur; cur = cur->next) compare(cur->key);", explanation: "Traverse linked-list nodes in bucket until key matches or NULL." },
      { id: "done", text: "return found;", explanation: "Search finished along target bucket chain." },
    ],
  },
  "hash_chaining_delete": {
    id: "hash_chaining_delete",
    topic: "hashing",
    operationName: "CHAINING_DELETE",
    title: "SEPARATE CHAINING: Unlink Chain Node",
    lines: [
      { id: "hash", text: "idx = ((key % cap) + cap) % cap;", explanation: "Compute target bucket index for key removal." },
      { id: "visit_chain", text: "locate cur with prev pointer in buckets[idx];", explanation: "Traverse chain keeping previous pointer so links stay connected." },
      { id: "unlink_chain", text: "if (prev) prev->next = cur->next; else buckets[idx] = cur->next; free(cur);", explanation: "Rewire head or predecessor next pointer and free chain node." },
      { id: "done", text: "return size--;", explanation: "Chain integrity preserved after deletion." },
    ],
  },
  "hash_open_insert": {
    id: "hash_open_insert",
    topic: "hashing",
    operationName: "OPEN_INSERT",
    title: "OPEN ADDRESSING: Probe & Resolve Collisions",
    lines: [
      { id: "hash", text: "h1 = posMod(key, cap); h2 = R - (|key| % R);", explanation: "Compute primary hash index (and secondary step h2 for Double Hashing)." },
      { id: "collision", text: "if (slot[idx] == OCCUPIED) recordCollision();", explanation: "Occupied slot with different key triggers next collision probe." },
      { id: "probe", text: "idx = (h1 + offset(i)) % cap; // wraparound safe", explanation: "Advance probe sequence (+i, +i^2, or +i*h2) saving first TOMBSTONE." },
      { id: "insert_slot", text: "slot[dest] = { OCCUPIED, key, val }; size++;", explanation: "Write entry at first open EMPTY slot (or recycled TOMBSTONE)." },
      { id: "done", text: "return loadFactor;", explanation: "Inserted cleanly inside open-addressing table." },
    ],
  },
  "hash_open_search": {
    id: "hash_open_search",
    topic: "hashing",
    operationName: "OPEN_SEARCH",
    title: "OPEN ADDRESSING: Probe Past Tombstones",
    lines: [
      { id: "hash", text: "h1 = posMod(key, cap);", explanation: "Compute initial probe slot h1." },
      { id: "probe", text: "probe idx: skip TOMBSTONE, check key, stop ONLY on EMPTY;", explanation: "Tombstones never halt search; only an EMPTY slot proves key absent." },
      { id: "done", text: "return found;", explanation: "Open-addressing search complete." },
    ],
  },
  "hash_open_delete": {
    id: "hash_open_delete",
    topic: "hashing",
    operationName: "OPEN_DELETE",
    title: "OPEN ADDRESSING: Delete & Mark Tombstone",
    lines: [
      { id: "hash", text: "h1 = posMod(key, cap);", explanation: "Compute starting slot h1 along key's probe sequence." },
      { id: "probe", text: "probe idx until key matched or EMPTY;", explanation: "Follow exact insertion probe sequence skipping prior tombstones." },
      { id: "tombstone", text: "slot[idx].state = TOMBSTONE; size--; tombstones++;", explanation: "Mark slot TOMBSTONE instead of EMPTY so downstream probes stay reachable!" },
      { id: "done", text: "return;", explanation: "Deleted cleanly without breaking probe chains." },
    ],
  },
  "hash_rehash": {
    id: "hash_rehash",
    topic: "hashing",
    operationName: "REHASH",
    title: "HASH TABLE: Resize & Rehash All Entries",
    lines: [
      { id: "alloc_new", text: "newCap = nextPrime(oldCap); alloc newTable[newCap];", explanation: "Allocate larger prime-sized bucket array and discard tombstones." },
      { id: "rehash_move", text: "for (each occupied entry) insertInto(newTable, key % newCap);", explanation: "Recompute hash index modulo newCap for every live entry." },
      { id: "done", text: "return loadFactor = size / newCap;", explanation: "Load factor reduced cleanly and probe chains shortened." },
    ],
  },
};

export function getAlgorithmForOperation(
  topic:
    | "singly_linked_list"
    | "doubly_linked_list"
    | "circular_linked_list"
    | "polynomial_applications"
    | "stacks"
    | "queues"
    | "trees"
    | "heaps"
    | "advanced_trees"
    | "graphs"
    | "hashing",
  operation: string | number,
  presetId?: string,
): AlgorithmDefinition {
  const opStr = String(operation).toLowerCase();
  const pid = (presetId ?? "").toLowerCase();

  if (topic === "singly_linked_list") {
    if (pid.includes("create")) return ALGORITHM_DEFINITIONS.sll_create;
    if (pid.includes("alloc-first") || pid.includes("insert-front")) return ALGORITHM_DEFINITIONS.sll_insert_front;
    if (pid.includes("connect") || pid.includes("insert-end")) return ALGORITHM_DEFINITIONS.sll_insert_back;
    if (pid.includes("insert-pos")) return ALGORITHM_DEFINITIONS.sll_insert_at;
    if (pid.includes("delete-front")) return ALGORITHM_DEFINITIONS.sll_delete_front;
    if (pid.includes("delete-end")) return ALGORITHM_DEFINITIONS.sll_delete_back;
    if (pid.includes("delete-pos")) return ALGORITHM_DEFINITIONS.sll_delete_at;
    if (pid.includes("search")) return ALGORITHM_DEFINITIONS.sll_search;
    if (pid.includes("traverse")) return ALGORITHM_DEFINITIONS.sll_traverse;
    if (pid.includes("reverse")) return ALGORITHM_DEFINITIONS.sll_reverse;

    // Fallbacks by operation string or code
    if (opStr === "1" || opStr === "insert_front") return ALGORITHM_DEFINITIONS.sll_insert_front;
    if (opStr === "2" || opStr === "insert_back") return ALGORITHM_DEFINITIONS.sll_insert_back;
    if (opStr === "3" || opStr === "insert_at") return ALGORITHM_DEFINITIONS.sll_insert_at;
    if (opStr === "4" || opStr === "delete_front") return ALGORITHM_DEFINITIONS.sll_delete_front;
    if (opStr === "5" || opStr === "delete_back") return ALGORITHM_DEFINITIONS.sll_delete_back;
    if (opStr === "6" || opStr === "delete_at") return ALGORITHM_DEFINITIONS.sll_delete_at;
    if (opStr === "7" || opStr === "search") return ALGORITHM_DEFINITIONS.sll_search;
    if (opStr === "8" || opStr === "traverse") return ALGORITHM_DEFINITIONS.sll_traverse;
    if (opStr === "10" || opStr.includes("reverse")) return ALGORITHM_DEFINITIONS.sll_reverse;

    return ALGORITHM_DEFINITIONS.sll_insert_front;
  }

  if (topic === "doubly_linked_list") {
    if (pid.includes("create-empty") || opStr === "0" || opStr === "create") return ALGORITHM_DEFINITIONS.dll_create;
    if (pid.includes("first-node") || (pid.includes("beginning") && !pid.includes("delete")) || opStr === "1" || opStr === "insert_front") return ALGORITHM_DEFINITIONS.dll_insert_front;
    if (pid.includes("connect") || pid.includes("insert-end") || opStr === "2" || opStr === "insert_back") return ALGORITHM_DEFINITIONS.dll_insert_back;
    if (pid.includes("insert-pos") || opStr === "3" || opStr === "insert_at") return ALGORITHM_DEFINITIONS.dll_insert_at;
    if (pid.includes("delete-from-beginning") || pid.includes("delete-front") || opStr === "4" || opStr === "delete_front") return ALGORITHM_DEFINITIONS.dll_delete_front;
    if (pid.includes("delete-from-end") || pid.includes("delete-back") || opStr === "5" || opStr === "delete_back") return ALGORITHM_DEFINITIONS.dll_delete_back;
    if (pid.includes("delete-at-position") || pid.includes("delete-at") || opStr === "6" || opStr === "delete_at") return ALGORITHM_DEFINITIONS.dll_delete_at;
    if (pid.includes("forward-traversal") || opStr === "8" || opStr === "traverse_forward") return ALGORITHM_DEFINITIONS.dll_traverse_forward;
    if (pid.includes("backward-traversal") || opStr === "9" || opStr === "traverse_backward") return ALGORITHM_DEFINITIONS.dll_traverse_backward;
    if (pid.includes("search") || opStr === "10" || opStr === "search") return ALGORITHM_DEFINITIONS.dll_search;
    if (pid.includes("reverse") || opStr === "14" || opStr.includes("reverse")) return ALGORITHM_DEFINITIONS.dll_reverse;

    return ALGORITHM_DEFINITIONS.dll_insert_front;
  }

  if (topic === "polynomial_applications") {
    if (pid.includes("display") || pid.includes("create") || opStr === "0" || opStr === "1" || opStr === "display" || opStr === "create") {
      return ALGORITHM_DEFINITIONS.poly_display;
    }
    if (pid.includes("sub") || opStr === "3" || opStr === "subtract") {
      return ALGORITHM_DEFINITIONS.poly_subtract;
    }
    if (pid.includes("mul") || opStr === "4" || opStr === "multiply") {
      return ALGORITHM_DEFINITIONS.poly_multiply;
    }
    return ALGORITHM_DEFINITIONS.poly_add;
  }

  if (topic === "stacks") {
    if (pid.includes("infix-postfix") || opStr === "infix_postfix") return ALGORITHM_DEFINITIONS.stack_app_infix_postfix;
    if (pid.includes("infix-prefix") || opStr === "infix_prefix") return ALGORITHM_DEFINITIONS.stack_app_infix_prefix;
    if (pid.includes("eval-postfix") || opStr === "eval_postfix") return ALGORITHM_DEFINITIONS.stack_app_eval_postfix;
    if (pid.includes("eval-prefix") || opStr === "eval_prefix") return ALGORITHM_DEFINITIONS.stack_app_eval_prefix;
    if (pid.includes("parentheses") || opStr === "parentheses") return ALGORITHM_DEFINITIONS.stack_app_parentheses;
    if (pid.includes("hanoi") || opStr === "tower_of_hanoi") return ALGORITHM_DEFINITIONS.stack_app_hanoi;

    const isLinked = pid.includes("linked") || opStr.includes("linked");
    if (pid.includes("create") || opStr === "0" || opStr === "create") {
      return isLinked ? ALGORITHM_DEFINITIONS.stack_linked_create : ALGORITHM_DEFINITIONS.stack_array_create;
    }
    if (pid.includes("pop") || opStr === "2" || opStr === "pop") {
      return isLinked ? ALGORITHM_DEFINITIONS.stack_linked_pop : ALGORITHM_DEFINITIONS.stack_array_pop;
    }
    if (pid.includes("peek") || opStr === "3" || opStr === "peek") {
      return isLinked ? ALGORITHM_DEFINITIONS.stack_linked_peek : ALGORITHM_DEFINITIONS.stack_array_peek;
    }
    if (
      pid.includes("empty") ||
      pid.includes("full") ||
      pid.includes("display") ||
      opStr === "4" ||
      opStr === "5" ||
      opStr === "6"
    ) {
      return isLinked ? ALGORITHM_DEFINITIONS.stack_linked_status : ALGORITHM_DEFINITIONS.stack_array_status;
    }
    return isLinked ? ALGORITHM_DEFINITIONS.stack_linked_push : ALGORITHM_DEFINITIONS.stack_array_push;
  }

  if (topic === "queues") {
    if (pid.includes("linked") || opStr.includes("linked")) {
      if (pid.includes("dequeue") || opStr === "2" || opStr.includes("dequeue")) {
        return ALGORITHM_DEFINITIONS.queue_linked_dequeue;
      }
      if (
        pid.includes("peek") ||
        pid.includes("status") ||
        pid.includes("display") ||
        opStr === "3" ||
        opStr === "4" ||
        opStr === "5" ||
        opStr === "6" ||
        opStr === "7"
      ) {
        return ALGORITHM_DEFINITIONS.queue_linked_status;
      }
      return ALGORITHM_DEFINITIONS.queue_linked_enqueue;
    }

    if (pid.includes("priority") || opStr.includes("priority")) {
      if (pid.includes("dequeue") || opStr === "2" || opStr.includes("dequeue")) {
        return ALGORITHM_DEFINITIONS.queue_priority_dequeue;
      }
      return ALGORITHM_DEFINITIONS.queue_priority_enqueue;
    }

    if (pid.includes("deque") || opStr.includes("deque") || opStr === "8" || opStr === "9") {
      if (pid.includes("delete-rear") || pid.includes("delete_rear") || opStr === "9" || opStr.includes("delete_rear")) {
        return ALGORITHM_DEFINITIONS.queue_deque_delete_rear;
      }
      if (pid.includes("insert-front") || pid.includes("insert_front") || opStr === "8" || opStr.includes("insert_front")) {
        return ALGORITHM_DEFINITIONS.queue_deque_insert_front;
      }
      if (pid.includes("dequeue") || opStr === "2" || opStr.includes("dequeue")) {
        return ALGORITHM_DEFINITIONS.queue_circular_dequeue;
      }
      return ALGORITHM_DEFINITIONS.queue_circular_enqueue;
    }

    if (pid.includes("circular") || opStr.includes("circular")) {
      if (pid.includes("dequeue") || opStr === "2" || opStr.includes("dequeue")) {
        return ALGORITHM_DEFINITIONS.queue_circular_dequeue;
      }
      if (opStr === "3" || opStr === "4" || opStr === "5" || opStr === "6" || opStr === "7") {
        return ALGORITHM_DEFINITIONS.queue_linear_status;
      }
      return ALGORITHM_DEFINITIONS.queue_circular_enqueue;
    }

    // Linear / Simple Array Queue default
    if (pid.includes("dequeue") || opStr === "2" || opStr.includes("dequeue")) {
      return ALGORITHM_DEFINITIONS.queue_linear_dequeue;
    }
    if (
      pid.includes("peek") ||
      pid.includes("empty") ||
      pid.includes("full") ||
      pid.includes("display") ||
      opStr === "3" ||
      opStr === "4" ||
      opStr === "5" ||
      opStr === "6" ||
      opStr === "7"
    ) {
      return ALGORITHM_DEFINITIONS.queue_linear_status;
    }
    return ALGORITHM_DEFINITIONS.queue_linear_enqueue;
  }

  if (topic === "trees") {
    if (pid.includes("create") || opStr === "0" || opStr === "create") return ALGORITHM_DEFINITIONS.tree_create;
    if (pid.includes("search") || opStr === "2" || opStr === "search") return ALGORITHM_DEFINITIONS.tree_search;
    if (pid.includes("delete") || opStr === "3" || opStr === "delete") return ALGORITHM_DEFINITIONS.tree_delete;
    if (pid.includes("preorder") || opStr === "4" || opStr === "preorder") return ALGORITHM_DEFINITIONS.tree_preorder;
    if (pid.includes("inorder") || opStr === "5" || opStr === "inorder") return ALGORITHM_DEFINITIONS.tree_inorder;
    if (pid.includes("postorder") || opStr === "6" || opStr === "postorder") return ALGORITHM_DEFINITIONS.tree_postorder;
    if (pid.includes("level") || opStr === "7" || opStr === "levelorder") return ALGORITHM_DEFINITIONS.tree_levelorder;
    return ALGORITHM_DEFINITIONS.tree_insert;
  }

  if (topic === "heaps") {
    if (pid.includes("create") || opStr === "0" || opStr === "create") return ALGORITHM_DEFINITIONS.heap_create;
    if (pid.includes("extract") || opStr === "2" || opStr === "extract") return ALGORITHM_DEFINITIONS.heap_extract;
    if (pid.includes("peek") || pid.includes("display") || opStr === "3" || opStr === "6") return ALGORITHM_DEFINITIONS.heap_status;
    if (pid.includes("build") || opStr === "4" || opStr === "build") return ALGORITHM_DEFINITIONS.heap_build;
    if (pid.includes("sort") || opStr === "5" || opStr === "heapsort") return ALGORITHM_DEFINITIONS.heap_heapsort;
    return ALGORITHM_DEFINITIONS.heap_insert;
  }

  if (topic === "advanced_trees") {
    if (pid.includes("trie") || opStr.includes("trie")) {
      if (pid.includes("delete") || opStr.endsWith("_3") || opStr === "trie_3") return ALGORITHM_DEFINITIONS.adv_trie_delete;
      if (pid.includes("prefix") || opStr.endsWith("_4") || opStr === "trie_4") return ALGORITHM_DEFINITIONS.adv_trie_search;
      if (pid.includes("search") || opStr.endsWith("_2") || opStr === "trie_2") return ALGORITHM_DEFINITIONS.adv_trie_search;
      return ALGORITHM_DEFINITIONS.adv_trie_insert;
    }
    if (pid.includes("bplus") || opStr.includes("bplus")) {
      if (pid.includes("scan") || opStr.endsWith("_5")) return ALGORITHM_DEFINITIONS.adv_bplus_scan;
      if (pid.includes("delete") || opStr.endsWith("_3")) return ALGORITHM_DEFINITIONS.adv_bplus_delete;
      if (pid.includes("search") || opStr.endsWith("_2")) return ALGORITHM_DEFINITIONS.adv_btree_search;
      return ALGORITHM_DEFINITIONS.adv_bplus_insert;
    }
    if (pid.includes("btree") || opStr.includes("btree")) {
      if (pid.includes("delete") || opStr.endsWith("_3")) return ALGORITHM_DEFINITIONS.adv_btree_delete;
      if (pid.includes("search") || opStr.endsWith("_2")) return ALGORITHM_DEFINITIONS.adv_btree_search;
      return ALGORITHM_DEFINITIONS.adv_btree_insert;
    }
    if (pid.includes("splay") || opStr.includes("splay")) {
      if (pid.includes("delete") || opStr.endsWith("_3")) return ALGORITHM_DEFINITIONS.adv_splay_delete;
      return ALGORITHM_DEFINITIONS.adv_splay_ops;
    }
    // AVL default
    if (pid.includes("delete") || opStr.endsWith("_3") || opStr === "3") return ALGORITHM_DEFINITIONS.adv_avl_delete;
    if (pid.includes("search") || opStr.endsWith("_2") || opStr === "2") return ALGORITHM_DEFINITIONS.adv_avl_search;
    return ALGORITHM_DEFINITIONS.adv_avl_insert;
  }

  if (topic === "graphs") {
    if (pid.includes("create") || opStr === "0" || opStr === "create") return ALGORITHM_DEFINITIONS.graph_create;
    if (pid.includes("add-vertex") || opStr === "1" || opStr === "add_vertex") return ALGORITHM_DEFINITIONS.graph_add_vertex;
    if (pid.includes("remove-vertex") || opStr === "2" || opStr === "remove_vertex") return ALGORITHM_DEFINITIONS.graph_remove_vertex;
    if (pid.includes("add-edge") || opStr === "3" || opStr === "add_edge") return ALGORITHM_DEFINITIONS.graph_add_edge;
    if (pid.includes("remove-edge") || opStr === "4" || opStr === "remove_edge") return ALGORITHM_DEFINITIONS.graph_remove_edge;
    if (pid.includes("bfs") || opStr === "5" || opStr === "bfs") return ALGORITHM_DEFINITIONS.graph_bfs;
    if (pid.includes("dfs") || opStr === "6" || opStr === "dfs") return ALGORITHM_DEFINITIONS.graph_dfs;
    if (pid.includes("cycle") && pid.includes("directed") && !pid.includes("undirected")) return ALGORITHM_DEFINITIONS.graph_cycle_directed;
    if (opStr.includes("cycle_directed")) return ALGORITHM_DEFINITIONS.graph_cycle_directed;
    if (pid.includes("cycle") || opStr === "7" || opStr === "cycle_detect" || opStr.includes("cycle_undirected")) return ALGORITHM_DEFINITIONS.graph_cycle_undirected;
    if (pid.includes("component") || opStr === "8" || opStr === "connected_components") return ALGORITHM_DEFINITIONS.graph_components;
    if (pid.includes("dijkstra") || opStr === "9" || opStr === "dijkstra") return ALGORITHM_DEFINITIONS.graph_dijkstra;
    return ALGORITHM_DEFINITIONS.graph_bfs;
  }

  if (topic === "hashing") {
    if (pid.includes("rehash") || opStr.includes("_4") || opStr === "4" || opStr === "rehash") {
      return ALGORITHM_DEFINITIONS.hash_rehash;
    }
    if (pid.includes("create") || opStr.includes("_0") || opStr === "0" || opStr === "create") {
      return ALGORITHM_DEFINITIONS.hash_create;
    }
    const isChaining = pid.includes("chain") || opStr.includes("chaining");
    if (isChaining) {
      if (pid.includes("delete") || opStr.endsWith("_3")) return ALGORITHM_DEFINITIONS.hash_chaining_delete;
      if (pid.includes("search") || opStr.endsWith("_2")) return ALGORITHM_DEFINITIONS.hash_chaining_search;
      return ALGORITHM_DEFINITIONS.hash_chaining_insert;
    }
    if (pid.includes("delete") || opStr.endsWith("_3") || opStr === "3") return ALGORITHM_DEFINITIONS.hash_open_delete;
    if (pid.includes("search") || pid.includes("tombstone") || opStr.endsWith("_2") || opStr === "2") return ALGORITHM_DEFINITIONS.hash_open_search;
    return ALGORITHM_DEFINITIONS.hash_open_insert;
  }

  // Circular Linked List
  if (pid.includes("single-node") || pid.includes("insert-front") || opStr === "1" || opStr === "insert_front") return ALGORITHM_DEFINITIONS.cll_insert_front;
  if (pid.includes("insert-back") || opStr === "2" || opStr === "insert_back") return ALGORITHM_DEFINITIONS.cll_insert_back;
  if (pid.includes("insert-mid") || pid.includes("position") || opStr === "3" || opStr === "insert_at") return ALGORITHM_DEFINITIONS.cll_insert_at;
  if (pid.includes("delete-front") || pid.includes("delete-single") || opStr === "4" || opStr === "delete_front") return ALGORITHM_DEFINITIONS.cll_delete_front;
  if (pid.includes("delete-back") || opStr === "5" || opStr === "delete_back") return ALGORITHM_DEFINITIONS.cll_delete_back;
  if (pid.includes("delete-pos") || opStr === "6" || opStr === "delete_at") return ALGORITHM_DEFINITIONS.cll_delete_at;
  if (pid.includes("search") || opStr === "7" || opStr === "search") return ALGORITHM_DEFINITIONS.cll_search;
  if (pid.includes("traverse") || opStr === "8" || opStr === "traverse") return ALGORITHM_DEFINITIONS.cll_traverse;
  if (pid.includes("reverse") || opStr === "10" || opStr.includes("reverse")) return ALGORITHM_DEFINITIONS.cll_reverse;

  return ALGORITHM_DEFINITIONS.cll_insert_front;
}
