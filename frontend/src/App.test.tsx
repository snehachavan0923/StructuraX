import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("StructuraX Redesigned Platform UI", () => {
  it("renders the redesigned Home page with visual storytelling", async () => {
    render(<App />);
    expect(await screen.findByText(/Understand DSA Visually/i)).toBeInTheDocument();
    expect(await screen.findByText(/Animation-First DSA Learning Platform/i)).toBeInTheDocument();
  });

  it("renders the hierarchical navigation items without unit numbering", async () => {
    render(<App />);
    expect(await screen.findByRole("link", { name: /Home/i })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Dashboard/i })).toBeInTheDocument();
    const curriculumLinks = await screen.findAllByRole("link", { name: /Curriculum/i });
    expect(curriculumLinks.length).toBeGreaterThan(0);
    const memAllocationElements = await screen.findAllByText("Memory Allocation");
    expect(memAllocationElements.length).toBeGreaterThan(0);
    const linkedListsElements = await screen.findAllByText("Linked Lists");
    expect(linkedListsElements.length).toBeGreaterThan(0);
  });

  it("renders the color theme switcher", async () => {
    render(<App />);
    expect(await screen.findByRole("group", { name: "Color theme" })).toBeInTheDocument();
  });
});
