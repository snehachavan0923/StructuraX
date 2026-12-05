import { AiTutorChat } from "../AiTutorChat";
import { getCuratedGraphTutorReply } from "./graphData";

export interface GraphTutorStageProps {
  askedQuestions: string[];
  onQuestionAsked: (promptKey: string) => void;
}

const suggested = [
  "When should I choose an Adjacency Matrix over an Adjacency List?",
  "Why must BFS mark a neighbor visited on ENQUEUE instead of dequeue?",
  "How does Directed cycle detection differ from Undirected cycle detection?",
  "Why does Dijkstra require non-negative edge weights?",
];

export function GraphTutorStage({ askedQuestions, onQuestionAsked }: GraphTutorStageProps) {
  const prompts = suggested.map((question, index) => {
    const reply = getCuratedGraphTutorReply(question);
    return { id: `graph-curated-${index}`, question, shortAnswer: reply.answer, keyTakeaway: reply.keyRule };
  });
  return <AiTutorChat topicId="graph-traversals" title="Graph Study Tutor" prompts={prompts} askedIds={askedQuestions} onExplorePrompt={onQuestionAsked} />;
}
