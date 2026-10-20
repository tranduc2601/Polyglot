import test from "node:test";
import assert from "node:assert/strict";
import type { CurriculumRelease } from "../packages/contracts/curriculum-release.js";
import { checkpointEligibility } from "../apps/learning/course-checkpoint.js";

function release(required = 20, optional = 5): CurriculumRelease {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    courseId: "checkpoint-course",
    revision: 1,
    requiredLessonIds: Array.from(
      { length: required },
      (_, i) => `required-${i + 1}`,
    ),
    optionalLessonIds: Array.from(
      { length: optional },
      (_, i) => `optional-${i + 1}`,
    ),
    frameworkRef: {
      examFamily: "custom",
      version: "fixture-v1",
      sourceUrl: "https://example.invalid/checkpoint",
      targetBand: "Internal practice",
    },
    blueprintRef: "checkpoint-fixture-v1",
    status: "published",
    validationPolicy: "curriculum-v1",
  };
}

test("checkpoint eligibility: 13/20 plus all five optional lessons does not reach the required 14", () => {
  const pinned = release();
  assert.deepEqual(
    checkpointEligibility(pinned, [
      ...pinned.requiredLessonIds.slice(0, 13),
      ...pinned.optionalLessonIds,
    ]),
    {
      releaseId: pinned.id,
      required: 20,
      completed: 13,
      minimumRequired: 14,
      eligible: false,
      reasons: ["insufficient-completions"],
    },
  );
});

test("checkpoint eligibility: 14 distinct required completions opens assessment eligibility without issuing a pass or grant", () => {
  const pinned = release();
  assert.deepEqual(
    checkpointEligibility(pinned, pinned.requiredLessonIds.slice(0, 14)),
    {
      releaseId: pinned.id,
      required: 20,
      completed: 14,
      minimumRequired: 14,
      eligible: true,
      reasons: [],
    },
  );
});

test("checkpoint eligibility: retries, retired IDs and another course's work cannot inflate completed lessons", () => {
  const pinned = release();
  const completed = [
    ...pinned.requiredLessonIds.slice(0, 13),
    ...Array<string>(20).fill("required-1"),
    ...pinned.optionalLessonIds,
    "retired-lesson",
    "another-course-required-14",
  ];
  const result = checkpointEligibility(pinned, completed);
  assert.equal(result.completed, 13);
  assert.equal(result.eligible, false);
});

test("checkpoint eligibility: a preserved 12-unit release retains its own nine-unit threshold", () => {
  const pinned = release(12, 0);
  pinned.validationPolicy = "legacy-preserved";
  const result = checkpointEligibility(
    pinned,
    pinned.requiredLessonIds.slice(0, 9),
  );
  assert.equal(result.releaseId, pinned.id);
  assert.equal(result.required, 12);
  assert.equal(result.minimumRequired, 9);
  assert.equal(result.eligible, true);
});

test("checkpoint eligibility: a fractional threshold rounds up, and one required lesson cannot be skipped", () => {
  const twentyOne = release(21, 0);
  assert.equal(
    checkpointEligibility(twentyOne, twentyOne.requiredLessonIds.slice(0, 14))
      .eligible,
    false,
  );
  assert.equal(
    checkpointEligibility(twentyOne, twentyOne.requiredLessonIds.slice(0, 15))
      .eligible,
    true,
  );
  const one = release(1, 0);
  assert.equal(checkpointEligibility(one, []).eligible, false);
  assert.equal(
    checkpointEligibility(one, one.requiredLessonIds).minimumRequired,
    1,
  );
});

test("checkpoint eligibility: empty required content never automatically qualifies a learner", () => {
  const result = checkpointEligibility(release(0), ["optional-1"]);
  assert.equal(result.required, 0);
  assert.equal(result.completed, 0);
  assert.equal(result.eligible, false);
  assert.deepEqual(result.reasons, ["no-required-lessons"]);
});

test("checkpoint eligibility: repeated required membership is counted once without mutating release or completion history", () => {
  const pinned = release();
  pinned.requiredLessonIds.push("required-1");
  const completed = pinned.requiredLessonIds.slice(0, 14);
  const before = structuredClone({ pinned, completed });
  const result = checkpointEligibility(pinned, completed);
  assert.equal(result.required, 20);
  assert.equal(result.completed, 14);
  assert.equal(result.minimumRequired, 14);
  assert.equal(result.eligible, true);
  assert.deepEqual({ pinned, completed }, before);
});
