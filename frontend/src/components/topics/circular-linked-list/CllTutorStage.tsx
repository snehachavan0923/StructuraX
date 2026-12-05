import { AiTutorChat } from "../AiTutorChat";
import { offlineCllTutorAdapter } from "./cllData";

export interface CllTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function CllTutorStage({ askedIds, onExplorePrompt }: CllTutorStageProps) {
  const prompts = offlineCllTutorAdapter.listPrompts().map((prompt) => ({
    id: prompt.id,
    category: prompt.category,
    question: prompt.question,
    shortAnswer: prompt.curatedAnswer,
  }));
  return <AiTutorChat topicId="circular-linked-list" title="Circular Linked List Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
