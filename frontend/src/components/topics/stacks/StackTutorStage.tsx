import { AiTutorChat } from "../AiTutorChat";
import { offlineStackTutorAdapter } from "./stackData";

export interface StackTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function StackTutorStage({ askedIds, onExplorePrompt }: StackTutorStageProps) {
  const prompts = offlineStackTutorAdapter.listPrompts().map((prompt) => ({
    id: prompt.id,
    category: prompt.category,
    question: prompt.question,
    shortAnswer: prompt.curatedAnswer,
  }));
  return <AiTutorChat topicId="stack-operations" title="Stack Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
