import test from "node:test";
import assert from "node:assert/strict";
import * as releases from "../apps/learning/curriculum-releases.js";
import { courses, lessons } from "../apps/learning/content.js";
const validate = (input: any): { code: string; lessonId?: string }[] => {
  const fn = (releases as any).validateCurriculumRelease;
  assert.equal(
    typeof fn,
    "function",
    "release publication needs substantive coverage validation",
  );
  return fn(input);
};
const fixture = () => {
  const course = { ...courses.find((c) => c.id === "en-a1")!, lessonCount: 20 };
  const units = lessons
    .filter((l) => ["en-a1", "en-a2"].includes(l.courseId))
    .slice(0, 20)
    .map((l, i) => ({
      ...structuredClone(l),
      courseId: course.id,
      position: i + 1,
      title: {
        vi: `Bài kiểm thử ${i + 1}`,
        en: `Fixture lesson ${i + 1}`,
        zh: `测试课${i + 1}`,
      },
      provenance: {
        kind: "original",
        revision: "fixture-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  return {
    course,
    lessons: units,
    requiredLessonIds: units.map((l) => l.id),
    optionalLessonIds: [],
    frameworkRef: {
      examFamily: "CEFR",
      version: "2020",
      sourceUrl:
        "https://www.coe.int/en/web/common-european-framework-reference-languages",
      targetBand: "A1",
    },
    blueprintRef: "fixture-blueprint-1",
    audioReady: () => true,
  };
};
test("release coverage: 20 real unique units pass; fewer required units and duplicated content fail", () => {
  const input = fixture();
  assert.deepEqual(validate(input), []);
  assert.ok(
    validate({
      ...input,
      requiredLessonIds: input.requiredLessonIds.slice(0, 19),
      optionalLessonIds: [input.requiredLessonIds[19]],
    }).some((e) => e.code === "REQUIRED_LESSON_COUNT"),
  );
  input.lessons[19]!.text = input.lessons[0]!.text;
  assert.ok(validate(input).some((e) => e.code === "DUPLICATE_LESSON_CONTENT"));
});
test("release coverage: objectives, translations, productive modalities and actual media readiness cannot be replaced by 20 titles", () => {
  const input = fixture();
  const broken = structuredClone(input.lessons[0]!);
  broken.unit!.objectives = [];
  broken.unit!.readingTranslation.vi = "";
  broken.unit!.tasks = broken.unit!.tasks.filter((t) => t.kind !== "speaking");
  input.lessons[0] = broken;
  const issues = validate({ ...input, audioReady: () => false });
  for (const code of [
    "OBJECTIVES_REQUIRED",
    "TRANSLATIONS_REQUIRED",
    "PRODUCTIVE_MODALITIES_REQUIRED",
    "AUDIO_NOT_READY",
  ])
    assert.ok(
      issues.some((e) => e.code === code),
      code,
    );
});
test("release coverage: foreign lesson IDs, ambiguous answer keys, invalid phonetics and missing provenance prevent publication", () => {
  const input = fixture();
  const first = input.lessons[0]!;
  first.courseId = "other-course";
  first.questions[0]!.answer = "not an option";
  first.unit!.pronunciation[0]!.annotations = [];
  delete (first as any).provenance;
  const issues = validate({
    ...input,
    requiredLessonIds: [...input.requiredLessonIds, "missing-lesson"],
  });
  for (const code of [
    "LESSON_COURSE_MISMATCH",
    "LESSON_NOT_FOUND",
    "INVALID_ANSWER_KEY",
    "INVALID_PHONETIC_ANNOTATION",
    "PROVENANCE_REQUIRED",
  ])
    assert.ok(
      issues.some((e) => e.code === code),
      code,
    );
});

test("new curriculum releases require explicit phonetic annotations even though older lesson shapes allow them to be absent", () => {
  const input = fixture();
  delete input.lessons[0]!.unit!.pronunciation[0]!.annotations;
  assert.ok(
    validate(input).some(
      (issue) =>
        issue.code === "INVALID_PHONETIC_ANNOTATION" &&
        issue.lessonId === input.lessons[0]!.id,
    ),
  );
});
