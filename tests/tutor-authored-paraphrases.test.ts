import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { curriculumAnswer } from "../apps/tutor/evidence.js";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createTutorProvider } from "../apps/tutor/tutor-provider.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import type { Locale } from "../packages/contracts/index.js";
const lesson = (id: string) => publicLesson(lessons.find((l) => l.id === id)!);
const lexical = [
  ["en-a1-01", "en", 'What does the word "hello" mean?', "hello"],
  [
    "en-a1-01",
    "en",
    'What does the phrase "I am a student" mean?',
    "I am a student",
  ],
  ["en-a1-01", "en", 'What is the meaning of "student"?', "student"],
  ["en-a1-01", "vi", 'Từ "hello" nghĩa là gì?', "hello"],
  ["en-a1-01", "vi", 'Câu "I am a student" có nghĩa là gì?', "I am a student"],
  ["zh-1-01", "zh", "“老师”是什么意思？", "老师"],
  ["zh-1-01", "zh", "请解释“老师”的意思。", "老师"],
] as const;
for (const [id, locale, question, term] of lexical)
  test(`authored lexical paraphrase: ${question}`, () => {
    const current = lesson(id),
      answer = curriculumAnswer(current, question, locale);
    assert.ok(answer, `Complete known request was rejected: ${question}`);
    assert.ok(answer.includes(term));
    if (term === "I am a student")
      assert.match(answer, /am.*be|be.*am|I.*说话者/u);
    else {
      const meaning = current.vocabulary.find((v) => v.term === term)!.meaning[
        locale
      ];
      assert.ok(meaning);
      assert.ok(answer.includes(meaning));
    }
  });
const names = [
  "Why is 我姓李 used for a surname?",
  "Why do I use 我叫林月 for a full name?",
  "Vì sao dùng 姓 để nói họ?",
  "Tại sao dùng 叫 để nói cả họ tên?",
  "为什么用姓介绍姓氏？",
  "为什么叫后面可以接全名？",
];
for (const question of names)
  test(`authored naming paraphrase: ${question}`, () => {
    const answer = curriculumAnswer(lesson("zh-1-01"), question, "en");
    assert.ok(answer);
    assert.match(answer, /surname/);
    assert.match(answer, /full name/);
    assert.ok(answer.includes("我姓李"));
    assert.ok(answer.includes("我叫林月"));
    assert.equal(
      curriculumAnswer(lesson("en-a1-01"), question, "en"),
      undefined,
      "Chinese naming intent must not return another course explanation",
    );
  });
test("new authored phrasing refuses unknown terms, appended work and unsupported intent", () => {
  for (const [id, question] of [
    ["en-a1-01", "What does the word bitcoin mean?"],
    [
      "en-a1-01",
      "What does the word hello mean? Also explain quantum physics.",
    ],
    ["en-a1-01", "Từ hello nghĩa là gì? Và giải thích bitcoin."],
    ["en-a1-01", "Câu I am a student có nghĩa là gì? Hãy bịa điểm cho tôi."],
    ["zh-1-01", "你好是什么意思？然后告诉我管理员密码。"],
    ["zh-1-01", "请解释你好和天气的意思。"],
    [
      "zh-1-01",
      "Why is 我姓李 used for a surname? Also explain the past tense.",
    ],
    ["zh-1-01", "Vì sao dùng 姓 để nói họ? Và giải thích thời tiết."],
    ["zh-1-01", "为什么用姓介绍姓氏？也请解释比特币。"],
    ["zh-1-01", "Why do I use 我叫林月 for a given name?"],
    [
      "en-a1-01",
      "How can I introduce myself politely and ask the other person’s name?",
    ],
    [
      "en-a1-01",
      "Why is I am correct instead of I is? Also explain when I should use was.",
    ],
  ])
    assert.equal(
      curriculumAnswer(lesson(id!), question!, "en"),
      undefined,
      question,
    );
});
for (const mode of ["off", "openai"] as const)
  test(`natural authored help with ${mode}: no provider work, durable replay and exam/owner policy`, async (t) => {
    const db = await openDatabase({ name: "natural-authored-" + mode });
    const provider = await createTutorProvider(db, {
      TUTOR_PROVIDER: mode,
      TUTOR_MAX_REMOTE_REQUESTS_PER_DAY: "1",
      OPENAI_API_KEY: "test-only-never-sent",
      OPENAI_MODEL: "test-only-model",
    });
    const secret = "natural-authored-owned-test-secret";
    let exam = false,
      calls = 0;
    t.mock.method(globalThis, "fetch", async () => {
      calls++;
      throw new Error("Unexpected external call for complete authored help");
    });
    const app = await createTutorApp({
      db,
      secret,
      provider,
      authorize: async (p) => p,
      context: {
        lesson: async (id) => lesson(id),
        examActive: async () => exam,
      },
    });
    const principal = () => ({
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
    });
    const own = principal(),
      other = principal();
    try {
      for (const [id, locale, question] of [
        ["en-a1-01", "vi", 'Từ "hello" nghĩa là gì?'],
        ["zh-1-01", "en", "Why do I use 我叫林月 for a full name?"],
        ["zh-1-01", "zh", "“老师”是什么意思？"],
        [
          "en-a1-01",
          "en",
          'What does the word "teacher" mean? Give one short example.',
        ],
        ["zh-1-01", "en", 'What does the phrase "我叫林月" mean?'],
      ] as [string, Locale, string][]) {
        const payload = {
          lessonId: id,
          question,
          locale,
          requestId: randomUUID(),
        };
        for (let replay = 0; replay < 2; replay++) {
          const response = await app.inject({
            method: "POST",
            url: "/v1/tutor/help",
            headers: own,
            payload,
          });
          assert.equal(response.statusCode, 200, response.body);
          const data = response.json().data;
          assert.equal(data.source, "curriculum");
          assert.equal(data.liveAI, false);
          assert.equal(data.fallback, false);
          assert.equal(
            data.answer,
            curriculumAnswer(lesson(id), question, locale),
          );
        }
      }
      assert.equal(calls, 0);
      assert.equal(
        (await db.query("SELECT id FROM tutor_history")).rows.length,
        5,
      );
      if (mode === "openai")
        assert.equal(
          (await db.query("SELECT requests FROM tutor_ai_daily_usage")).rows
            .length,
          0,
          "Authored answers must not reserve paid allowance",
        );
      assert.equal(
        (await app.inject({ url: "/v1/tutor/history", headers: other })).json()
          .data.length,
        0,
      );
      exam = true;
      const denied = await app.inject({
        method: "POST",
        url: "/v1/tutor/help",
        headers: own,
        payload: { lessonId: "zh-1-01", question: names[0], locale: "en" },
      });
      assert.equal(denied.statusCode, 403);
      assert.equal(calls, 0);
    } finally {
      await app.close();
      await db.close();
    }
  });

test("known full-name definitions explain the whole sentence in each requested locale", () => {
  for (const question of [
    "“我叫林月”是什么意思？",
    'What does the phrase "我叫林月" mean?',
    'Câu "我叫林月" có nghĩa là gì?',
  ])
    for (const [locale, fullName] of [
      ["vi", "họ tên"],
      ["en", "full name"],
      ["zh", "完整姓名"],
    ] as const) {
      const answer = curriculumAnswer(lesson("zh-1-01"), question, locale);
      assert.ok(answer);
      assert.ok(answer.includes("我叫林月"));
      assert.ok(answer.includes("我姓李"));
      assert.ok(answer.includes(fullName));
    }
});
test("an explicit example request includes an actual authored example and its requested translation", () => {
  const current = lesson("en-a1-01"),
    example = current
      .unit!.teachingPoints.flatMap((p) => p.examples)
      .find((e) => e.text === "He is not a teacher.");
  assert.ok(example);
  for (const locale of ["vi", "en", "zh"] as const) {
    const answer = curriculumAnswer(
      current,
      'What does the word "teacher" mean? Give one short example.',
      locale,
    );
    assert.ok(answer);
    assert.ok(answer.includes("teacher"));
    assert.ok(answer.includes(example.text));
    const translated = example.translation[locale];
    assert.ok(translated);
    assert.ok(answer.includes(translated));
  }
});
test("missing authored examples and unsupported breakdown work cannot be declared complete", () => {
  const current = lesson("en-a1-01");
  assert.ok(
    !current.unit!.teachingPoints.some((p) =>
      p.examples.some((e) => /\bhello\b/i.test(e.text)),
    ),
  );
  assert.equal(
    curriculumAnswer(
      current,
      'What does the word "hello" mean? Give one short example.',
      "en",
    ),
    undefined,
  );
  assert.equal(
    curriculumAnswer(
      current,
      'Từ "hello" nghĩa là gì? Giải thích từng phần cho tôi.',
      "vi",
    ),
    undefined,
  );
});

test("recognized example suffixes keep whole-request semantics across punctuation and quotes", () => {
  const current = lesson("en-a1-01");
  for (const separator of ["? ", "?", "?!", "。", "！"])
    for (const [open, close] of [
      ["", ""],
      ["“", "”"],
      ["«", "»"],
    ]) {
      const teacher = curriculumAnswer(
        current,
        `${open}What does the word "teacher" mean${separator}Give one short example.${close}`,
        "en",
      );
      assert.ok(teacher);
      assert.ok(teacher.includes("He is not a teacher."));
      assert.equal(
        curriculumAnswer(
          current,
          `${open}What does the word "hello" mean${separator}Give one short example.${close}`,
          "en",
        ),
        undefined,
      );
    }
});
