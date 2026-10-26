import test from "node:test";
import assert from "node:assert/strict";
import {
  lessons,
  publicLesson,
  type ContentLesson,
} from "../apps/learning/content.js";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";

test("every canonical lesson exposes word/character drills separately from productive paragraph tasks", () => {
  for (const source of lessons) {
    const before = JSON.stringify(source);
    const lesson = publicLesson(source);
    assert.ok(Array.isArray(lesson.targetCharacters), source.id);
    assert.ok(Array.isArray(lesson.keyWordsForWriting), source.id);
    assert.ok(lesson.keyWordsForWriting!.length, source.id);
    assert.deepEqual(
      lesson.unit?.tasks,
      source.unit?.tasks,
      "projection must not rewrite productive tasks",
    );
    assert.equal(
      JSON.stringify(source),
      before,
      "historical/seed source data stays immutable",
    );
    if (source.audioLocale.startsWith("zh")) {
      assert.ok(lesson.targetCharacters!.length, source.id);
      for (const target of lesson.targetCharacters!) {
        assert.equal([...target.character].length, 1);
        assert.match(target.character, /^\p{Script=Han}$/u);
        assert.ok(
          source.vocabulary.some((word) =>
            word.term.includes(target.character),
          ),
        );
        assert.ok(target.pinyin, `${source.id}:${target.character}: pinyin`);
        assert.ok(
          target.meaning.en,
          `${source.id}:${target.character}: character gloss`,
        );
        assert.ok(
          target.strokeCount !== null && target.strokeCount > 0,
          `${source.id}:${target.character}: strokes`,
        );
      }
    } else assert.deepEqual(lesson.targetCharacters, []);
  }
});

test("unspaced authored Pinyin resolves a polyphonic character even for a word absent from the generated lesson vocabulary", () => {
  const source: ContentLesson = {
    ...structuredClone(
      lessons.find((lesson) => lesson.audioLocale.startsWith("zh"))!,
    ),
    vocabulary: [
      {
        term: "重庆市",
        pinyin: "chóngqìngshì",
        meaning: { en: "Chongqing municipality" },
      },
    ],
  };
  const target = publicLesson(source).targetCharacters!.find(
    (item) => item.character === "重",
  )!;
  assert.equal(target.pinyin, "chóng");
});

test("Latin technical words in a Chinese lesson stay word targets without inherited object keys becoming dictionary entries", () => {
  const source: ContentLesson = {
    ...structuredClone(
      lessons.find((lesson) => lesson.audioLocale.startsWith("zh"))!,
    ),
    vocabulary: [
      { term: "constructor", meaning: { en: "object constructor" } },
      { term: "__proto__", meaning: { en: "legacy prototype accessor" } },
    ],
  };
  const result = publicLesson(source);
  assert.deepEqual(result.targetCharacters, []);
  assert.deepEqual(
    result.keyWordsForWriting!.map((word) => word.term),
    ["constructor", "__proto__"],
  );
});

test("normal and owned historical lesson APIs expose drills without rewriting stored lesson revisions or leaking drills into an assessment", async () => {
  const db = await openDatabase({ name: `writing-drill-http-${randomUUID()}` });
  const secret = "writing-drill-fixture";
  const app = await createLegacyLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  try {
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "zh-foundations", goals: [] },
    });
    const source = lessons.find((lesson) => lesson.id === "zh-greetings")!;
    const before = (
      await db.query(
        "SELECT content FROM lesson_revisions WHERE lesson_id=$1 AND version=$2",
        [source.id, source.version],
      )
    ).rows[0]!.content;
    for (const url of [
      `/v1/lessons/${source.id}`,
      `/v1/lessons/${source.id}/versions/${source.version}`,
    ]) {
      const response = await app.inject({ url, headers });
      assert.equal(response.statusCode, 200);
      assert.ok(
        response
          .json()
          .data.targetCharacters.some(
            (target: { character: string; strokeCount: number }) =>
              target.character === "你" && target.strokeCount > 0,
          ),
      );
      assert.ok(
        response
          .json()
          .data.keyWordsForWriting.some(
            (word: { term: string }) => word.term === "你好",
          ),
      );
    }
    const after = (
      await db.query(
        "SELECT content FROM lesson_revisions WHERE lesson_id=$1 AND version=$2",
        [source.id, source.version],
      )
    ).rows[0]!.content;
    assert.deepEqual(after, before);
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "zh-foundations" },
      })
    ).json().data;
    assert.equal("targetCharacters" in attempt, false);
    assert.equal("keyWordsForWriting" in attempt, false);
  } finally {
    await app.close();
    await db.close();
  }
});

test("a polyphonic glyph uses its word context and actual character definition; metadata is not the whole word meaning copied onto every glyph", () => {
  const source: ContentLesson = {
    ...structuredClone(
      lessons.find((lesson) => lesson.audioLocale.startsWith("zh"))!,
    ),
    vocabulary: [
      {
        term: "银行",
        pinyin: "yín háng",
        meaning: { vi: "ngân hàng", en: "bank" },
      },
      {
        term: "行走",
        pinyin: "xíng zǒu",
        meaning: { vi: "đi bộ", en: "walk" },
      },
    ],
  };
  const result = publicLesson(source);
  const bank = result.targetCharacters!.find(
    (target) => target.character === "行" && target.wordContext === "银行",
  )!;
  const walking = result.targetCharacters!.find(
    (target) => target.character === "行" && target.wordContext === "行走",
  )!;
  assert.equal(bank.pinyin, "háng");
  assert.equal(walking.pinyin, "xíng");
  assert.equal(bank.strokeCount, 6);
  assert.notEqual(bank.meaning.en, source.vocabulary[0]!.meaning.en);
  assert.equal(bank.wordMeaning.vi, "ngân hàng");
});
