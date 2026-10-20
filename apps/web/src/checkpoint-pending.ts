import type { IssueCheckpoint } from "../../../packages/contracts/course-checkpoint.js";
export const checkpointPendingKey = (userId: string, courseId: string) =>
  `polyglot.checkpoint-issue.${JSON.stringify([userId, courseId])}`;
export function parsePendingCheckpoint(
  raw: string | null,
  userId: string,
  courseId: string,
): IssueCheckpoint | null {
  if (!raw || raw.length > 2000) return null;
  try {
    const stored = JSON.parse(raw),
      input = stored?.input;
    const uuid = (value: unknown) =>
      typeof value === "string" &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
    if (
      stored.userId !== userId ||
      stored.courseId !== courseId ||
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      !uuid(input.requestId) ||
      !uuid(input.releaseId) ||
      typeof input.previewId !== "string" ||
      !/^[a-f0-9]{64}$/.test(input.previewId) ||
      (input.retakeOf !== undefined && !uuid(input.retakeOf)) ||
      (input.mode !== undefined &&
        input.mode !== "exam" &&
        input.mode !== "practice") ||
      Object.keys(input).some(
        (key) =>
          !["requestId", "releaseId", "previewId", "retakeOf", "mode"].includes(
            key,
          ),
      )
    )
      return null;
    return input;
  } catch {
    return null;
  }
}
