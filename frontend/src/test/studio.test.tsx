import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TopicWorkspaceLayout } from "../components/studio/TopicWorkspaceLayout";

describe("TopicWorkspaceLayout 8-Stage Architecture", () => {
  it("renders topic title, category, and all 8 learning stages", () => {
    const onSelectStage = vi.fn();

    render(
      <TopicWorkspaceLayout
        topicTitle="Singly Linked List"
        categoryTitle="Linked Lists"
        currentStage="concept"
        onSelectStage={onSelectStage}
        canvasContent={<div>Canvas Content</div>}
      />,
    );

    expect(screen.getByText("Singly Linked List")).toBeInTheDocument();
    expect(screen.getByText("Linked Lists")).toBeInTheDocument();
    expect(screen.getByText("Canvas Content")).toBeInTheDocument();

    // Check presence of 8-stage tabs
    expect(screen.getByText(/01 Learn Concept/i)).toBeInTheDocument();
    expect(screen.getByText(/02 Watch Animation/i)).toBeInTheDocument();
    expect(screen.getByText(/03 Try It Yourself/i)).toBeInTheDocument();
    expect(screen.getByText(/04 Predict Step/i)).toBeInTheDocument();
    expect(screen.getByText(/05 Debugging/i)).toBeInTheDocument();
    expect(screen.getByText(/06 Topic Quiz/i)).toBeInTheDocument();
    expect(screen.getByText(/07 AI Tutor/i)).toBeInTheDocument();
    expect(screen.getByText(/08 Progress/i)).toBeInTheDocument();
  });

  it("triggers onSelectStage when clicking stage tabs", () => {
    const onSelectStage = vi.fn();

    render(
      <TopicWorkspaceLayout
        topicTitle="Singly Linked List"
        categoryTitle="Linked Lists"
        currentStage="concept"
        onSelectStage={onSelectStage}
        canvasContent={<div>Canvas Content</div>}
      />,
    );

    const animTab = screen.getByText(/02 Watch Animation/i);
    fireEvent.click(animTab);
    expect(onSelectStage).toHaveBeenCalledWith("animation");
  });

  it("toggles the supporting panel", () => {
    render(
      <TopicWorkspaceLayout
        topicTitle="Singly Linked List"
        categoryTitle="Linked Lists"
        currentStage="concept"
        onSelectStage={vi.fn()}
        canvasContent={<div>Canvas Content</div>}
        supportingPanelContent={<div>Supporting Content Details</div>}
      />,
    );

    expect(screen.getByText("Supporting Content Details")).toBeInTheDocument();
    const toggleButton = screen.getByTitle("Collapse Supporting Panel");
    fireEvent.click(toggleButton);

    expect(screen.queryByText("Supporting Content Details")).not.toBeInTheDocument();
  });
});
