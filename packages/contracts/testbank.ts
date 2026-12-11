import type { MockRubricFeedback } from "./mock-rubric.js";
export interface MockExamOption {
  id: string;
  text: string;
}
export interface MockExamQuestion {
  id: string;
  sourceNumber: string;
  prompt: string;
  options: MockExamOption[];
  passageId?: string;
  skill: "reading" | "text-script";
}
export interface MockAdaptivePlan {version:'three-stage-practice-v1';stages:{questionCount:number;advanceCorrect:number|null}[]}
export interface MockExamTask {
  id: string;
  kind: "writing" | "speaking" | "written-response" | "ungraded-choice";
  prompt: string;
  sourceNumber?: string;
  options?: MockExamOption[];
  passageId?: string;
  assessed: false;
}
export interface MockExamPassage {
  id: string;
  kind: "reading" | "text-script";
  text: string;
}
export interface MockExamSummary {
  adaptive?:MockAdaptivePlan;
  id: string;
  revision: string;
  title: string;
  language: "en" | "zh" | "vi" | "trilingual";
  level: string;
  status: "ready" | "partial" | "unavailable";
  durationSeconds: number;
  timingBasis: "source" | "practice-policy-v1";
  sourcePath: string;
  sourceHash: string;
  sourceStartLine: number;
  sourceEndLine: number;
  questionCount: number;
  subjectiveTaskCount: number;
  declaredQuestionCount?: number;
  passageKinds: string[];
  warningCodes: string[];
  provenance: {
    kind: "AI-SYNTHESIZED";
    independentlyCalibrated: false;
    compilerVersion: string;
  };
}
export interface MockExamQuery {
  q?: string;
  sourcePath?: string;
  language?: string;
  includePartial?: boolean;
  page?: number;
  pageSize?: number;
}
export interface MockExamPage {
  revision: string;
  items: MockExamSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  sourceCount: number;
}
export interface MockExamResult {
  subjectiveFeedback?: MockRubricFeedback[];
  attemptId: string;
  formId: string;
  formRevision: string;
  submittedAt: string;
  reason: "submitted" | "deadline";
  score: number | null;
  correct: number;
  total: number;
  unassessedTasks: number;
  independentlyCalibrated: false;
  questions: (MockExamQuestion & {
    submittedOption: string | null;
    correctOption: string;
    correct: boolean;
    rationale: string | null;
  })[];
  solutionMarkdown: string;
}
export interface MockExamAttempt {
  adaptive?:{currentStage:number;totalStages:number;maximumQuestions:number};
  id: string;
  scope: "mock-exam";
  form: MockExamSummary;
  questions: MockExamQuestion[];
  subjectiveTasks: MockExamTask[];
  passages: MockExamPassage[];
  answers: Record<string, string>;
  revision: number;
  expiresAt: string;
  serverTime: string;
  result: MockExamResult | null;
}
export interface IssueMockExam {
  requestId: string;
  revision: string;
}
export interface SaveMockExam {
  answers: Record<string, string>;
  expectedRevision: number;
}
export interface SubmitMockExam extends SaveMockExam {
  requestId: string;
}
export interface AdvanceMockStage {requestId:string;expectedStage:number;expectedRevision:number}
