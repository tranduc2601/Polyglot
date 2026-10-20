import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { courses, lessons } from "../apps/learning/content.js";
import type { CurriculumRelease } from "../packages/contracts/curriculum-release.js";
import type { CheckpointBank } from "../apps/learning/checkpoint-bank.js";
import { createHash } from "node:crypto";

const bank: CheckpointBank = JSON.parse(
  readFileSync("apps/learning/checkpoint-banks/en-everyday.json", "utf8"),
);
const units = lessons.filter((lesson) => lesson.courseId === bank.courseId);
const release: CurriculumRelease = {
  id: "11111111-1111-4111-8111-111111111111",
  courseId: bank.courseId,
  revision: 2,
  requiredLessonIds: units.map((lesson) => lesson.id),
  optionalLessonIds: [],
  frameworkRef: {
    examFamily: "custom",
    version: "fixture-v1",
    sourceUrl: "https://example.invalid/fixture",
    targetBand: "Internal practice",
  },
  blueprintRef: "fixture-v1",
  status: "published",
  validationPolicy: "curriculum-v1",
};

test("checkpoint forms: all seventeen authored courses produce complementary source-bound forms, including advanced multilingual objectives", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  assert.equal(courses.length, 17);
  const allQuestionIds = new Set<string>();
  for (const course of courses) {
    const authored: CheckpointBank = JSON.parse(
      readFileSync(`apps/learning/checkpoint-banks/${course.id}.json`, "utf8"),
    );
    const source = lessons.filter((lesson) => lesson.courseId === course.id);
    const pinned: CurriculumRelease = {
      ...release,
      courseId: course.id,
      requiredLessonIds: source.map((lesson) => lesson.id),
    };
    const forms = [0, 1].map((index) =>
      buildCheckpointForm(authored, pinned, source, index, "one-issued-pair"),
    );
    for (const form of forms) {
      assert.equal(form.questions.length, 20, course.id);
      assert.equal(form.sources.length, 20, course.id);
      for (const skill of ["reading", "listening"])
        assert.equal(
          form.questions.filter((q) => q.skill === skill).length,
          10,
        );
      for (const bound of form.sources) {
        const lesson = source.find((l) => l.id === bound.lessonId)!;
        const question = form.questions.find((q) => q.id === bound.questionId)!;
        const item = authored.entries.find((e) => e.lessonId === lesson.id)![
          bound.kind
        ];
        assert.equal(bound.lessonVersion, lesson.version);
        assert.equal(bound.text, lesson.text);
        assert.equal(bound.audioLocale, lesson.audioLocale);
        assert.equal(question.prompt, item.prompt);
        assert.equal(question.answer, item.answer);
        assert.ok(question.options!.includes(question.answer));
        assert.ok(!allQuestionIds.has(question.id));
        allQuestionIds.add(question.id);
      }
    }
    for (const lesson of source) {
      const kinds = forms.flatMap((form) =>
        form.sources.filter((s) => s.lessonId === lesson.id).map((s) => s.kind),
      );
      assert.deepEqual(kinds.sort(), ["listening", "reading"], lesson.id);
    }
  }
  assert.equal(allQuestionIds.size, 680);
});

test("checkpoint forms: two real item forms cover every required unit with ten reading and ten listening questions each", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const first = buildCheckpointForm(
    bank,
    release,
    units,
    0,
    "same-issued-seed",
  );
  const second = buildCheckpointForm(
    bank,
    release,
    units,
    1,
    "same-issued-seed",
  );
  for (const form of [first, second]) {
    assert.equal(form.releaseId, release.id);
    assert.equal(form.courseId, release.courseId);
    assert.equal(form.bankRevision, bank.revision);
    assert.equal(form.blueprintRevision, bank.blueprintRevision);
    assert.equal(form.questions.length, 20);
    assert.equal(
      form.questions.filter((q) => q.skill === "reading").length,
      10,
    );
    assert.equal(
      form.questions.filter((q) => q.skill === "listening").length,
      10,
    );
    assert.deepEqual(
      form.sources.map((s) => s.lessonId).sort(),
      [...release.requiredLessonIds].sort(),
    );
    for (const source of form.sources) {
      const lesson = units.find((l) => l.id === source.lessonId)!;
      assert.equal(source.lessonVersion, lesson.version);
      assert.equal(source.text, lesson.text);
      assert.ok(form.questions.some((q) => q.id === source.questionId));
    }
  }
  assert.ok(
    first.questions.every(
      (q) =>
        !second.questions.some(
          (other) => other.id === q.id || other.prompt === q.prompt,
        ),
    ),
    "The alternate form must use different authored items, not merely reorder choices",
  );
});

test("checkpoint forms: replay is deterministic, changing form or release is explicit, source data is never mutated", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const before = structuredClone({ bank, release, units });
  const first = buildCheckpointForm(
    bank,
    release,
    units,
    0,
    "issued-receipt-seed",
  );
  assert.deepEqual(
    buildCheckpointForm(bank, release, units, 0, "issued-receipt-seed"),
    first,
  );
  const anotherRelease = {
    ...release,
    id: "22222222-2222-4222-8222-222222222222",
  };
  const next = buildCheckpointForm(
    bank,
    anotherRelease,
    units,
    0,
    "issued-receipt-seed",
  );
  assert.equal(next.releaseId, anotherRelease.id);
  assert.ok(
    next.questions.every(
      (q) => !first.questions.some((old) => old.id === q.id),
    ),
  );
  first.questions[0]!.options![0] = "Edited by the caller";
  assert.deepEqual({ bank, release, units }, before);
});

test("checkpoint forms: optional units never enter the form and pinned legacy twelve-unit releases keep their sources", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const legacy: CurriculumRelease = {
    ...release,
    requiredLessonIds: units.slice(0, 12).map((l) => l.id),
    optionalLessonIds: units.slice(12).map((l) => l.id),
    validationPolicy: "legacy-preserved",
  };
  const form = buildCheckpointForm(
    bank,
    legacy,
    units.slice(0, 12),
    0,
    "legacy-receipt",
  );
  assert.equal(form.questions.length, 12);
  assert.equal(form.questions.filter((q) => q.skill === "reading").length, 6);
  assert.equal(form.questions.filter((q) => q.skill === "listening").length, 6);
  assert.ok(
    form.sources.every((s) => !legacy.optionalLessonIds.includes(s.lessonId)),
  );
});

test("checkpoint forms: another course, duplicate membership or a missing pinned source fails closed", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  assert.throws(() =>
    buildCheckpointForm(
      bank,
      { ...release, courseId: "foreign-course" },
      units,
      0,
      "seed",
    ),
  );
  assert.throws(() =>
    buildCheckpointForm(
      bank,
      {
        ...release,
        requiredLessonIds: [...release.requiredLessonIds, units[0]!.id],
      },
      units,
      0,
      "seed",
    ),
  );
  assert.throws(() =>
    buildCheckpointForm(
      bank,
      { ...release, optionalLessonIds: [units[0]!.id] },
      units,
      0,
      "seed",
    ),
  );
  assert.throws(() =>
    buildCheckpointForm(bank, release, units.slice(1), 0, "seed"),
  );
  assert.throws(() =>
    buildCheckpointForm(bank, release, [...units, units[0]!], 0, "seed"),
  );
});

test("checkpoint forms: altered pinned content, invalid authored key and unsupported form/seed are refused", async () => {
  const { buildCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const changed = structuredClone(units);
  changed[0]!.text += " Changed after the bank was checked.";
  assert.throws(() => buildCheckpointForm(bank, release, changed, 0, "seed"));
  const invalid = structuredClone(bank);
  invalid.entries[0]!.reading.answer = "Not an option";
  assert.throws(() => buildCheckpointForm(invalid, release, units, 0, "seed"));
  assert.throws(() => buildCheckpointForm(bank, release, units, 2, "seed"));
  assert.throws(() => buildCheckpointForm(bank, release, units, 0, " "));
  assert.throws(() =>
    buildCheckpointForm(bank, release, units, 0, "x".repeat(129)),
  );
});

function manifestFixture() {
  return {
    schemaVersion: 1,
    assets: units.map((lesson) => {
      const hash = createHash("sha256").update(lesson.text).digest("hex");
      return {
        id: lesson.id,
        language: "en",
        text: lesson.text,
        src: `/audio/en/${hash}.wav`,
        contentHash: hash,
        sha256: "a".repeat(64),
        durationSeconds: 10,
        sampleRate: 22050,
        channels: 1,
        source: "local-tts",
        voice: "fixture",
        synthetic: true,
        reviewStatus: "pending",
      };
    }),
  };
}

test("checkpoint projection: choice keys, feedback, model text and listening transcript fields stay server-only", async () => {
  const { buildCheckpointForm, publicCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const form = buildCheckpointForm(
    bank,
    release,
    units,
    0,
    "public-projection",
  );
  const view = publicCheckpointForm(form, manifestFixture());
  assert.deepEqual(Object.keys(view).sort(), [
    "passPolicy",
    "passages",
    "questions",
  ]);
  assert.deepEqual(view.passPolicy, {
    version: "course-readiness-v1",
    minimumScore: 70,
    weighting: "equal-question",
  });
  for (const question of view.questions) {
    assert.deepEqual(Object.keys(question).sort(), [
      "id",
      "options",
      "passageId",
      "prompt",
      "skill",
      "type",
    ]);
    const passage = view.passages.find((p) => p.id === question.passageId)!;
    if (question.skill === "reading") {
      assert.equal(passage.kind, "reading");
      assert.ok("text" in passage && passage.text);
    } else {
      assert.deepEqual(Object.keys(passage).sort(), [
        "audio",
        "audioLocale",
        "id",
        "kind",
      ]);
      assert.ok("audio" in passage && passage.audio.sha256 === "a".repeat(64));
      assert.ok(!("text" in passage));
      assert.ok(!("alignmentSrc" in passage));
    }
  }
  assert.ok(!("sources" in view));
  view.questions[0]!.options![0] = "Local display edit";
  assert.ok(form.questions[0]!.options![0] !== "Local display edit");
});

test("checkpoint projection: absent, changed or foreign-language listening media prevents issuing a partial form", async () => {
  const { buildCheckpointForm, publicCheckpointForm } =
    await import("../apps/learning/checkpoint-form.js");
  const form = buildCheckpointForm(bank, release, units, 0, "missing-media");
  const selected = form.sources.find((source) => source.kind === "listening")!;
  for (const change of ["missing", "text", "language", "escape"] as const) {
    const manifest = manifestFixture();
    const asset = manifest.assets.find((a) => a.id === selected.lessonId)!;
    if (change === "missing")
      manifest.assets = manifest.assets.filter((a) => a !== asset);
    if (change === "text") asset.text += " changed";
    if (change === "language") asset.language = "zh";
    if (change === "escape")
      asset.src = "https://example.invalid/transcript.wav";
    assert.throws(
      () => publicCheckpointForm(form, manifest),
      /Checkpoint listening audio unavailable/,
      change,
    );
  }
});
