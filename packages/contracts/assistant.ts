import type { Locale, Lesson, Question } from "./index.js";

export type AssistantScope =
  | { kind: "product" }
  | { kind: "course"; courseId: string; releaseId: string }
  | { kind: "lesson"; lessonId: string; version: number }
  | { kind: "checkpointPractice"; attemptId: string; questionId: string }
  | { kind: "ownedResource"; resourceId: string; revision: string }
  | { kind: "vaultResource"; resourceId: string; revision: string };

export interface CheckpointPracticeContext {
  attemptId: string;
  question: Question;
  lesson: Lesson;
  contentSha256: string;
}

export interface AssistantReply {
  threadId: string;
  messageId: string;
  answer: string;
  source: string;
  liveAI: boolean;
  scopeRevision: string;
  citations?: { title: string; excerpt: string }[];
}
export interface AssistantMessage {
  messageId: string;
  question: string;
  locale: Locale;
  response: AssistantReply;
  createdAt: string;
}
export interface AssistantChat {
  threadId?: string;
  scope: AssistantScope;
  requestId: string;
  locale: Locale;
  question: string;
}
