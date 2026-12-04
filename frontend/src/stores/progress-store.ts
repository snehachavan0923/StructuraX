import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  createMyActivity,
  removeMyBookmark,
  resetMyTopicProgress,
  saveMyLearningState,
  saveMyBookmark,
  upsertMyTopicProgress,
  type ProgressSnapshotResponse,
} from "../lib/api";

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

interface GuestProgressSnapshot {
  lastVisitedTopic: {
    id: string;
    title: string;
    path: string;
  } | null;
  completedStages: Record<string, string[]>;
  topicDetails: Record<string, TopicMasteryDetails>;
  recentActivity: ActivityEvent[];
  savedTopics: string[];
}

const DEFAULT_GUEST_SAVED_TOPICS: string[] = [];

export interface ProgressState {
  activeUserSub: string | null;
  hydrationStatus: "idle" | "hydrating" | "hydrated" | "error";
  hydrationError: string | null;
  lastVisitedTopic: {
    id: string;
    title: string;
    path: string;
  } | null;
  completedStages: Record<string, string[]>; // topicId -> stageIds
  topicDetails: Record<string, TopicMasteryDetails>; // topicId -> granular authentic tracking
  recentActivity: ActivityEvent[];
  savedTopics: string[]; // topicIds
  guestSnapshot: GuestProgressSnapshot;

  // Actions
  recordVisit: (topicId: string, title: string, path: string) => Promise<void>;
  recordStageComplete: (
    topicId: string,
    topicTitle: string,
    stageId: string,
    stageTitle: string,
  ) => Promise<void>;
  recordTopicActivity: (
    topicId: string,
    category: TopicActivityCategory,
    itemId: string,
  ) => Promise<void>;
  recordTopicQuizScore: (topicId: string, score: number, total: number) => Promise<void>;
  resetTopicProgress: (topicId: string) => Promise<void>;
  toggleSaveTopic: (topicId: string) => Promise<void>;
  beginAuthenticatedStudentSwitch: (sub: string) => void;
  hydrateForAuthenticatedStudent: (sub: string, snapshot: ProgressSnapshotResponse) => void;
  setHydrationStatus: (status: "idle" | "hydrating" | "hydrated" | "error", error?: string | null) => void;
  clearAuthenticatedSession: () => void;
}

function buildGuestSnapshot(state: ProgressState): GuestProgressSnapshot {
  if (state.activeUserSub !== null) {
    return state.guestSnapshot;
  }
  return {
    lastVisitedTopic: state.lastVisitedTopic,
    completedStages: state.completedStages,
    topicDetails: state.topicDetails,
    recentActivity: state.recentActivity,
    savedTopics: state.savedTopics,
  };
}

async function syncStateToServer(state: ProgressState): Promise<void> {
  if (!state.activeUserSub) return;
  await saveMyLearningState({
    last_visited_topic: state.lastVisitedTopic,
    recent_activity: state.recentActivity,
    saved_topics: state.savedTopics,
  });
}

async function syncTopicToServer(state: ProgressState, topicId: string): Promise<void> {
  if (!state.activeUserSub) return;
  const completedStages = state.completedStages[topicId] || [];
  const topicDetails = {
    ...EMPTY_TOPIC_DETAILS,
    ...(state.topicDetails?.[topicId] ?? {}),
  };
  await upsertMyTopicProgress(topicId, {
    completed_stages: completedStages,
    topic_details: topicDetails,
  });
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      activeUserSub: null,
      hydrationStatus: "idle",
      hydrationError: null,
      lastVisitedTopic: null,
      completedStages: {},
      topicDetails: {},
      recentActivity: [],
      savedTopics: DEFAULT_GUEST_SAVED_TOPICS,
      guestSnapshot: {
        lastVisitedTopic: null,
        completedStages: {},
        topicDetails: {},
        recentActivity: [],
        savedTopics: DEFAULT_GUEST_SAVED_TOPICS,
      },

      recordVisit: async (topicId, title, path) => {
        const nextVisited = { id: topicId, title, path };
        set((state) => {
          const nextState = {
            ...state,
            lastVisitedTopic: nextVisited,
          };
          return {
            lastVisitedTopic: nextVisited,
            guestSnapshot: buildGuestSnapshot(nextState),
          };
        });
        try {
          await syncStateToServer(get());
        } catch (error) {
          set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to save learning state" });
          return;
        }
        if (get().activeUserSub) {
          try {
            await createMyActivity({
              activity_type: "topic_opened",
              topic_id: topicId,
              description: `Opened ${title}`,
              stage_or_operation: "topic visit",
            });
          } catch (error) {
            set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to record activity" });
          }
        }
      },

      recordStageComplete: async (topicId, topicTitle, stageId, stageTitle) => {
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

          const updatedActivity = [newEvent, ...get().recentActivity.slice(0, 9)];
          set((state) => {
            const nextState = {
              ...state,
              completedStages: updatedStages,
              recentActivity: updatedActivity,
            };
            return {
              completedStages: updatedStages,
              recentActivity: updatedActivity,
              guestSnapshot: buildGuestSnapshot(nextState),
            };
          });
          const after = get();
          try {
            await syncTopicToServer(after, topicId);
            await syncStateToServer(after);
            if (get().activeUserSub) {
              await createMyActivity({
                activity_type: "stage_completed",
                topic_id: topicId,
                description: `Completed ${stageTitle}`,
                stage_or_operation: stageTitle,
              });
            }
          } catch (error) {
            set({
              completedStages:
                updatedStages[topicId]?.length
                  ? {
                      ...updatedStages,
                      [topicId]: updatedStages[topicId].filter((id) => id !== stageId),
                    }
                  : updatedStages,
              recentActivity: get().recentActivity.filter((event) => event.id !== newEvent.id),
            });
            set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to save learning progress" });
          }
        }
      },

      recordTopicActivity: async (topicId, category, itemId) => {
        const raw = get().topicDetails?.[topicId];
        const current: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...raw };
        const existingList = current[category] ?? [];
        if (existingList.includes(itemId)) return;

        const nextDetails = {
          ...get().topicDetails,
          [topicId]: {
            ...current,
            [category]: [...existingList, itemId],
          },
        };
        set((state) => {
          const nextState = {
            ...state,
            topicDetails: nextDetails,
          };
          return {
            topicDetails: nextDetails,
            guestSnapshot: buildGuestSnapshot(nextState),
          };
        });
        try {
          await syncTopicToServer(get(), topicId);
        } catch (error) {
          set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to save topic activity" });
        }
      },

      recordTopicQuizScore: async (topicId, score, total) => {
        const raw = get().topicDetails?.[topicId];
        const current: TopicMasteryDetails = { ...EMPTY_TOPIC_DETAILS, ...raw };
        const nextDetails = {
          ...get().topicDetails,
          [topicId]: {
            ...current,
            quizScore: score,
            quizTotal: total,
          },
        };
        set((state) => {
          const nextState = {
            ...state,
            topicDetails: nextDetails,
          };
          return {
            topicDetails: nextDetails,
            guestSnapshot: buildGuestSnapshot(nextState),
          };
        });
        try {
          await syncTopicToServer(get(), topicId);
        } catch (error) {
          set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to save quiz progress" });
        }
      },

      resetTopicProgress: async (topicId) => {
        const nextCompleted = { ...get().completedStages };
        delete nextCompleted[topicId];
        const nextDetails = { ...get().topicDetails };
        delete nextDetails[topicId];
        const nextActivity = get().recentActivity.filter((ev) => ev.topicId !== topicId);

        set((state) => {
          const nextState = {
            ...state,
            completedStages: nextCompleted,
            topicDetails: nextDetails,
            recentActivity: nextActivity,
          };
          return {
            completedStages: nextCompleted,
            topicDetails: nextDetails,
            recentActivity: nextActivity,
            guestSnapshot: buildGuestSnapshot(nextState),
          };
        });

        const after = get();
        if (after.activeUserSub) {
          try {
            await resetMyTopicProgress(topicId);
            await syncStateToServer(after);
          } catch (error) {
            set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to reset topic progress" });
          }
        }
      },

      toggleSaveTopic: async (topicId) => {
        const saved = get().savedTopics;
        const previousSaved = [...saved];
        const nextSaved = saved.includes(topicId)
          ? saved.filter((id) => id !== topicId)
          : [...saved, topicId];
        set((state) => {
          const nextState = {
            ...state,
            savedTopics: nextSaved,
          };
          return {
            savedTopics: nextSaved,
            guestSnapshot: buildGuestSnapshot(nextState),
          };
        });
        if (get().activeUserSub) {
          try {
            if (get().savedTopics.includes(topicId)) {
              await saveMyBookmark(topicId);
            } else {
              await removeMyBookmark(topicId);
            }
          } catch (error) {
            set({ savedTopics: previousSaved });
            set({ hydrationStatus: "error", hydrationError: error instanceof Error ? error.message : "Failed to update bookmark" });
          }
        }
      },

      beginAuthenticatedStudentSwitch: (sub) => {
        const current = get();
        set({
          activeUserSub: sub,
          hydrationStatus: "hydrating",
          hydrationError: null,
          guestSnapshot: buildGuestSnapshot(current),
          lastVisitedTopic: null,
          completedStages: {},
          topicDetails: {},
          recentActivity: [],
          savedTopics: [],
        });
      },

      setHydrationStatus: (status, error = null) => {
        set({ hydrationStatus: status, hydrationError: error });
      },

      hydrateForAuthenticatedStudent: (sub, snapshot) => {
        const current = get();
        const preservedGuest = buildGuestSnapshot(current);

        const nextCompleted: Record<string, string[]> = {};
        const nextDetails: Record<string, TopicMasteryDetails> = {};
        for (const [topicId, item] of Object.entries(snapshot.topics || {})) {
          nextCompleted[topicId] = item.completed_stages || [];
          nextDetails[topicId] = {
            ...EMPTY_TOPIC_DETAILS,
            ...(item.topic_details as Partial<TopicMasteryDetails>),
          };
        }

        set({
          activeUserSub: sub,
          hydrationStatus: "hydrated",
          hydrationError: null,
          guestSnapshot: preservedGuest,
          lastVisitedTopic: snapshot.last_visited_topic ?? null,
          completedStages: nextCompleted,
          topicDetails: nextDetails,
          recentActivity: snapshot.recent_activity || [],
          savedTopics: snapshot.saved_topics || [],
        });
      },

      clearAuthenticatedSession: () => {
        const current = get();
        if (current.activeUserSub === null) return;
        const guest = current.guestSnapshot || {
          lastVisitedTopic: null,
          completedStages: {},
          topicDetails: {},
          recentActivity: [],
          savedTopics: DEFAULT_GUEST_SAVED_TOPICS,
        };
        set({
          activeUserSub: null,
          hydrationStatus: "idle",
          hydrationError: null,
          lastVisitedTopic: guest.lastVisitedTopic,
          completedStages: guest.completedStages,
          topicDetails: guest.topicDetails,
          recentActivity: guest.recentActivity,
          savedTopics: guest.savedTopics,
        });
      },
    }),
    {
      name: "structurax-learner-progress",
      partialize: (state) => ({
        lastVisitedTopic: state.activeUserSub
          ? state.guestSnapshot.lastVisitedTopic
          : state.lastVisitedTopic,
        completedStages: state.activeUserSub
          ? state.guestSnapshot.completedStages
          : state.completedStages,
        topicDetails: state.activeUserSub
          ? state.guestSnapshot.topicDetails
          : state.topicDetails,
        recentActivity: state.activeUserSub
          ? state.guestSnapshot.recentActivity
          : state.recentActivity,
        savedTopics: state.activeUserSub
          ? state.guestSnapshot.savedTopics
          : state.savedTopics,
        guestSnapshot: buildGuestSnapshot(state),
      }),
    },
  ),
);
