import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Cpu,
  GitCommit,
  GitFork,
  Hash,
  Layers,
  Network,
  Sparkles,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { InteractiveDsaDemo } from "../components/home/InteractiveDsaDemo";

export default function HomePage() {
  const learningStages = [
    {
      num: "01",
      title: "Concept",
      desc: "Plain-English explanation, properties, real-world analogies, and Big-O complexity.",
    },
    {
      num: "02",
      title: "Watch Animation",
      desc: "Step-by-step visual transitions explaining why memory pointers and nodes rewire.",
    },
    {
      num: "03",
      title: "Try It Yourself",
      desc: "Enter values, drag nodes into position, connect pointers, and manipulate data structures.",
    },
    {
      num: "04",
      title: "Predict Step",
      desc: "Pause and forecast the next state or pointer mutation before the animation reveals it.",
    },
    {
      num: "05",
      title: "Debugging",
      desc: "Diagnose intentionally broken structures, dangling pointers, cycles, and leaks.",
    },
    {
      num: "06",
      title: "Topic Quiz",
      desc: "Concept and operation questions with immediate explanations for right and wrong answers.",
    },
    {
      num: "07",
      title: "AI Tutor",
      desc: "Contextual guidance and hints grounded strictly in the current topic and state.",
    },
    {
      num: "08",
      title: "Progress",
      desc: "Authentic tracking of completed stages and operations. Never fabricated statistics.",
    },
  ];

  const curriculumHighlights = [
    {
      title: "Memory Allocation",
      desc: "Stack vs heap memory layout, malloc, free, dangling pointers, and leaks.",
      icon: Cpu,
      path: "/learn/static-dynamic-memory",
      badge: "Foundation",
    },
    {
      title: "Linked Lists",
      desc: "Singly, doubly, circular, and polynomial applications with pointer rewiring.",
      icon: GitCommit,
      path: "/learn/singly-linked-list",
      badge: "Core",
    },
    {
      title: "Stacks & Queues",
      desc: "Push/pop, circular queues, infix-to-postfix conversion, and balancing.",
      icon: Layers,
      path: "/learn/stacks",
      badge: "Sequential",
    },
    {
      title: "Trees & Hierarchies",
      desc: "Binary search trees, traversals, expression trees, and AVL rotations.",
      icon: GitFork,
      path: "/learn/trees",
      badge: "Hierarchical",
    },
    {
      title: "Heaps & Priority",
      desc: "Min-heap, max-heap, bottom-up heapify, priority queues, and heap sort.",
      icon: Boxes,
      path: "/learn/heaps",
      badge: "Trees",
    },
    {
      title: "Graphs & Networks",
      desc: "BFS, DFS, adjacency representations, cycle detection, and shortest paths.",
      icon: Network,
      path: "/learn/graphs",
      badge: "Graph Theory",
    },
    {
      title: "Hashing & Probing",
      desc: "Hash functions, separate chaining, linear probing, and collision handling.",
      icon: Hash,
      path: "/learn/hashing",
      badge: "Hashing",
    },
    {
      title: "Advanced Trees",
      desc: "Balanced AVL trees, rotations (LL, RR, LR, RL), and B-tree concepts.",
      icon: Sparkles,
      path: "/learn/advanced-trees",
      badge: "Advanced",
    },
  ];

  return (
    <div className="space-y-16 py-4 animate-in fade-in duration-300">
      {/* 1. Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto space-y-6 pt-4 sm:pt-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-subtle)] px-3 py-1 text-xs font-semibold text-[var(--primary)] border border-[var(--primary)]/20 shadow-xs">
          <Zap className="h-3.5 w-3.5" />
          <span>Animation-First DSA Learning Platform</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.12]">
          Understand DSA Visually. <br />
          <span className="text-[var(--primary)]">
            Step by Step.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          Students learn data structures by seeing real memory transitions, manipulating pointers, predicting algorithm states, and debugging mistakes—not by typing in a generic code editor.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/curriculum">
            <Button variant="primary" size="lg">
              Explore Curriculum <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </Link>
          <Link to="/learn/singly-linked-list">
            <Button variant="outline" size="lg">
              Launch Linked List Studio
            </Button>
          </Link>
        </div>

        {/* Feature badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4 text-xs text-[var(--text-muted)] font-medium">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" /> Central Visual Canvas
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" /> 8-Stage Learning Journey
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" /> Native C11 Engine Trace
          </span>
        </div>
      </section>

      {/* 2. Interactive DSA Demonstration Showcase */}
      <section className="space-y-4">
        <div className="text-center space-y-1">
          <Badge variant="cyan">Interactive Preview</Badge>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            See the Platform in Action
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-xl mx-auto">
            Interact with the demonstration below: control the playback, examine node memory addresses, or test the drag-and-drop insertion.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <InteractiveDsaDemo />
        </div>
      </section>

      {/* 3. The 8-Stage Learning Flow */}
      <section className="space-y-6 pt-6">
        <div className="text-center space-y-1 max-w-2xl mx-auto">
          <Badge variant="secondary">Pedagogy First</Badge>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            The 8-Stage Mastery Architecture
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Every topic in StructuraX follows a structured, active learning journey designed for genuine conceptual retention.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {learningStages.map((stage) => (
            <Card
              key={stage.num}
              className="hover:border-[var(--border-strong)] transition-all bg-[var(--surface-panel)]"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[var(--accent-cyan)]">
                    STAGE {stage.num}
                  </span>
                </div>
                <CardTitle className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                  {stage.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                {stage.desc}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. Curriculum Tracks Discovery */}
      <section className="space-y-6 pt-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <Badge variant="primary" className="mb-2">Syllabus-Aligned</Badge>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Comprehensive Topic Map
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Explore foundational memory concepts up through complex non-linear graphs.
            </p>
          </div>
          <Link to="/curriculum">
            <Button variant="subtle" size="sm">
              View All Topics &rarr;
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {curriculumHighlights.map((topic) => {
            const Icon = topic.icon;
            return (
              <Link key={topic.title} to={topic.path} className="group">
                <Card className="h-full hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between mb-2">
                      <div className="p-2 rounded-lg bg-[var(--surface-elevated)] text-[var(--primary)] group-hover:scale-105 transition-transform">
                        <Icon className="h-4 w-4" />
                      </div>
                      <Badge variant="default" className="text-[10px]">
                        {topic.badge}
                      </Badge>
                    </div>
                    <CardTitle className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors">
                      {topic.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {topic.desc}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Visual Studio vs Generic Coding IDE */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-6 sm:p-8 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1">
          <Badge variant="cyan">Visual Philosophy</Badge>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Why Visual Studios Outperform Code Editors
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            DSA is fundamentally about spatial relationships and memory mutations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="p-5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] space-y-3">
            <h3 className="text-sm font-semibold text-[var(--error)] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--error)]" />
              Generic Coding IDEs & Online Judges
            </h3>
            <ul className="text-xs text-[var(--text-secondary)] space-y-2 leading-relaxed">
              <li>• Focus on syntax errors and compiler warnings rather than pointer state.</li>
              <li>• Force students to mentally imagine memory without any feedback.</li>
              <li>• Unexplained failure states on test case 4 of 25.</li>
              <li>• Obscures real node rewiring behind walls of text.</li>
            </ul>
          </div>

          <div className="p-5 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary-subtle)]/20 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--primary)] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
              StructuraX Visual Learning Studio
            </h3>
            <ul className="text-xs text-[var(--text-primary)] space-y-2 leading-relaxed">
              <li>• Central visual canvas showing every node, link, and address change.</li>
              <li>• Active drag-and-drop, step-by-step predictions, and debugging.</li>
              <li>• Immediate explanations when a pointer connection is invalid.</li>
              <li>• Native C engine produces mathematically deterministic execution traces.</li>
            </ul>
          </div>
        </div>

        <div className="text-center pt-2">
          <Link to="/curriculum">
            <Button variant="primary" size="lg">
              Start Learning Now <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
