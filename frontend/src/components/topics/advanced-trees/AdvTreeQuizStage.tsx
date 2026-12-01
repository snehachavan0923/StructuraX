import * as React from "react";
import { Award, CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { submitQuiz } from "../../../lib/api";
import { cn } from "../../../lib/utils";
import { ADV_TREE_QUIZ_QUESTIONS } from "./advancedTreeData";

export interface AdvTreeQuizStageProps {
  bestScore: number | null;
  onQuizSubmitted: (score: number, total: number) => void;
}

export function AdvTreeQuizStage({ bestScore, onQuizSubmitted }: AdvTreeQuizStageProps) {
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [result, setResult] = React.useState<{
    score: number;
    total: number;
    passed: boolean;
    results: Record<string, boolean>;
    explanations: Record<string, string>;
  } | null>(null);
  const [loading, setLoading] = React.useState(false);

  const allAnswered = ADV_TREE_QUIZ_QUESTIONS.every((q) => Boolean(answers[q.id]));

  const handleSubmit = async () => {
    if (!allAnswered) return;
    setLoading(true);
    try {
      const res = await submitQuiz(answers, "advanced-trees");
      setResult(res);
      onQuizSubmitted(res.score, res.total);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Stage 06: Advanced Trees Mastery Quiz
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Answer all {ADV_TREE_QUIZ_QUESTIONS.length} questions (need 3+ to pass) • Graded by FastAPI
            </p>
          </div>
        </div>
        {bestScore !== null && (
          <Badge variant="cyan" className="gap-1 font-mono text-xs">
            <Award className="h-3.5 w-3.5" /> Best: {bestScore} / {ADV_TREE_QUIZ_QUESTIONS.length}
          </Badge>
        )}
      </div>

      <div className="w-full space-y-4">
        {ADV_TREE_QUIZ_QUESTIONS.map((q, idx) => {
          const chosen = answers[q.id];
          const isMatch = result?.results[q.id];
          const explanation = result?.explanations[q.id];

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-3 text-left shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Q{idx + 1}. {q.question}
                </h3>
                {result && (
                  isMatch ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[var(--error)] shrink-0" />
                  )
                )}
              </div>

              <div className="space-y-2">
                {q.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(result)}
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                    className={cn(
                      "w-full rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer",
                      chosen === opt.id
                        ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-subtle)]/40 text-[var(--text-primary)] font-semibold"
                        : "border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-panel)]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {result && explanation && (
                <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        {!result ? (
          <Button
            type="button"
            disabled={!allAnswered || loading}
            onClick={() => void handleSubmit()}
            className="ml-auto"
          >
            {loading ? "Grading..." : "Submit Quiz"}
          </Button>
        ) : (
          <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-base font-bold text-[var(--text-primary)]">
                Score: {result.score} / {result.total} ({result.passed ? "Passed" : "Review Concepts"})
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {result.passed
                  ? "Strong grasp of AVL, B-Tree, B+ Tree, Splay Tree, and Trie mechanics!"
                  : "Review missed questions above and retake whenever ready."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAnswers({});
                setResult(null);
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-4 w-4" /> Retake Quiz
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
