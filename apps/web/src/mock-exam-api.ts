import { api } from "./api.js";
import type { MockRubricFeedback } from "../../../packages/contracts/mock-rubric.js";
import type {
  MockExamPage,
  MockExamQuery,
  MockExamAttempt,
  IssueMockExam,
  SaveMockExam,
  SubmitMockExam,
  MockExamResult,
  AdvanceMockStage,
} from "../../../packages/contracts/testbank.js";
export const advanceMockStage=(id:string,input:AdvanceMockStage,signal?:AbortSignal)=>api<MockExamAttempt>(`/mock-attempts/${encodeURIComponent(id)}/advance`,'POST',input,signal);
export type {
  MockExamPage,
  MockExamQuery,
  MockExamAttempt,
  MockExamResult,
} from "../../../packages/contracts/testbank.js";
export function listMockExams(query: MockExamQuery = {}, signal?: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== "") params.set(key, String(value));
  return api<MockExamPage>(
    "/mock-exams" + (params.size ? "?" + params : ""),
    "GET",
    undefined,
    signal,
  );
}
export const issueMockExam = (
  id: string,
  input: IssueMockExam,
  signal?: AbortSignal,
) =>
  api<MockExamAttempt>(
    `/mock-exams/${encodeURIComponent(id)}/attempts`,
    "POST",
    input,
    signal,
  );
export const getMockAttempt = (id: string, signal?: AbortSignal) =>
  api<MockExamAttempt>(
    `/mock-attempts/${encodeURIComponent(id)}`,
    "GET",
    undefined,
    signal,
  );
export const getMockRubric = (id: string, signal?: AbortSignal) =>
  api<MockRubricFeedback[]>(`/mock-attempts/${encodeURIComponent(id)}/rubric`, "GET", undefined, signal);
export const saveMockAnswers = (
  id: string,
  input: SaveMockExam,
  signal?: AbortSignal,
) =>
  api<{
    answers: Record<string, string>;
    revision: number;
    serverTime: string;
  }>(`/mock-attempts/${encodeURIComponent(id)}/answers`, "PUT", input, signal);
export const submitMockExam = (
  id: string,
  input: SubmitMockExam,
  signal?: AbortSignal,
) =>
  api<MockExamResult>(
    `/mock-attempts/${encodeURIComponent(id)}/submit`,
    "POST",
    input,
    signal,
  );
export const listMockAttempts = (signal?: AbortSignal) =>
  api<{
    items: {
      id: string;
      form: MockExamAttempt["form"];
      expiresAt: string;
      result: Pick<
        MockExamResult,
        "score" | "correct" | "total" | "reason"
      > | null;
    }[];
    total: number;
  }>("/mock-attempts?pageSize=20", "GET", undefined, signal);
