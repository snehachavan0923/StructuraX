import { AiTutorChat } from "../AiTutorChat";
import { getCuratedTreeTutorReply } from "./treeData";

export interface TreeTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "How does BST deletion handle a node with two children?",
  "Why does Inorder traversal produce sorted values in a BST?",
  "How do Array and Linked binary tree representations compare?",
  "What is the difference between node depth, height, leaf, and degree?",
  "How do Expression Trees and N-ary/Forest conversions work?",
];

export function TreeTutorStage({ askedQuestions, onQuestionAsked }: TreeTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedTreeTutorReply(question);
    return { id: `tree-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="trees" title="Tree Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
