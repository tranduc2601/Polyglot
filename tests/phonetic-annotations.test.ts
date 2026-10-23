import { seedLegacyLearning } from "./fixtures/legacy-learning.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { lessons, preEditorialLessons } from "../apps/learning/content.js";
import { withEditorialClarification } from "../apps/learning/curriculum/editorial-clarifications.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { signAssertion } from "../packages/runtime/security.js";
import {
  validPhoneticAnnotations,
  phoneticSourceRevision,
} from "../apps/learning/phonetics.js";
import { writingLessons } from "../apps/learning/content.js";
import { curriculumExpansionLessons } from "../apps/learning/curriculum/expansion/index.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
import { createCommunityApp } from "../apps/community/app.js";

test("every published pronunciation item has complete, source-bound word annotations without changing audio text", () => {
  for (const lesson of lessons) {
    assert.ok(
      validPhoneticAnnotations(lesson.unit!, lesson.audioLocale),
      lesson.id,
    );
    const original = writingLessons.find((l) => l.id === lesson.id);
    const before =
      original ?? curriculumExpansionLessons.find((l) => l.id === lesson.id)!;
    const annotated = preEditorialLessons.find(
      (item) => item.id === lesson.id,
    )!;
    assert.equal(annotated.version, before.version + (original ? 2 : 0));
    assert.equal(annotated.text, before.text);
    assert.deepEqual(lesson, withEditorialClarification(annotated));
    assert.deepEqual(lesson.questions, before.questions);
    assert.deepEqual(lesson.unit!.tasks, before.unit!.tasks);
    assert.deepEqual(
      lesson.unit!.pronunciation.map((p) => p.text),
      before.unit!.pronunciation.map((p) => p.text),
    );
    for (const item of lesson.unit!.pronunciation) {
      const annotations = item.annotations;
      assert.ok(annotations?.length, `${lesson.id}: ${item.text}`);
      const expected = `sha256:${createHash("sha256").update(item.text.normalize("NFC")).digest("hex")}`;
      let last = 0;
      let covered = "";
      for (const annotation of annotations) {
        assert.ok(annotation.startOffset >= last);
        assert.ok(annotation.endOffset > annotation.startOffset);
        assert.equal(annotation.sourceRevision, expected);
        assert.equal(
          annotation.notation,
          lesson.audioLocale.startsWith("zh") ? "pinyin" : "ipa",
        );
        assert.ok(annotation.value.trim());
        covered += item.text.slice(
          annotation.startOffset,
          annotation.endOffset,
        );
        last = annotation.endOffset;
      }
      assert.equal(
        covered.replace(/[^\p{L}\p{N}]/gu, ""),
        item.text.replace(/[^\p{L}\p{N}]/gu, ""),
        `${lesson.id}: cover every word`,
      );
    }
  }
  const find = (text: string) =>
    lessons.flatMap((l) => l.unit!.pronunciation).find((p) => p.text === text)!;
  assert.equal(find("student").annotations![0]!.value, "ˈstuːdənt");
  assert.deepEqual(
    find("校对")
      .annotations!.map((a) => a.value)
      .join(" "),
    "jiào duì",
  );
  assert.equal(find("音乐；讨论").annotations![1]!.value, "yuè");
  assert.equal(find("记载；载体").annotations![1]!.value, "zǎi");
  assert.equal(find("记载；载体").annotations![2]!.value, "zài");
});

test("ranked API projects safe question fields even when an old snapshot carries pronunciation hints", async () => {
  const db = await openDatabase({ name: "ranked-phonetic-projection" });
  const secret = "ranked-phonetics-secret";
  const headers = [1, 2].map(() => ({
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  }));
  const app = await createCommunityApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  try {
    for (const h of headers)
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/matchmaking",
            headers: h,
            payload: { mode: "ranked", language: "zh" },
          })
        ).statusCode,
        200,
      );
    const match = (
      await app.inject({ url: "/v1/matchmaking", headers: headers[0] })
    ).json().data.match;
    const row = (
      await db.query<{ questions: Record<string, unknown>[] }>(
        "SELECT questions FROM matches WHERE id=$1",
        [match.id],
      )
    ).rows[0]!;
    Object.assign(row.questions[0]!, {
      pinyin: "private-hint",
      annotations: [{ value: "private-hint" }],
      guide: "private-hint",
    });
    await db.query("UPDATE matches SET questions=$2 WHERE id=$1", [
      match.id,
      JSON.stringify(row.questions),
    ]);
    for (const h of headers) {
      const response = await app.inject({ url: "/v1/matchmaking", headers: h });
      assert.equal(response.statusCode, 200);
      assert.doesNotMatch(
        response.body,
        /private-hint|annotations|pinyin|guide/,
      );
    }
  } finally {
    await app.close();
    await db.close();
  }
});

test("an existing writing release receives annotations once while its exact history remains readable", async () => {
  const db = await openDatabase({ name: "phonetic-existing-release" });
  try {
    await seedLegacyLearning(db, writingLessons);
    await createLearningRepository(db);
    for (const lesson of writingLessons) {
      await db.query(
        "DELETE FROM lesson_revisions WHERE lesson_id=$1 AND version>$2",
        [lesson.id, lesson.version],
      );
      await db.query("UPDATE lessons SET version=$2,content=$3 WHERE id=$1", [
        lesson.id,
        lesson.version,
        JSON.stringify(lesson),
      ]);
    }
    await createLearningRepository(db);
    await createLearningRepository(db);
    const current = (
      await db.query<{ content: (typeof lessons)[number] }>(
        "SELECT content FROM lessons ORDER BY id",
      )
    ).rows;
    for (const lesson of lessons)
      assert.deepEqual(
        current.find((row) => row.content.id === lesson.id)!.content,
        lesson,
      );
    for (const before of writingLessons) {
      const archived = (
        await db.query<{ content: typeof before }>(
          "SELECT content FROM lesson_revisions WHERE lesson_id=$1 AND version=$2",
          [before.id, before.version],
        )
      ).rows[0]!.content;
      assert.deepEqual(archived, before);
    }
  } finally {
    await db.close();
  }
});

test("phonetic preference migrates an old disabled pinyin choice, remains owned, and never enters exam DTO", async () => {
  const db = await openDatabase({ name: "phonetic-preference" });
  const secret = "phonetic-preference-secret";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  try {
    const enrollment = (
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId: "zh-foundations", goals: [] },
      })
    ).json().data;
    await app.inject({
      method: "PATCH",
      url: `/v1/enrollments/${enrollment.id}/preferences`,
      headers,
      payload: { showPinyin: false },
    });
    await db.query("UPDATE enrollments SET show_phonetics=NULL WHERE id=$1", [
      enrollment.id,
    ]);
    await createLearningRepository(db);
    const old = (await app.inject({ url: "/v1/enrollments", headers })).json()
      .data[0];
    assert.equal(old.showPhonetics, false);
    const updated = await app.inject({
      method: "PATCH",
      url: `/v1/enrollments/${enrollment.id}/preferences`,
      headers,
      payload: { showPhonetics: true },
    });
    assert.equal(updated.statusCode, 200, updated.body);
    assert.equal(updated.json().data.showPhonetics, true);
    assert.equal(updated.json().data.showPinyin, true);
    const stranger = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
    };
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/v1/enrollments/${enrollment.id}/preferences`,
          headers: stranger,
          payload: { showPhonetics: false },
        })
      ).statusCode,
      404,
    );
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [userId],
    );
    const exam = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "zh-greetings", mode: "exam" },
    });
    assert.equal(exam.statusCode, 201, exam.body);
    assert.doesNotMatch(
      exam.body,
      /annotations|pinyin|guide|phonetic|explanation|rubric/i,
    );
    const snapshot = structuredClone(
      lessons.find((l) => l.id === "zh-greetings")!,
    );
    Object.assign(snapshot.questions[0]!, {
      annotations: [{ value: "leaked-reading" }],
      pinyin: "leaked-reading",
      guide: "hidden-hint",
    });
    await db.query("UPDATE learning_attempts SET content=$2 WHERE id=$1", [
      exam.json().data.id,
      JSON.stringify(snapshot),
    ]);
    const resumed = await app.inject({
      url: "/v1/attempts/active?lessonId=zh-greetings",
      headers,
    });
    assert.equal(resumed.statusCode, 200);
    assert.doesNotMatch(
      resumed.body,
      /leaked-reading|hidden-hint|annotations|pinyin/,
    );
    assert.equal(
      (await app.inject({ url: "/v1/enrollments", headers })).json().data[0]
        .showPhonetics,
      true,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("publication validates complete UTF16 word spans, NFC, source changes, notation and bounded values", () => {
  const source = structuredClone(
    lessons.find((l) => l.id === "en-a1-01")!.unit!,
  );
  assert.ok(validPhoneticAnnotations(source, "en-US"));
  for (const mutate of [
    (u: typeof source) => {
      u.pronunciation[0]!.annotations![0]!.endOffset--;
    },
    (u: typeof source) => {
      u.pronunciation[0]!.annotations![1]!.startOffset = 0;
    },
    (u: typeof source) => {
      u.pronunciation[0]!.annotations!.pop();
    },
    (u: typeof source) => {
      u.pronunciation[0]!.text = "I am a teacher.";
    },
    (u: typeof source) => {
      u.pronunciation[0]!.annotations![0]!.notation = "pinyin";
    },
    (u: typeof source) => {
      u.pronunciation[0]!.annotations![0]!.value = "x".repeat(161);
    },
    (u: typeof source) => {
      u.pronunciation[0]!.annotations![0]!.value = "\u202Ebad";
    },
  ]) {
    const unit = structuredClone(source);
    mutate(unit);
    assert.equal(validPhoneticAnnotations(unit, "en-US"), false);
  }
  const legacy = structuredClone(source);
  for (const p of legacy.pronunciation) delete p.annotations;
  assert.ok(validPhoneticAnnotations(legacy, "en-US"));
  const supplementary = structuredClone(source);
  supplementary.pronunciation = [
    {
      text: "𠮷好",
      guide: { vi: "", en: "", zh: "" },
      annotations: [
        {
          startOffset: 0,
          endOffset: 2,
          notation: "pinyin",
          value: "jí",
          sourceRevision: phoneticSourceRevision("𠮷好"),
        },
        {
          startOffset: 2,
          endOffset: 3,
          notation: "pinyin",
          value: "hǎo",
          sourceRevision: phoneticSourceRevision("𠮷好"),
        },
      ],
    },
  ];
  assert.ok(validPhoneticAnnotations(supplementary, "zh-CN"));
  supplementary.pronunciation[0]!.annotations![0]!.endOffset = 1;
  assert.equal(validPhoneticAnnotations(supplementary, "zh-CN"), false);
});

test("publishing rejects stale source hashes before creating a revision", async () => {
  const db = await openDatabase({ name: "phonetic-publish" });
  const secret = "phonetic-publish-secret";
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "editor" }, secret)}`,
  };
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  try {
    const lesson = structuredClone(lessons[0]!);
    const item = lesson.unit!.pronunciation[0]!;
    item.annotations = [
      {
        startOffset: 0,
        endOffset: item.text.length,
        notation: "ipa",
        value: "ˈstuːdənt",
        sourceRevision: `sha256:${"0".repeat(64)}`,
      },
    ];
    const response = await app.inject({
      method: "PUT",
      url: `/v1/admin/lessons/${lesson.id}`,
      headers,
      payload: { expectedVersion: lesson.version, lesson },
    });
    assert.equal(response.statusCode, 400, response.body);
    assert.equal(response.json().error.code, "INVALID_PHONETIC_ANNOTATION");
  } finally {
    await app.close();
    await db.close();
  }
});
