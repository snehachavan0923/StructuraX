import { AiTutorChat } from "../AiTutorChat";
import { offlineSllTutorAdapter } from "./sllData";

export interface SllTutorStageProps {
  askedIds: string[];
  onExplorePrompt: (promptId: string) => void;
}

export function SllTutorStage({ askedIds, onExplorePrompt }: SllTutorStageProps) {
  const prompts = offlineSllTutorAdapter.listPrompts();
  return <AiTutorChat topicId="singly-linked-list" title="Singly Linked List Study Tutor" prompts={prompts} askedIds={askedIds} onExplorePrompt={onExplorePrompt} />;
}
