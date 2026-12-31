import { create } from "zustand";

/**
 * Focus mode collapses the global sidebar and slims the top bars so the
 * stage canvas (e.g. the linked-list builder) gets maximum space.
 *
 * DashboardLayout drives it automatically: entering a /learn/ studio route
 * turns focus mode on, leaving turns it off. The header toggle (and the
 * expand control it reveals) lets the user override it manually at any time.
 */
interface FocusModeState {
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
  toggleFocusMode: () => void;
}

export const useFocusStore = create<FocusModeState>((set) => ({
  focusMode: false,
  setFocusMode: (value) => set({ focusMode: value }),
  toggleFocusMode: () => set((state) => ({ focusMode: !state.focusMode })),
}));
