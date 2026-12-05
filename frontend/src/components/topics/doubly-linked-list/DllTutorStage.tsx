import { AiTutorChat } from "../AiTutorChat";
import { offlineDllTutorAdapter } from "./dllData";

export interface DllTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function DllTutorStage({ askedIds, onExplorePrompt }: DllTutorStageProps) {
  const prompts = offlineDllTutorAdapter.listPrompts().map((prompt) => ({
    id: prompt.id,
    category: prompt.category,
    question: prompt.prompt,
    shortAnswer: prompt.shortAnswer,
    deepExplanation: prompt.detailedExplanation,
  }));
  return <AiTutorChat topicId="doubly-linked-list" title="Doubly Linked List Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
