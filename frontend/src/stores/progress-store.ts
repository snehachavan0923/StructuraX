import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ActivityEvent {
  id: string;
  topicId: string;
  topicTitle: string;
  stageTitle: string;
  timestamp: string;
}

export interface ProgressState {
  lastVisitedTopic: {
    id: string;
    title: string;
    path: string;
  } | null;
  completedStages: Record<string, string[]>; // topicId -> stageIds
  recentActivity: ActivityEvent[];
  savedTopics: string[]; // topicIds

  // Actions
  recordVisit: (topicId: string, title: string, path: string) => void;
  recordStageComplete: (topicId: string, topicTitle: string, stageId: string, stageTitle: string) => void;
  toggleSaveTopic: (topicId: string) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      lastVisitedTopic: null,
      completedStages: {},
      recentActivity: [],
      savedTopics: ["singly-linked-list", "static-dynamic-memory"],

      recordVisit: (topicId, title, path) => {
        set({
          lastVisitedTopic: { id: topicId, title, path },
        });
      },

      recordStageComplete: (topicId, topicTitle, stageId, stageTitle) => {
        const currentStages = get().completedStages[topicId] || [];
        if (!currentStages.includes(stageId)) {
          const updatedStages = {
            ...get().completedStages,
            [topicId]: [...currentStages, stageId],
          };

          const newEvent: ActivityEvent = {
            id: `${Date.now()}-${Math.random()}`,
            topicId,
            topicTitle,
            stageTitle,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          };

          set({
            completedStages: updatedStages,
            recentActivity: [newEvent, ...get().recentActivity.slice(0, 9)],
          });
        }
      },

      toggleSaveTopic: (topicId) => {
        const saved = get().savedTopics;
        if (saved.includes(topicId)) {
          set({ savedTopics: saved.filter((id) => id !== topicId) });
        } else {
          set({ savedTopics: [...saved, topicId] });
        }
      },
    }),
    {
      name: "structurax-learner-progress",
    },
  ),
);
