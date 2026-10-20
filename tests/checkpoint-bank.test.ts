import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { lessons } from "../apps/learning/content.js";

const path = "apps/learning/checkpoint-banks/en-everyday.json";
const units = lessons.filter((lesson) => lesson.courseId === "en-everyday");
function authored() {
  assert.ok(
    existsSync(path),
    "The complete English foundation checkpoint bank must be authored",
  );
  return JSON.parse(readFileSync(path, "utf8"));
}

for (const courseId of [
  "en-a1",
  "en-a2",
  "en-b1",
  "en-b2",
  "en-c1",
  "en-c2",
  "zh-1",
  "zh-2",
  "zh-3",
  "zh-4",
  "zh-5",
  "zh-6",
  "zh-7",
  "zh-8",
  "zh-9",
]) {
  test(`checkpoint bank: ${courseId} has twenty source-bound pairs covering real course units`, async () => {
    const path = `apps/learning/checkpoint-banks/${courseId}.json`;
    assert.ok(
      existsSync(path),
      `${courseId} checkpoint items must be authored`,
    );
    const bank = JSON.parse(readFileSync(path, "utf8"));
    const { validateCheckpointBank } =
      await import("../apps/learning/checkpoint-bank.js");
    const source = lessons.filter((lesson) => lesson.courseId === courseId);
    assert.equal(bank.courseId, courseId);
    assert.equal(bank.entries.length, 20);
    assert.deepEqual(validateCheckpointBank(bank, source), []);
    assert.equal(
      new Set(bank.entries.map((entry: { lessonId: string }) => entry.lessonId))
        .size,
      20,
    );
  });
}

test("checkpoint bank: twenty real foundation units have distinct source-bound reading/listening items", async () => {
  const bank = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  assert.equal(bank.entries.length, 20);
  assert.equal(bank.provenance, "AI-SYNTHESIZED");
  assert.equal(bank.reviewStatus, "author-checked");
  assert.deepEqual(validateCheckpointBank(bank, units), []);
});

test("checkpoint bank: Chinese foundations have complete original items in the course language without pinyin hints", async () => {
  const path = "apps/learning/checkpoint-banks/zh-foundations.json";
  assert.ok(
    existsSync(path),
    "The Chinese foundation checkpoint bank must be authored",
  );
  const bank = JSON.parse(readFileSync(path, "utf8"));
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  assert.equal(bank.entries.length, 20);
  assert.deepEqual(
    validateCheckpointBank(
      bank,
      lessons.filter((l) => l.courseId === "zh-foundations"),
    ),
    [],
  );
  for (const entry of bank.entries)
    for (const item of [entry.reading, entry.listening]) {
      assert.match(item.prompt, /\p{Script=Han}/u);
      assert.ok(!/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/iu.test(item.prompt));
      assert.ok(
        item.options.every((option: string) => /\p{Script=Han}/u.test(option)),
      );
    }
});

test("checkpoint bank: changing the passage or its declared objectives invalidates its bound assessment items", async () => {
  const bank = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  for (const change of ["passage", "objective"] as const) {
    const changed = structuredClone(units);
    if (change === "passage") changed[0]!.text += " A different lesson.";
    else changed[0]!.unit!.objectives[0]!.en = "A different objective";
    assert.ok(
      validateCheckpointBank(bank, changed).some(
        (issue) => issue.code === "STALE_SOURCE",
      ),
    );
  }
});

test("checkpoint bank: missing, duplicate and foreign units cannot impersonate complete course coverage", async () => {
  const source = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  const missing = structuredClone(source);
  missing.entries.pop();
  assert.ok(
    validateCheckpointBank(missing, units).some(
      (i) => i.code === "INCOMPLETE_COVERAGE",
    ),
  );
  const duplicate = structuredClone(source);
  duplicate.entries[19] = structuredClone(duplicate.entries[0]);
  assert.ok(
    validateCheckpointBank(duplicate, units).some(
      (i) => i.code === "DUPLICATE_LESSON",
    ),
  );
  const foreign = structuredClone(source);
  foreign.entries[0].lessonId = "another-course-unit";
  assert.ok(
    validateCheckpointBank(foreign, units).some(
      (i) => i.code === "UNKNOWN_LESSON",
    ),
  );
});

test("checkpoint bank: four distinct choices, one exact key and an actual source objective are required", async () => {
  const source = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  for (const change of [
    "key",
    "choices",
    "duplicate",
    "objective",
    "feedback",
  ] as const) {
    const bank = structuredClone(source);
    const item = bank.entries[0].reading;
    if (change === "key") item.answer = "not an offered choice";
    if (change === "choices") item.options.pop();
    if (change === "duplicate") item.options[1] = item.options[0].toUpperCase();
    if (change === "objective") item.objectiveIndex = 999;
    if (change === "feedback") item.feedback = " ";
    assert.ok(
      validateCheckpointBank(bank, units).some(
        (i) => i.code === "INVALID_ITEM",
      ),
      change,
    );
  }
});

test("checkpoint bank: a copied practice prompt or the same item in both modalities is refused", async () => {
  const source = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  const copied = structuredClone(source);
  copied.entries[0].reading.prompt = units[0]!.questions[0]!.prompt;
  assert.ok(
    validateCheckpointBank(copied, units).some(
      (i) => i.code === "PRACTICE_QUESTION_REUSED",
    ),
  );
  const repeated = structuredClone(source);
  repeated.entries[0].listening.prompt = repeated.entries[0].reading.prompt;
  assert.ok(
    validateCheckpointBank(repeated, units).some(
      (i) => i.code === "REPEATED_ITEM",
    ),
  );
});

test("checkpoint bank: wrong course, missing revision and empty source cannot be considered reviewed coverage", async () => {
  const bank = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  const foreign = structuredClone(bank);
  foreign.courseId = "another-course";
  assert.ok(
    validateCheckpointBank(foreign, units).some(
      (i) => i.code === "COURSE_MISMATCH",
    ),
  );
  const unversioned = structuredClone(bank);
  unversioned.revision = " ";
  assert.ok(
    validateCheckpointBank(unversioned, units).some(
      (i) => i.code === "BANK_METADATA_REQUIRED",
    ),
  );
  assert.ok(
    validateCheckpointBank(bank, []).some(
      (i) => i.code === "INCOMPLETE_COVERAGE",
    ),
  );
});

test("checkpoint bank: licensed material needs attribution and license terms", async () => {
  const bank = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  bank.provenance = "licensed";
  assert.ok(
    validateCheckpointBank(bank, units).some(
      (i) => i.code === "BANK_METADATA_REQUIRED",
    ),
  );
  bank.license = "CC BY 4.0";
  assert.ok(
    validateCheckpointBank(bank, units).some(
      (i) => i.code === "BANK_METADATA_REQUIRED",
    ),
  );
  bank.attribution =
    "Synthetic test attribution; no external material used in this fixture";
  assert.deepEqual(validateCheckpointBank(bank, units), []);
});

test("checkpoint bank: distinct punctuation choices retain their meaning", async () => {
  const bank = authored();
  const { validateCheckpointBank } =
    await import("../apps/learning/checkpoint-bank.js");
  const item = bank.entries[1].reading;
  item.prompt = "Which mark ends the question in the text?";
  item.options = [".", "?", "!", ","];
  item.answer = "?";
  item.feedback = "What is your name ends with a question mark.";
  assert.deepEqual(validateCheckpointBank(bank, units), []);
});
