import { AiTutorChat } from "../AiTutorChat";
import { offlinePolyTutorAdapter } from "./polyData";

export interface PolyTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function PolyTutorStage({ askedIds, onExplorePrompt }: PolyTutorStageProps) {
  const prompts = offlinePolyTutorAdapter.listPrompts().map((prompt) => ({
    id: prompt.id,
    category: prompt.category,
    question: prompt.question,
    shortAnswer: prompt.curatedAnswer,
  }));
  return <AiTutorChat topicId="polynomial-applications" title="Polynomial Applications Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
