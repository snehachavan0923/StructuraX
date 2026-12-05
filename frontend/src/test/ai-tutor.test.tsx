import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiTutorChat } from "../components/topics/AiTutorChat";

vi.mock("../lib/api", async () => {
  const actual = await vi.importActual<typeof import("../lib/api")>("../lib/api");
  return {
    ...actual,
    chatWithTutor: vi.fn(),
  };
});

import {
  chatWithTutor,
  TutorResponseError,
  type TutorChatResponse,
} from "../lib/api";

function renderChat() {
  return render(
    <AiTutorChat
      topicId="stack-operations"
      title="Stack Study Tutor"
      prompts={[
        {
          id: "prompt-1",
          question: "What is LIFO?",
          shortAnswer: "The newest item leaves first.",
        },
      ]}
      askedIds={[]}
      onExplorePrompt={vi.fn()}
    />,
  );
}

function typeAndSend(question: string) {
  fireEvent.change(screen.getByPlaceholderText("Ask the tutor..."), {
    target: { value: question },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
}

const successfulResponse: TutorChatResponse = {
  answer: "A stack follows last-in, first-out.",
  provider: "live_gemini",
  model: "test-model",
  fallback_reason: null,
};

describe("AI Tutor chat", () => {
  beforeEach(() => {
    vi.mocked(chatWithTutor).mockReset();
  });

  it("renders a successful response without an error banner", async () => {
    vi.mocked(chatWithTutor).mockResolvedValue(successfulResponse);
    const { container } = renderChat();

    typeAndSend("How does pop work?");

    expect(screen.getByText("Tutor is thinking…")).toBeDefined();
    await screen.findByText(successfulResponse.answer);
    expect(screen.getByText(successfulResponse.answer).closest("[data-response-status]"))
      .toHaveAttribute("data-response-status", "complete");
    expect(screen.getAllByText("Live Gemini AI").length).toBeGreaterThan(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(container.querySelector('[data-response-status="incomplete"]')).toBeNull();
  });

  it("renders safe Markdown structure and formatting", async () => {
    const answer = [
      "### Time Complexity",
      "",
      "**node** and *next* use `head`.",
      "",
      "1. **Data**",
      "2. Next pointer",
      "",
      "- unordered item",
      "",
      "line one",
      "line two",
      "",
      "```c",
      "node->next",
      "```",
      "",
      "<img src=x onerror=alert(1)>",
      "[unsafe](javascript:alert(1))",
    ].join("\n");
    vi.mocked(chatWithTutor).mockResolvedValue({
      ...successfulResponse,
      answer,
    });
    const { container } = renderChat();

    typeAndSend("Explain list complexity");
    await screen.findByRole("heading", { name: "Time Complexity" });

    expect(container.querySelector("strong")?.textContent).toBe("node");
    expect(container.querySelector("em")?.textContent).toBe("next");
    expect(container.querySelector("ol li strong")?.textContent).toBe("Data");
    expect(container.querySelector("ul li")?.textContent).toBe("unordered item");
    expect(container.querySelector("p code")?.textContent).toBe("head");
    expect(container.querySelector("pre code")?.textContent).toContain("node->next");
    expect(container.querySelector("br")).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it.each([
    "hii",
    "hello",
    "explain insertion at the beginning of a singly linked list",
    "explain why the new node must point to the old head first",
    "explain the time complexity of searching a linked list",
  ])("sends the prompt through the same success path: %s", async (question) => {
    vi.mocked(chatWithTutor).mockResolvedValue(successfulResponse);
    renderChat();

    typeAndSend(question);

    await screen.findByText(successfulResponse.answer);
    expect(chatWithTutor).toHaveBeenCalledWith(
      expect.objectContaining({ question }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("retries a failed request without duplicating the student question", async () => {
    vi.mocked(chatWithTutor)
      .mockRejectedValueOnce(new Error("network unavailable"))
      .mockResolvedValueOnce(successfulResponse);
    renderChat();

    typeAndSend("Explain push");
    await screen.findByRole("alert");
    expect(screen.getAllByText("Explain push")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(successfulResponse.answer);

    expect(chatWithTutor).toHaveBeenCalledTimes(2);
    expect(screen.getAllByText("Explain push")).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("marks an incomplete response and replaces it on retry", async () => {
    vi.mocked(chatWithTutor)
      .mockResolvedValueOnce({
        answer:
          "Gemini returned an incomplete response. The partial answer was not shown. Continue with the Curated Offline Guide.",
        provider: "curated_offline",
        model: null,
        fallback_reason: "incomplete_response",
      })
      .mockResolvedValueOnce(successfulResponse);
    const { container } = renderChat();

    typeAndSend("Explain insertion");
    await screen.findByText("Incomplete response");
    expect(screen.getAllByText("Explain insertion")).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Retry incomplete response" }),
    );
    await screen.findByText(successfulResponse.answer);

    expect(screen.getAllByText("Explain insertion")).toHaveLength(1);
    expect(screen.queryByText(/Gemini returned an incomplete response/)).toBeNull();
    expect(container.querySelectorAll('[data-response-status="incomplete"]')).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not submit duplicate requests while one is in flight", async () => {
    let resolveResponse!: (response: TutorChatResponse) => void;
    vi.mocked(chatWithTutor).mockReturnValueOnce(
      new Promise<TutorChatResponse>((resolve) => {
        resolveResponse = resolve;
      }),
    );
    renderChat();

    typeAndSend("hello");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(chatWithTutor).toHaveBeenCalledTimes(1);

    await act(async () => resolveResponse(successfulResponse));
    await screen.findByText(successfulResponse.answer);
    expect(screen.getAllByText("hello")).toHaveLength(1);
  });

  it("marks a malformed partial response incomplete and offers a safe retry", async () => {
    vi.mocked(chatWithTutor)
      .mockRejectedValueOnce(new TutorResponseError(true))
      .mockResolvedValueOnce(successfulResponse);
    renderChat();

    typeAndSend("hello");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "response was incomplete",
    );
    expect(screen.getAllByText("hello")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(successfulResponse.answer);
    expect(screen.getAllByText("hello")).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders Curated Offline fallback and offers retry for transient failures", async () => {
    vi.mocked(chatWithTutor).mockResolvedValueOnce({
      answer: "Live Gemini is unavailable. Continue with the Curated Offline Guide.",
      provider: "curated_offline",
      model: null,
      fallback_reason: "provider_unavailable",
    });
    renderChat();

    typeAndSend("Explain stack");
    await screen.findByText(/Continue with the Curated Offline Guide/);

    expect(screen.getAllByText("Curated Offline Guide").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Retry tutor response" }),
    ).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the curated suggested-question path available", () => {
    renderChat();
    fireEvent.click(screen.getByRole("button", { name: "What is LIFO?" }));
    expect(screen.getByText("The newest item leaves first.")).toBeDefined();
    expect(screen.getAllByText("Curated Offline Guide").length).toBeGreaterThan(0);
  });
});
