import test from "node:test";
import assert from "node:assert/strict";
import { lessons, annotatedLessons } from "../apps/learning/content.js";
import { curriculumExpansionLessons } from "../apps/learning/curriculum/expansion/index.js";
import { withCurriculumProvenance } from "../apps/learning/curriculum/provenance.js";
import { seededLessonRevisions } from "../apps/learning/curriculum/seed-revisions.js";
import { checkpointSourceSha256 } from "../apps/learning/checkpoint-bank.js";

const cases = [
  {
    id: "en-c1-05",
    locale: "en" as const,
    beforeVersion: 4,
    sourceSha256:
      "9a35f85dcac582b46f2570d895aa98eee51d8f5d212eb46f36e284b6e176bdc1",
    substitutions: [["an available option", "a possible alternative"]],
  },
  {
    id: "zh-8-20",
    locale: "zh" as const,
    beforeVersion: 1,
    sourceSha256:
      "2109285df4b1bbc46fe7214eb8d93c2ac83da6a7d5c6164fb8864fa5fe5cabb3",
    substitutions: [
      ["每周三晚", "每周三个晚上"],
      ["每周一晚", "每周一个晚上"],
    ],
  },
];

for (const item of cases) {
  test(`editorial clarification: ${item.id} has an immutable successor retaining all unrelated learning content`, () => {
    const annotated = annotatedLessons.find((l) => l.id === item.id);
    const before = annotated
      ? withCurriculumProvenance(annotated)
      : curriculumExpansionLessons.find((l) => l.id === item.id)!;
    assert.equal(before.version, item.beforeVersion);
    assert.equal(before.unit!.readingTranslation[item.locale], before.text);
    assert.equal(checkpointSourceSha256(before), item.sourceSha256);
    const after = lessons.find((l) => l.id === item.id)!;
    let expected = before.text;
    for (const [from, to] of item.substitutions) {
      assert.equal(expected.split(from!).length, 2);
      expected = expected.replace(from!, to!);
    }
    assert.equal(after.text, expected);
    assert.equal(after.version, before.version + 1);
    assert.equal(after.unit!.readingTranslation[item.locale], expected);
    const reverted = structuredClone(after);
    reverted.version = before.version;
    reverted.text = before.text;
    reverted.provenance = before.provenance;
    reverted.unit!.readingTranslation[item.locale] = before.text;
    assert.deepEqual(
      reverted,
      before,
      "No task/model/answer/objective or other rendition may silently change",
    );
    assert.ok(
      seededLessonRevisions.some(
        (pair) =>
          JSON.stringify(pair.before) === JSON.stringify(before) &&
          JSON.stringify(pair.after) === JSON.stringify(after),
      ),
      "The old exact source remains available to CAS seeding and pinned history",
    );
  });
}

test("editorial clarification: malformed authoring source is refused while unrelated and already revised lessons are unchanged", async () => {
  const { withEditorialClarification } =
    await import("../apps/learning/curriculum/editorial-clarifications.js");
  const original = seededLessonRevisions.find(
    (pair) => pair.before.id === "en-c1-05" && pair.before.version === 4,
  )!.before;
  const missing = structuredClone(original);
  delete missing.provenance;
  assert.throws(() => withEditorialClarification(missing));
  const altered = structuredClone(original);
  altered.unit!.readingTranslation.en = "A different source rendition";
  assert.throws(() => withEditorialClarification(altered));
  const revised = lessons.find((lesson) => lesson.id === "en-c1-05")!;
  assert.equal(withEditorialClarification(revised), revised);
  const other = lessons.find((lesson) => lesson.id === "en-c1-06")!;
  assert.equal(withEditorialClarification(other), other);
});
