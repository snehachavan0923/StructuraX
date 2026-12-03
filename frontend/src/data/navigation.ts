import {
  Binary,
  Boxes,
  Cpu,
  GitCommit,
  GitFork,
  Hash,
  Home,
  LayoutDashboard,
  Layers,
  Network,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { NavCategory } from "../types/navigation";

export const MAIN_NAV_ITEMS: NavCategory[] = [
  {
    id: "home",
    title: "Home",
    path: "/",
    icon: Home,
  },
  {
    id: "dashboard",
    title: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "curriculum",
    title: "Curriculum",
    path: "/curriculum",
    icon: Sparkles,
  },
];

export const CURRICULUM_TOPICS: NavCategory[] = [
  {
    id: "memory-allocation",
    title: "Memory Allocation",
    icon: Cpu,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "static-dynamic-memory",
        title: "Static & Dynamic Memory",
        path: "/learn/static-dynamic-memory",
        isReady: true,
      },
    ],
  },
  {
    id: "linked-lists",
    title: "Linked Lists",
    icon: GitCommit,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "singly-linked-list",
        title: "Singly Linked List",
        path: "/learn/singly-linked-list",
        isReady: true,
      },
      {
        id: "doubly-linked-list",
        title: "Doubly Linked List",
        path: "/learn/doubly-linked-list",
        isReady: true,
      },
      {
        id: "circular-linked-list",
        title: "Circular Linked List",
        path: "/learn/circular-linked-list",
        isReady: true,
      },
      {
        id: "polynomial-applications",
        title: "Polynomial Applications",
        path: "/learn/polynomial-applications",
        isReady: true,
      },
    ],
  },
  {
    id: "stacks",
    title: "Stacks",
    path: "/learn/stacks",
    icon: Layers,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "stack-operations",
        title: "Array & Linked Stacks",
        path: "/learn/stacks",
        isReady: true,
      },
    ],
  },
  {
    id: "queues",
    title: "Queues",
    path: "/learn/queues",
    icon: RotateCcw,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "queue-operations",
        title: "Linear, Circular & Priority Queues",
        path: "/learn/queues",
        isReady: true,
      },
    ],
  },
  {
    id: "trees",
    title: "Trees",
    path: "/learn/trees",
    icon: GitFork,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "binary-search-tree",
        title: "Binary Search Trees",
        path: "/learn/trees",
        isReady: true,
      },
    ],
  },
  {
    id: "heaps",
    title: "Heaps",
    path: "/learn/heaps",
    icon: Boxes,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "min-max-heap",
        title: "Binary & Priority Heaps",
        path: "/learn/heaps",
        isReady: true,
      },
    ],
  },
  {
    id: "advanced-trees",
    title: "Advanced Trees",
    path: "/learn/advanced-trees",
    icon: Binary,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "avl-trees",
        title: "AVL, B-Tree, B+ Tree, Splay & Trie",
        path: "/learn/advanced-trees",
        isReady: true,
      },
    ],
  },
  {
    id: "graphs",
    title: "Graphs",
    path: "/learn/graphs",
    icon: Network,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "graph-traversals",
        title: "BFS, DFS & Shortest Path",
        path: "/learn/graphs",
        isReady: true,
      },
    ],
  },
  {
    id: "hashing",
    title: "Hashing",
    path: "/learn/hashing",
    icon: Hash,
    isExpandedDefault: true,
    subtopics: [
      {
        id: "hash-tables",
        title: "Chaining, Open Addressing & Rehashing",
        path: "/learn/hashing",
        isReady: true,
      },
    ],
  },
];
