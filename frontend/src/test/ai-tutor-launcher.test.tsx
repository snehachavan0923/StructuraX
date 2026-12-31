import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AiTutorLauncher } from "../components/ai/AiTutorLauncher";
import { useProgressStore } from "../stores/progress-store";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AiTutorLauncher />
    </MemoryRouter>,
  );
}

describe("AiTutorLauncher (floating AI tutor)", () => {
  beforeEach(() => {
    localStorage.clear();
    useProgressStore.getState().resetTopicProgress("circular-linked-list");
  });

  it("stays hidden on public pages", () => {
    renderAt("/");
    expect(screen.queryByRole("button", { name: "Open AI tutor chat" })).not.toBeInTheDocument();
  });

  it("opens the topic tutor from a studio route and records explored prompts", async () => {
    renderAt("/learn/circular-linked-list");

    const launcher = screen.getByRole("button", { name: "Open AI tutor chat" });
    fireEvent.click(launcher);

    // StructuraX tutor interface inside the panel
    expect(screen.getByRole("dialog", { name: "AI Tutor" })).toBeInTheDocument();
    expect(screen.getByText(/Circular Linked List Study Tutor/i)).toBeInTheDocument();
    expect(screen.getByText(/Live Gemini \+ Curated Offline/i)).toBeInTheDocument();

    // Explore a curated offline prompt
    fireEvent.click(
      screen.getByText(/How does a Circular Linked List fundamentally differ/i),
    );
    await waitFor(() => {
      expect(
        useProgressStore.getState().topicDetails["circular-linked-list"]?.tutorQuestionsAsked
          .length,
      ).toBeGreaterThan(0);
    });

    // Close button dismisses the panel
    fireEvent.click(screen.getByRole("button", { name: "Close AI tutor" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "AI Tutor" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Open AI tutor chat" })).toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    renderAt("/learn/circular-linked-list");
    fireEvent.click(screen.getByRole("button", { name: "Open AI tutor chat" }));
    expect(screen.getByRole("dialog", { name: "AI Tutor" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "AI Tutor" })).not.toBeInTheDocument(),
    );
  });

  it("falls back to the generic tutor outside a topic studio", () => {
    renderAt("/dashboard");
    fireEvent.click(screen.getByRole("button", { name: "Open AI tutor chat" }));

    expect(screen.getByRole("dialog", { name: "AI Tutor" })).toBeInTheDocument();
    expect(screen.getByText(/StructuraX AI Tutor/i)).toBeInTheDocument();
    expect(screen.getByText(/How do I reason about the time complexity/i)).toBeInTheDocument();
  });
});
