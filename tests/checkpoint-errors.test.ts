import test from "node:test";
import assert from "node:assert/strict";
import { errorMessage } from "../packages/contracts/errors.js";

test("checkpoint errors: learners get localized recovery instructions rather than a generic failure or implementation note", () => {
  for (const code of [
    "PLACEMENT_PREVIEW_CHANGED",
    "QUESTION_NOT_FOUND",
    "PLACEMENT_REUSE_UNAVAILABLE",
    "CHECKPOINTS_UNAVAILABLE",
    "CHECKPOINT_UNAVAILABLE",
    "CHECKPOINT_BANK_UNAVAILABLE",
    "CHECKPOINT_MEDIA_UNAVAILABLE",
    "CHECKPOINT_TARGET_UNAVAILABLE",
    "CHECKPOINT_INELIGIBLE",
    "CHECKPOINT_ACTIVE",
    "CHECKPOINT_RETAKE_REQUIRED",
    "CHECKPOINT_PREVIEW_CHANGED",
    "CHECKPOINT_TOO_MANY_REQUESTS",
    "CURRICULUM_CHANGED",
    "INVALID_CHECKPOINT_ANSWER",
    "CHECKPOINT_SNAPSHOT_INVALID",
    "CHECKPOINT_RESULT_MISSING",
  ]) {
    for (const locale of ["vi", "en", "zh"] as const) {
      const message = errorMessage(code, locale);
      assert.notEqual(
        message,
        errorMessage("NOT_A_REAL_CODE", locale),
        `${locale}:${code}`,
      );
      assert.doesNotMatch(
        message,
        /PostgreSQL|schema|blueprint|migration|CHECKPOINT_|payload_hash/,
      );
    }
  }
});
