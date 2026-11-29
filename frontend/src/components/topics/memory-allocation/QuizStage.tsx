import * as React from "react";
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import { MEMORY_QUIZ_QUESTIONS } from "./memoryData";

export interface QuizStageProps {
  savedScore: number | null;
  onSubmitQuiz: (score: number, total: number) => void;
}

export function QuizStage({ savedScore, onSubmitQuiz }: QuizStageProps) {
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const total = MEMORY_QUIZ_QUESTIONS.length;
  const computedScore = MEMORY_QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctOptionId ? 1 : 0);
  }, 0);

  const allAnswered = Object.keys(answers).length === total;

  const handleSubmit = () => {
    setSubmitted(true);
    onSubmitQuiz(computedScore, total);
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--primary-subtle)] text-[var(--primary)]">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Memory Allocation Topic Quiz
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {submitted
                ? `Score: ${computedScore} / ${total} (${Math.round((computedScore / total) * 100)}%)`
                : savedScore !== null
                  ? `Last saved score: ${savedScore} / ${total}`
                  : `${total} concept & scenario questions`}
            </p>
          </div>
        </div>
        <Badge variant={submitted && computedScore >= 4 ? "success" : "primary"}>
          {submitted ? `${computedScore} / ${total}` : "Deterministic Grading"}
        </Badge>
      </div>

      <div className="w-full space-y-5 text-left">
        {MEMORY_QUIZ_QUESTIONS.map((q, qIdx) => {
          const picked = answers[q.id];
          return (
            <fieldset
              key={q.id}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-5 space-y-3.5"
            >
              <legend className="text-sm font-semibold text-[var(--text-primary)] px-1">
                {qIdx + 1}. {q.question}
              </legend>

              {q.scenarioCode && (
                <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs font-mono text-[var(--accent-cyan)]">
                  <code>{q.scenarioCode}</code>
                </pre>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {q.options.map((opt) => {
                  const isSelected = picked === opt.id;
                  const isCorrect = opt.id === q.correctOptionId;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                      }
                      className={cn(
                        "w-full rounded-xl border p-3 text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2",
                        !submitted && "cursor-pointer",
                        submitted
                          ? isCorrect
                            ? "border-[var(--success)] bg-[var(--success-subtle)]/30 text-[var(--success)] font-medium"
                            : isSelected
                              ? "border-[var(--error)] bg-[var(--error-subtle)]/30 text-[var(--error)]"
                              : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-muted)]"
                          : isSelected
                            ? "border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)] font-medium"
                            : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <span>{opt.text}</span>
                      {submitted && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--success)] flex-shrink-0" aria-hidden="true" />
                      )}
                      {submitted && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 text-[var(--error)] flex-shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <p className="text-xs text-[var(--text-secondary)] pt-2.5 border-t border-[var(--border-subtle)] leading-relaxed">
                  <strong className="text-[var(--text-primary)]">Explanation:</strong> {q.explanation}
                </p>
              )}
            </fieldset>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs text-[var(--text-muted)]">
            Answered {Object.keys(answers).length} of {total} questions
          </span>

          {!submitted ? (
            <Button
              variant="primary"
              size="sm"
              disabled={!allAnswered}
              onClick={handleSubmit}
            >
              Submit Quiz Answers
            </Button>
          ) : (
            <Button variant="subtle" size="sm" onClick={handleRetake}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Retake Quiz
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
