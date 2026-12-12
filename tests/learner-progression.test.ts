import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMiniQuizForLessons,
  computeLearnerProgression,
} from "../packages/contracts/learner-progression.js";
import type { LessonSummary } from "../packages/contracts/index.js";

test("computeLearnerProgression derives accurate deterministic level, XP, and non-certified flag", () => {
  const starter = computeLearnerProgression(
    { completedLessons: 0, studySessions: 0, streak: 0, miniQuizPasses: 0 },
    "en",
  );
  assert.equal(starter.level, 1);
  assert.equal(starter.xp, 0);
  assert.equal(starter.progressPercent, 0);
  assert.equal(starter.certifiedProficiency, false);

  const mid = computeLearnerProgression(
    { completedLessons: 4, studySessions: 5, streak: 4, miniQuizPasses: 2 },
    "vi",
  );
  // 4*50 + 5*20 + 4*15 + 2*30 = 200 + 100 + 60 + 60 = 420 -> level 3 (300..449), into=120/150
  assert.equal(mid.xp, 420);
  assert.equal(mid.level, 3);
  assert.equal(mid.xpIntoLevel, 120);
  assert.equal(mid.progressPercent, 80);
  assert.equal(mid.certifiedProficiency, false);
});

test("buildMiniQuizForLessons generates valid non-empty checkpoints between every pair of lessons", () => {
  const samplePair: LessonSummary[] = [
    {
      id: "en-a0-01",
      courseId: "en-a0-survival",
      title: { vi: "Bảng chữ cái", en: "Alphabet", zh: "字母" },
      skill: "listening",
      level: 1,
      minutes: 5,
      position: 1,
    },
    {
      id: "en-a0-02",
      courseId: "en-a0-survival",
      title: { vi: "Đại từ", en: "Pronouns", zh: "代词" },
      skill: "reading",
      level: 1,
      minutes: 6,
      position: 2,
    },
  ];
  const quiz = buildMiniQuizForLessons(samplePair, "en", 1);
  assert.ok(quiz.length >= 3 && quiz.length <= 4);
  for (const q of quiz) {
    assert.ok(q.prompt.length > 5);
    assert.ok(q.options.length >= 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  }
});
