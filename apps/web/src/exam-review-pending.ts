import type { ReviewCommand } from "../../../packages/contracts/exam-observation-review.js";

export interface ReviewScope {
  userId: string;
  resourceId: string;
  ownerId: string;
  prefix: "attempts" | "matches";
}
const accountPrefix = (userId: string) =>
  `polyglot.exam-review.${encodeURIComponent(userId)}:`;
export const reviewPendingKey = (scope: ReviewScope) =>
  `${accountPrefix(scope.userId)}${scope.prefix}:${encodeURIComponent(scope.resourceId)}:${encodeURIComponent(scope.ownerId)}`;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function parsePendingReview(
  raw: string | null,
  scope: ReviewScope,
): ReviewCommand | null {
  try {
    if (!raw || raw.length > 16000) return null;
    const packet = JSON.parse(raw);
    if (
      !packet ||
      packet.version !== 1 ||
      Object.entries(scope).some(([key, value]) => packet[key] !== value)
    )
      return null;
    const body = packet.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) =>
          ![
            "requestId",
            "note",
            "expectedRevision",
            "action",
            "ownerId",
          ].includes(key),
      ) ||
      typeof body.requestId !== "string" ||
      !uuid.test(body.requestId) ||
      typeof body.note !== "string" ||
      !body.note.trim() ||
      body.note.length > 2000 ||
      (body.ownerId !== undefined && body.ownerId !== scope.ownerId)
    )
      return null;
    if (body.action === undefined) {
      if (body.expectedRevision !== undefined || body.ownerId !== scope.ownerId)
        return null;
    } else if (
      !["explain", "dismiss", "clarify"].includes(body.action) ||
      !Number.isInteger(body.expectedRevision) ||
      body.expectedRevision < 1 ||
      body.expectedRevision > 16
    )
      return null;
    return body;
  } catch {
    return null;
  }
}
export function discardAccountReviewRequests(
  storage: Pick<Storage, "length" | "key" | "removeItem">,
  userId: string,
) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(accountPrefix(userId))) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {}
}
