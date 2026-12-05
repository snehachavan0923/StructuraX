import { AiTutorChat } from "../AiTutorChat";
import { offlineMemoryTutorAdapter } from "./memoryData";

export interface TutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function TutorStage({ askedIds, onExplorePrompt }: TutorStageProps) {
  const prompts = offlineMemoryTutorAdapter.listPrompts();
  return <AiTutorChat topicId="static-dynamic-memory" title="Memory Allocation Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
