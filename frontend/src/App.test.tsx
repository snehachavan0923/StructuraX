import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("StructuraX Public Home & Platform Shell", () => {
  it("renders the Interactive DSA Universe home page on / without the authenticated dashboard sidebar", async () => {
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: /Understand Data Structures\./i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Login/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Start Learning/i }).length).toBeGreaterThan(0);

    // Public home page must NOT render authenticated dashboard sidebar or personal progress
    expect(screen.queryByText("DSA Topics")).not.toBeInTheDocument();
    expect(screen.queryByText("Topics in Progress")).not.toBeInTheDocument();
  });

  it("renders the color theme switcher on the public home page", async () => {
    render(<App />);
    expect(await screen.findByRole("group", { name: "Color theme" })).toBeInTheDocument();
  });
});
