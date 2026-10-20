import test from "node:test";
import assert from "node:assert/strict";

const input = {
  requestId: "11111111-1111-4111-8111-111111111111",
  releaseId: "22222222-2222-4222-8222-222222222222",
  previewId: "a".repeat(64),
  mode: "exam",
};
test("checkpoint retry receipt: a stored issue intent survives acknowledgement loss only for the same account/course", async () => {
  const { parsePendingCheckpoint, checkpointPendingKey } =
    await import("../apps/web/src/checkpoint-pending.js");
  const raw = JSON.stringify({ userId: "owner-a", courseId: "en-a1", input });
  assert.deepEqual(parsePendingCheckpoint(raw, "owner-a", "en-a1"), input);
  assert.equal(parsePendingCheckpoint(raw, "owner-b", "en-a1"), null);
  assert.equal(parsePendingCheckpoint(raw, "owner-a", "zh-1"), null);
  assert.notEqual(
    checkpointPendingKey("owner-a", "en-a1"),
    checkpointPendingKey("owner-b", "en-a1"),
  );
  assert.notEqual(
    checkpointPendingKey("a:b", "c"),
    checkpointPendingKey("a", "b:c"),
  );
});
test("checkpoint retry receipt: malformed, foreign-field or unsupported-mode storage is never posted", async () => {
  const { parsePendingCheckpoint } =
    await import("../apps/web/src/checkpoint-pending.js");
  for (const raw of [
    null,
    "not json",
    "[]",
    "null",
    JSON.stringify({
      userId: "a",
      courseId: "en-a1",
      input: { ...input, mode: "ranked" },
    }),
    JSON.stringify({
      userId: "a",
      courseId: "en-a1",
      input: { ...input, eligible: true },
    }),
    JSON.stringify({
      userId: "a",
      courseId: "en-a1",
      input: { ...input, retakeOf: "not-uuid" },
    }),
  ])
    assert.equal(parsePendingCheckpoint(raw, "a", "en-a1"), null);
});
