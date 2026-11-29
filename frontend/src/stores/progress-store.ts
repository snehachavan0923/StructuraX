import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ActivityEvent {
  id: string;
  topicId: string;
  topicTitle: string;
  stageTitle: string;
  timestamp: string;
}

export interface TopicMasteryDetails {
  stagesVisited: string[];
  conceptsStudied: string[];
  animationsWatched: string[];
  tryItOperations: string[];
  predictionsSolved: string[];
  debuggingSolved: string[];
  quizScore: number | null;
  quizTotal: number;
  tutorQuestionsAsked: string[];
}

export const EMPTY_TOPIC_DETAILS: TopicMasteryDetails = {
  stagesVisited: [],
  conceptsStudied: [],
  animationsWatched: [],
  tryItOperations: [],
  predictionsSolved: [],
  debuggingSolved: [],
  quizScore: null,
  quizTotal: 0,
  tutorQuestionsAsked: [],
};

export type TopicActivityCategory =
  | "stagesVisited"
  | "conceptsStudied"
  | "animationsWatched"
  | "tryItOperations"
  | "predictionsSolved"
  | "debuggingSolved"
  | "tutorQuestionsAsked";

export interface ProgressState {
  lastVisitedTopic: {
    id: string;
    title: string;
    path: string;
  } | null;
  completedStages: Record<string, string[]>; // topicId -> stageIds
  topicDetails: Record<string, TopicMasteryDetails>; // topicId -> granular authentic tracking
  recentActivity: ActivityEvent[];
  savedTopics: string[]; // topicIds

  // Actions
  recordVisit: (topicId: string, title: string, path: string) => void;
  recordStageComplete: (topicId: string, topicTitle: string, stageId: string, stageTitle: string) => void;
  recordTopicActivity: (
    topicId: string,
    category: TopicActivityCategory,
    itemId: string,
  ) => void;
  recordTopicQuizScore: (topicId: string, score: number, total: number) => void;
  resetTopicProgress: (topicId: string) => void;
  toggleSaveTopic: (topicId: string) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      lastVisitedTopic: null,
      completedStages: {},
      topicDetails: {},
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

      recordTopicActivity: (topicId, category, itemId) => {
        const raw = get().topicDetails?.[topicId];
        const current: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...raw };
        const existingList = current[category] ?? [];
        if (existingList.includes(itemId)) return;

        set({
          topicDetails: {
            ...get().topicDetails,
            [topicId]: {
              ...current,
              [category]: [...existingList, itemId],
            },
          },
        });
      },

      recordTopicQuizScore: (topicId, score, total) => {
        const raw = get().topicDetails?.[topicId];
        const current: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...raw };
        set({
          topicDetails: {
            ...get().topicDetails,
            [topicId]: {
              ...current,
              quizScore: score,
              quizTotal: total,
            },
          },
        });
      },

      resetTopicProgress: (topicId) => {
        const nextCompleted = { ...get().completedStages };
        delete nextCompleted[topicId];
        const nextDetails = { ...get().topicDetails };
        delete nextDetails[topicId];
        set({
          completedStages: nextCompleted,
          topicDetails: nextDetails,
          recentActivity: get().recentActivity.filter((ev) => ev.topicId !== topicId),
        });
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
