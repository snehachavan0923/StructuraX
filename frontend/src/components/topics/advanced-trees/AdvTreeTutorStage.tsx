import { AiTutorChat } from "../AiTutorChat";
import { getCuratedAdvancedTreeTutorReply } from "./advancedTreeData";

export interface AdvTreeTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "Why does AVL need LR and RL double rotations instead of only LL/RR?",
  "How does a B+ Tree leaf split differ from a B-Tree split?",
  "Why do B-Trees use Borrow vs Merge during deletion?",
  "What happens during Zig-Zig and Zig-Zag in a Splay Tree?",
  "How does Trie deletion safely remove 'car' without breaking 'cat'?",
];

export function AdvTreeTutorStage({ askedQuestions, onQuestionAsked }: AdvTreeTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedAdvancedTreeTutorReply(question);
    return { id: `advanced-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="advanced-trees" title="Advanced Trees Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
