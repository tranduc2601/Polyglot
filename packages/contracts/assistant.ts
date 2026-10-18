import type { Locale } from "./index.js";

export type AssistantScope =
  | { kind: "product" }
  | { kind: "course"; courseId: string; releaseId: string }
  | { kind: "lesson"; lessonId: string; version: number }
  | { kind: "ownedResource"; resourceId: string; revision: string };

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
