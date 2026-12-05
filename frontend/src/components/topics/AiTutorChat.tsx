import * as React from "react";
import { Bot, Copy, LoaderCircle, Send, Trash2 } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import {
  chatWithTutor,
  TutorResponseError,
  type TutorHistoryMessage,
} from "../../lib/api";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";

export interface TutorPrompt {
  id: string;
  category?: string;
  question: string;
  shortAnswer?: string;
  deepExplanation?: string;
  ruleToRemember?: string;
  keyTakeaway?: string;
  answer?: string;
  explanation?: string;
}

interface AiTutorChatProps {
  topicId: string;
  title: string;
  prompts: TutorPrompt[];
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
  selectedOperation?: string;
  executionContext?: Record<string, unknown>;
}

interface ChatMessage {
  id: string;
  role: "student" | "tutor";
  content: string;
  provider?: "live_gemini" | "curated_offline";
  questionId?: string;
  status?: "complete" | "incomplete";
  retryable?: boolean;
}

interface RequestError {
  message: string;
  questionId: string;
}

interface RetryTarget {
  questionId: string;
  previousAssistantMessageId?: string;
}

const retryableFallbackReasons = new Set([
  "incomplete_response",
  "provider_unavailable",
  "rate_limit",
  "timeout",
]);

const markdownComponents: Components = {
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-[var(--accent-cyan)] underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-[var(--accent-cyan)] pl-3 text-[var(--text-secondary)]">
      {children}
    </blockquote>
  ),
  code: ({ children, className }) => (
    <code className={cn("rounded bg-black/20 px-1 py-0.5 font-mono text-[0.9em]", className)}>
      {children}
    </code>
  ),
  h1: ({ children }) => (
    <h1 className="mb-3 mt-4 text-lg font-bold first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-4 text-base font-bold first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-3 text-sm font-bold first:mt-0">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="mb-2 mt-3 text-sm font-semibold first:mt-0">{children}</h4>
  ),
  hr: () => <hr className="my-4 border-[var(--border-subtle)]" />,
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  p: ({ children }) => <p className="mb-3 leading-relaxed last:mb-0">{children}</p>,
  pre: ({ children }) => (
    <pre className="my-3 max-w-full overflow-x-auto rounded-lg bg-[var(--surface-panel)] p-3 text-xs leading-5 [&_code]:bg-transparent [&_code]:px-0 [&_code]:py-0">
      {children}
    </pre>
  ),
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-1 pl-5">{children}</ul>
  ),
};

function MarkdownAnswer({ content }: { content: string }) {
  return (
    <ReactMarkdown
      components={markdownComponents}
      rehypePlugins={[rehypeSanitize]}
      remarkPlugins={[remarkGfm, remarkBreaks]}
    >
      {content}
    </ReactMarkdown>
  );
}

export function AiTutorChat({
  topicId,
  title,
  prompts,
  askedIds,
  onExplorePrompt,
  selectedOperation,
  executionContext,
}: AiTutorChatProps) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [question, setQuestion] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<RequestError | null>(null);
  const [provider, setProvider] = React.useState<"live_gemini" | "curated_offline" | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const requestInFlightRef = React.useRef(false);
  const messageSequenceRef = React.useRef(0);

  const nextMessageId = () => {
    messageSequenceRef.current += 1;
    return `tutor-message-${messageSequenceRef.current}`;
  };

  React.useEffect(() => {
    const element = scrollRef.current;
    if (element && typeof element.scrollTo === "function") {
      element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
    } else if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages, loading]);

  const sendQuestion = async (text: string, retryTarget?: RetryTarget) => {
    const trimmed = text.trim();
    if (!trimmed || requestInFlightRef.current) return;
    if (
      retryTarget &&
      !messages.some(
        (message) => message.id === retryTarget.questionId && message.role === "student",
      )
    ) {
      return;
    }

    requestInFlightRef.current = true;
    if (!retryTarget) setQuestion("");
    setError(null);
    setLoading(true);
    const questionId = retryTarget?.questionId ?? nextMessageId();
    if (retryTarget?.previousAssistantMessageId) {
      setMessages((current) =>
        current.filter((message) => message.id !== retryTarget.previousAssistantMessageId),
      );
    } else if (!retryTarget) {
      setMessages((current) => [
        ...current,
        { id: questionId, role: "student", content: trimmed },
      ]);
    }

    try {
      const history: TutorHistoryMessage[] = messages
        .filter((message) => message.id !== questionId && message.questionId !== questionId)
        .slice(-10)
        .map((message) => ({ role: message.role, content: message.content }));
      const response = await chatWithTutor({
        question: trimmed,
        topic_id: topicId,
        learning_stage: "tutor",
        selected_operation: selectedOperation,
        execution_context: executionContext,
        history,
      });
      setProvider(response.provider);
      setError(null);
      const incomplete = response.fallback_reason === "incomplete_response";
      const tutorMessageId = nextMessageId();
      setMessages((current) => [
        ...current,
        {
          id: tutorMessageId,
          role: "tutor",
          content: response.answer,
          provider: response.provider,
          questionId,
          status: incomplete ? "incomplete" : "complete",
          retryable:
            response.provider === "curated_offline" &&
            retryableFallbackReasons.has(response.fallback_reason ?? ""),
        },
      ]);
    } catch (requestError) {
      const incomplete =
        requestError instanceof TutorResponseError && requestError.incomplete;
      setError({
        message: incomplete
          ? "The tutor response was incomplete and was not shown. Your question is saved; retry for a complete answer."
          : "The tutor request failed. Your question is saved; please retry.",
        questionId,
      });
    } finally {
      setLoading(false);
      requestInFlightRef.current = false;
    }
  };

  const useCuratedPrompt = (prompt: TutorPrompt) => {
    if (requestInFlightRef.current) return;
    onExplorePrompt(prompt.id);
    setError(null);
    setProvider("curated_offline");
    const answer =
      prompt.shortAnswer ||
      prompt.answer ||
      prompt.explanation ||
      prompt.deepExplanation ||
      "Select this prompt in the curated guide for a topic-specific explanation.";
    const studentMessageId = nextMessageId();
    const tutorMessageId = nextMessageId();
    setMessages((current) => [
      ...current,
      { id: studentMessageId, role: "student", content: prompt.question },
      {
        id: tutorMessageId,
        role: "tutor",
        content: `${answer}${prompt.deepExplanation ? `\n\n${prompt.deepExplanation}` : ""}${prompt.ruleToRemember ? `\n\nRule to remember: ${prompt.ruleToRemember}` : prompt.keyTakeaway ? `\n\nKey takeaway: ${prompt.keyTakeaway}` : ""}`,
        provider: "curated_offline",
        questionId: studentMessageId,
        status: "complete",
      },
    ]);
  };

  const copyResponse = async (text: string) => {
    await navigator.clipboard?.writeText(text);
  };
  const failedQuestion = error
    ? messages.find(
        (message) => message.id === error.questionId && message.role === "student",
      )
    : undefined;

  return (
    <div className="flex flex-col items-center w-full max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[var(--accent-cyan-subtle)] text-[var(--accent-cyan)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {askedIds.length} / {prompts.length} curated questions explored
            </p>
          </div>
        </div>
        <Badge variant="default" className="text-[10px]">
          {provider === "live_gemini"
            ? "Live Gemini AI"
            : provider === "curated_offline"
              ? "Curated Offline Guide"
              : "Live Gemini + Curated Offline"}
        </Badge>
      </div>

      <div className="w-full grid gap-3 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)] p-3">
          <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
            Suggested questions
          </p>
          <div className="flex gap-2 overflow-x-auto md:flex-col">
            {prompts.slice(0, 6).map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                onClick={() => useCuratedPrompt(prompt)}
                className="min-w-[220px] rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-left text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-cyan)] md:min-w-0"
              >
                {prompt.question}
              </button>
            ))}
          </div>
        </aside>

        <div className="min-h-[420px] rounded-xl border border-[var(--border-default)] bg-[var(--surface-panel)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2">
            <span className="text-xs text-[var(--text-secondary)]">Conversation</span>
            {messages.length > 0 && (
              <button
                type="button"
                disabled={loading}
                onClick={() => { setMessages([]); setProvider(null); setError(null); }}
                className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          <div ref={scrollRef} className="h-[300px] space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="flex h-full items-center justify-center text-center">
                <p className="max-w-sm text-xs text-[var(--text-secondary)]">
                  Ask a question about this topic, or choose a curated suggested question.
                </p>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex", message.role === "student" ? "justify-end" : "justify-start")}
              >
                <div
                  data-response-status={
                    message.role === "tutor" ? message.status : undefined
                  }
                  className={cn(
                    "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                    message.role === "student"
                      ? "whitespace-pre-wrap bg-[var(--accent-cyan)] text-[var(--text-inverse)]"
                      : "border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)]",
                  )}
                >
                  {message.role === "tutor" && (
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <Badge variant="default" className="text-[9px]">
                        {message.provider === "live_gemini" ? "Live Gemini AI" : "Curated Offline Guide"}
                      </Badge>
                      {message.status === "incomplete" && (
                        <span className="text-[10px] font-semibold text-[var(--danger)]">
                          Incomplete response
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Copy response"
                        onClick={() => void copyResponse(message.content)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  {message.role === "tutor" ? (
                    <MarkdownAnswer content={message.content} />
                  ) : (
                    message.content
                  )}
                  {message.retryable && message.questionId && (
                    <button
                      type="button"
                      aria-label={
                        message.status === "incomplete"
                          ? "Retry incomplete response"
                          : "Retry tutor response"
                      }
                      onClick={() => {
                        const originalQuestion = messages.find(
                          (candidate) =>
                            candidate.id === message.questionId &&
                            candidate.role === "student",
                        );
                        if (originalQuestion) {
                          void sendQuestion(originalQuestion.content, {
                            questionId: originalQuestion.id,
                            previousAssistantMessageId: message.id,
                          });
                        }
                      }}
                      className="mt-2 text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Tutor is thinking…
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mx-4 mb-2 flex items-center justify-between rounded-lg border border-[var(--danger)]/40 px-3 py-2 text-xs text-[var(--danger)]"
            >
              <span>{error.message}</span>
              {failedQuestion && (
                <button
                  type="button"
                  onClick={() =>
                    void sendQuestion(failedQuestion.content, {
                      questionId: failedQuestion.id,
                    })
                  }
                  className="ml-3 font-semibold"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="border-t border-[var(--border-subtle)] p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendQuestion(question);
                  }
                }}
                rows={2}
                maxLength={2000}
                placeholder="Ask the tutor..."
                className="flex-1 resize-none rounded-lg border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-cyan)]"
              />
              <button
                type="button"
                aria-label="Send"
                disabled={!question.trim() || loading}
                onClick={() => void sendQuestion(question)}
                className="rounded-lg bg-[var(--accent-cyan)] p-2.5 text-[var(--text-inverse)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
