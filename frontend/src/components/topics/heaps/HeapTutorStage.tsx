import { AiTutorChat } from "../AiTutorChat";
import { getCuratedHeapTutorReply } from "./heapData";

export interface HeapTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "How does a Binary Heap differ from a Binary Search Tree?",
  "How do parent, left child, and right child index formulas work in a 0-indexed array?",
  "Why is bottom-up Floyd Build Heap O(n) instead of O(n log n)?",
  "How does Heap Sort sort an array in-place in O(n log n)?",
];

export function HeapTutorStage({ askedQuestions, onQuestionAsked }: HeapTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedHeapTutorReply(question);
    return { id: `heap-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="heaps" title="Heap Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
