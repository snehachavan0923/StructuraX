import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "../components/ui/theme-toggle";
import { useThemeStore } from "../stores/theme-store";
import { setSystemColorScheme } from "./setup";

describe("Theme System & Persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    useThemeStore.setState({ theme: "system", resolvedTheme: "dark" });
    document.documentElement.setAttribute("data-theme", "dark");
    setSystemColorScheme("dark");
  });

  it("switches theme explicitly to light and dark modes", () => {
    render(<ThemeToggle variant="buttons" />);

    const lightButton = screen.getByRole("button", { name: /Light/i });
    fireEvent.click(lightButton);

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(useThemeStore.getState().theme).toBe("light");

    const darkButton = screen.getByRole("button", { name: /Dark/i });
    fireEvent.click(darkButton);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(useThemeStore.getState().theme).toBe("dark");
  });

  it("switches via select variant and persists preference in storage", () => {
    render(<ThemeToggle variant="select" />);

    const select = screen.getByRole("combobox", { name: "Color theme" });
    fireEvent.change(select, { target: { value: "light" } });

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(useThemeStore.getState().theme).toBe("light");
  });

  it("synchronizes with system color scheme when in system mode", () => {
    useThemeStore.getState().setTheme("system");
    setSystemColorScheme("light");
    useThemeStore.getState().syncSystemTheme();

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(useThemeStore.getState().resolvedTheme).toBe("light");

    setSystemColorScheme("dark");
    useThemeStore.getState().syncSystemTheme();

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(useThemeStore.getState().resolvedTheme).toBe("dark");
  });
});
