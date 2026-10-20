import test from "node:test";
import assert from "node:assert/strict";
import { courses, lessons } from "../apps/learning/content.js";

test("course entry: access requires real placement evidence for the pinned course rather than a client-selected level", async () => {
  const { courseEntryPolicy, placementQualifiesForEntry } =
    await import("../apps/learning/course-access.js");
  for (const course of courses) {
    const units = lessons.filter((l) => l.courseId === course.id);
    const policy = courseEntryPolicy(course, "release-fixture", units);
    assert.equal(policy.revision, "course-entry-v1");
    assert.equal(policy.courseId, course.id);
    assert.equal(policy.minimumLevel, Math.min(...units.map((l) => l.level)));
    assert.equal(
      placementQualifiesForEntry(policy, policy.minimumLevel - 1),
      false,
    );
    assert.equal(
      placementQualifiesForEntry(
        policy,
        policy.minimumLevel,
        Array.from({ length: policy.minimumLevel }, (_, i) => i + 1),
      ),
      true,
    );
    assert.equal(placementQualifiesForEntry(policy, null), false);
    assert.equal(placementQualifiesForEntry(policy, Number.NaN), false);
    assert.equal(placementQualifiesForEntry(policy, 999), false);
  }
});

test("course entry: a diagnostic missing lower bands cannot claim advanced entry from its lowest available band", async () => {
  const { courseEntryPolicy, placementQualifiesForEntry } =
    await import("../apps/learning/course-access.js");
  const course = courses.find((c) => c.id === "en-c2")!;
  const policy = courseEntryPolicy(
    course,
    "release",
    lessons.filter((l) => l.courseId === course.id),
  );
  assert.equal(placementQualifiesForEntry(policy, 6, [6]), false);
  assert.equal(placementQualifiesForEntry(policy, 6), false);
  assert.equal(placementQualifiesForEntry(policy, 6, [1, 2, 3, 4, 5, 6]), true);
});

test("course entry: empty, foreign, duplicate or mixed-language scope cannot generate a permissive entry policy", async () => {
  const { courseEntryPolicy } =
    await import("../apps/learning/course-access.js");
  const course = courses.find((c) => c.id === "en-c2")!;
  const units = lessons.filter((l) => l.courseId === course.id);
  assert.throws(() => courseEntryPolicy(course, "release", []));
  assert.throws(() => courseEntryPolicy(course, "", units));
  assert.throws(() =>
    courseEntryPolicy(course, "release", [...units, units[0]!]),
  );
  assert.throws(() =>
    courseEntryPolicy(
      course,
      "release",
      lessons.filter((l) => l.courseId === "zh-9"),
    ),
  );
  const drift = structuredClone(units);
  drift[0]!.audioLocale = "zh-CN";
  assert.throws(() => courseEntryPolicy(course, "release", drift));
});

test("course entry: issued entry-policy versions cannot be silently lowered or reinterpreted", async () => {
  const { courseEntryPolicy, placementQualifiesForEntry } =
    await import("../apps/learning/course-access.js");
  const course = courses.find((c) => c.id === "en-c2")!;
  const policy = courseEntryPolicy(
    course,
    "release",
    lessons.filter((l) => l.courseId === course.id),
  );
  assert.throws(() =>
    placementQualifiesForEntry({ ...policy, revision: "unknown" }, 6),
  );
  assert.throws(() =>
    placementQualifiesForEntry({ ...policy, minimumLevel: 0 }, 1),
  );
  assert.ok(!("score" in policy) && !("grant" in policy));
});
