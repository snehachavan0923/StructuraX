import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ResolvedTheme, ThemeMode } from "../types/theme";

interface ThemeStoreState {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  syncSystemTheme: () => void;
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDocument(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", resolved);
}

export const useThemeStore = create<ThemeStoreState>()(
  persist(
    (set, get) => ({
      theme: "system",
      resolvedTheme: getSystemTheme(),
      setTheme: (newTheme: ThemeMode) => {
        const resolved = newTheme === "system" ? getSystemTheme() : newTheme;
        applyThemeToDocument(resolved);
        set({ theme: newTheme, resolvedTheme: resolved });
      },
      syncSystemTheme: () => {
        if (get().theme === "system") {
          const resolved = getSystemTheme();
          applyThemeToDocument(resolved);
          set({ resolvedTheme: resolved });
        }
      },
    }),
    {
      name: "structurax-theme",
      onRehydrateStorage: () => (state) => {
        if (state) {
          const resolved = state.theme === "system" ? getSystemTheme() : state.theme;
          state.resolvedTheme = resolved;
          applyThemeToDocument(resolved);
        }
      },
    },
  ),
);

// Initialize system listener
if (typeof window !== "undefined") {
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => {
    useThemeStore.getState().syncSystemTheme();
  };

  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener("change", handler);
  } else if ("addListener" in mediaQuery) {
    // Legacy browser fallback
    (mediaQuery as unknown as { addListener: (cb: () => void) => void }).addListener(handler);
  }
}
