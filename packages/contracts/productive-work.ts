export interface ProductiveWork {
  feedback?: WorkFeedback | null;
  id: string;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  kind: "writing" | "speaking";
  language: string;
  title: Record<string, string>;
  text: string;
  checks: boolean[];
  status: "draft" | "submitted" | "self-reviewed";
  revision: number;
  updatedAt: string;
}
export interface WorkFeedback {
  engine: "checks-v1";
  inputRevision: number;
  textHash: string;
  createdAt: string;
  issues: {
    code: string;
    evidence: string;
    replacement?: string;
    message: Record<string, string>;
    practice: Record<string, string>;
  }[];
  observed: { code: string; message: Record<string, string> }[];
  model: string;
  rubric: Record<string, string>[];
  focus: { text: string; pinyin?: string; guide: Record<string, string> }[];
}
export interface SaveProductiveWork {
  requestId: string;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  expectedRevision: number;
  text: string;
  checks: boolean[];
  action: "save" | "submit" | "self-review";
}
export function productiveLength(text: string, unit: "words" | "characters") {
  return unit === "characters"
    ? [...text.replace(/[\s\p{P}\p{S}]/gu, "")].length
    : (text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []).length;
}
