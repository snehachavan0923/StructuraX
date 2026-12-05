import { AiTutorChat } from "../AiTutorChat";
import { getCuratedHashTutorReply } from "./hashingData";

export interface HashingTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "How does Separate Chaining differ from Open Addressing?",
  "Why must Open Addressing mark deleted slots as TOMBSTONE?",
  "How does Double Hashing prevent step sizes of 0?",
  "Why does resizing require rehashing every entry modulo newCapacity?",
];

export function HashingTutorStage({ askedQuestions, onQuestionAsked }: HashingTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedHashTutorReply(question);
    return { id: `hash-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="hashing" title="Hashing Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
