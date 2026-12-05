import { AiTutorChat } from "../AiTutorChat";
import { getCuratedQueueTutorReply } from "./queueData";

export interface QueueTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "Why does a Simple Linear Array Queue trigger False Overflow?",
  "How does Circular Queue modulo wraparound reuse freed slots?",
  "Why must Linked-List Queue dequeue set rear = NULL when front becomes NULL?",
  "What is the difference between Input-Restricted and Output-Restricted Deques?",
  "How does a Priority Queue decide which element is dequeued next?",
];

export function QueueTutorStage({ askedQuestions, onQuestionAsked }: QueueTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedQueueTutorReply(question);
    return { id: `queue-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="queues" title="Queue Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
