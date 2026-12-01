import * as React from "react";
import { Bot, CheckCircle2, Send, Sparkles } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { getCuratedQueueTutorReply } from "./queueData";

export interface QueueTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const SUGGESTED_PROMPTS = [
  "Why does a Simple Linear Array Queue trigger False Overflow?",
  "How does Circular Queue modulo wraparound reuse freed slots?",
  "Why must Linked-List Queue dequeue set rear = NULL when front becomes NULL?",
  "What is the difference between Input-Restricted and Output-Restricted Deques?",
  "How does a Priority Queue decide which element is dequeued next?",
];

export function QueueTutorStage({ askedQuestions, onQuestionAsked }: QueueTutorStageProps) {
  const [question, setQuestion] = React.useState("");
  const [history, setHistory] = React.useState<
    { q: string; answer: string; keyRule: string }[]
  >([]);

  const ask = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const reply = getCuratedQueueTutorReply(trimmed);
    setHistory((prev) => [{ q: trimmed, ...reply }, ...prev]);
    onQuestionAsked(trimmed);
    setQuestion("");
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 07: Queue Study Guide &amp; Curated Tutor
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Curated offline Q&amp;A adapter ({askedQuestions.length} concepts explored)
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="flex items-center gap-1 font-mono text-[10px]">
          <Sparkles className="h-3 w-3 text-[var(--accent-cyan)]" /> Offline Curated Adapter
        </Badge>
      </div>

      {/* Honest Offline Disclosure */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-4 text-xs text-[var(--text-secondary)] space-y-1 text-left">
        <div className="font-semibold text-[var(--text-primary)]">
          Honest Notice: Curated Offline Queue Knowledge Base
        </div>
        <p className="leading-relaxed">
          Live Gemini / LLM API calls are not enabled in this local session. Instead, this stage uses a deterministic curated study adapter covering FIFO arrays, false overflow, circular modulo wraparound, linked-list rear pointer invariants, Deque restrictions, and Priority Queues.
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2 w-full">
        {SUGGESTED_PROMPTS.map((p) => {
          const explored = askedQuestions.includes(p);
          return (
            <button
              key={p}
              type="button"
              onClick={() => ask(p)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)] cursor-pointer transition-colors text-left"
            >
              {explored && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />}
              <span>{p}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex w-full gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about Linear, Linked, Circular, Deque, or Priority Queues..."
          className="flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)]"
        />
        <Button type="submit" disabled={!question.trim()} className="gap-1.5">
          <Send className="h-3.5 w-3.5" /> Ask Tutor
        </Button>
      </form>

      {/* Replies */}
      <div className="w-full space-y-3">
        {history.map((item, idx) => (
          <div
            key={`${item.q}-${idx}`}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-2.5 text-left shadow-sm"
          >
            <div className="text-xs font-bold text-[var(--accent-cyan)]">{item.q}</div>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              {item.answer}
            </p>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-[11px] text-[var(--accent-violet)]">
              Rule: {item.keyRule}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
