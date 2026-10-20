import test from "node:test";
import assert from "node:assert/strict";
import { courses } from "../apps/learning/content.js";

test("checkpoint progression: explicit versioned paths cover every current course without language crossover", async () => {
  const { checkpointProgression } =
    await import("../apps/learning/checkpoint-progression.js");
  const paths = {
    en: ["en-everyday", "en-a1", "en-a2", "en-b1", "en-b2", "en-c1", "en-c2"],
    zh: [
      "zh-foundations",
      "zh-1",
      "zh-2",
      "zh-3",
      "zh-4",
      "zh-5",
      "zh-6",
      "zh-7",
      "zh-8",
      "zh-9",
    ],
  };
  for (const [language, path] of Object.entries(paths)) {
    for (const [index, id] of path.entries()) {
      const progression = checkpointProgression(id)!;
      assert.deepEqual(progression, {
        revision: "course-progression-v1",
        sourceCourseId: id,
        language,
        targetCourseId: path[index + 1] ?? null,
      });
      assert.equal(courses.find((c) => c.id === id)!.language, language);
      if (progression.targetCourseId)
        assert.equal(
          courses.find((c) => c.id === progression.targetCourseId)!.language,
          language,
        );
    }
  }
  assert.equal(Object.values(paths).flat().length, courses.length);
});

test("checkpoint progression: terminals and unconfigured courses are distinct and callers cannot mutate the shared policy", async () => {
  const { checkpointProgression } =
    await import("../apps/learning/checkpoint-progression.js");
  assert.equal(checkpointProgression("en-c2")!.targetCourseId, null);
  assert.equal(checkpointProgression("zh-9")!.targetCourseId, null);
  assert.equal(checkpointProgression("custom-course"), null);
  assert.equal(checkpointProgression("en-a10"), null);
  const mutable = checkpointProgression("en-a1")!;
  mutable.targetCourseId = "zh-9";
  assert.equal(checkpointProgression("en-a1")!.targetCourseId, "en-a2");
});
