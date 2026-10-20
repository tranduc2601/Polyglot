import { seedLegacyLearning } from "./fixtures/legacy-learning.js";
import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../apps/learning/content.js";
import Fastify from "fastify";
import { lessonSchema } from "../apps/learning/schemas.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
import { createLearningRepository as createFreshLearningRepository } from "../apps/learning/repository.js";
import { productiveLength } from "../packages/contracts/productive-work.js";
import { workFeedback } from "../packages/runtime/work-feedback.js";
import type { LearningUnit } from "../packages/contracts/learning-unit.js";
import { randomUUID } from "node:crypto";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { createProductiveWorkRepository } from "../apps/learning/productive-work.js";
import { lessons as originalEnglish } from "../apps/learning/curriculum/en-a1.js";

test("first English and Mandarin units start with selectable glyphs instead of required paragraphs", () => {
  for (const id of [
    "en-introductions",
    "zh-greetings",
    "en-a1-01",
    "zh-1-01",
  ]) {
    const lesson = lessons.find((item) => item.id === id)!;
    const writing = lesson.unit!.tasks.filter(
      (task) => task.kind === "writing",
    );
    assert.ok(writing.length >= 2, `${id}: offer a choice of first characters`);
    assert.ok(
      writing.every(
        (task) => "practiceTier" in task && task.practiceTier === "glyph",
      ),
      `${id}: begin with individual authored glyphs`,
    );
    for (const task of writing) {
      const glyphs = [
        ...new Intl.Segmenter("und", { granularity: "grapheme" }).segment(
          task.model.normalize("NFC"),
        ),
      ];
      assert.equal(glyphs.length, 1, `${id}/${task.id}: one glyph target`);
      assert.equal(task.minLength, 1);
    }
  }
});

test("authoring accepts writing tiers, requires their optional policy and forbids required paragraphs or speaking tiers", async () => {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.post(
    "/lesson",
    { schema: { body: lessonSchema } },
    (request) => request.body,
  );
  const original = lessons.find((lesson) => lesson.id === "en-c2-01")!;
  const validate = (tasks: LearningUnit["tasks"]) =>
    app.inject({
      method: "POST",
      url: "/lesson",
      payload: { ...original, unit: { ...original.unit, tasks } },
    });
  try {
    const valid = await validate(original.unit!.tasks);
    assert.equal(valid.statusCode, 200);
    assert.equal(valid.json().unit.tasks[0].practiceTier, "sentence");
    assert.equal(
      (
        await validate(
          original.unit!.tasks.map((task) =>
            task.practiceTier === "paragraph"
              ? { ...task, optional: false }
              : task,
          ),
        )
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await validate(
          original.unit!.tasks.map((task) =>
            task.kind === "speaking"
              ? { ...task, practiceTier: "sentence", optional: false }
              : task,
          ),
        )
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await validate(
          original.unit!.tasks.map((task) => {
            const { optional: _optional, ...partial } = task;
            return task.practiceTier ? partial : task;
          }),
        )
      ).statusCode,
      400,
    );
  } finally {
    await app.close();
  }
});

test("authoring rejects malformed single-glyph targets and repeated task IDs before publishing", async () => {
  const db = await openDatabase({ name: "writing-authoring-invariants" });
  try {
    const repository = await createLearningRepository(db);
    const principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "editor" as const,
    };
    const lesson = lessons.find((item) => item.id === "en-a1-01")!;
    const badGlyph = {
      ...lesson,
      unit: {
        ...lesson.unit!,
        tasks: lesson.unit!.tasks.map((task, index) =>
          index === 0 ? { ...task, model: "ab" } : task,
        ),
      },
    };
    await assert.rejects(
      repository.saveLesson(principal, lesson.id, lesson.version, badGlyph),
      { code: "INVALID_WRITING_TASK" },
    );
    const duplicated = {
      ...lesson,
      unit: {
        ...lesson.unit!,
        tasks: [lesson.unit!.tasks[0]!, ...lesson.unit!.tasks],
      },
    };
    await assert.rejects(
      repository.saveLesson(principal, lesson.id, lesson.version, duplicated),
      { code: "INVALID_WRITING_TASK" },
    );
  } finally {
    await db.close();
  }
});

test("upgrading an untouched seed preserves prior submitted work and leaves editor revisions alone", async () => {
  const db = await openDatabase({ name: "writing-upgrade-existing" });
  try {
    await seedLegacyLearning(db, [originalEnglish[0]!]);
    const repository = await createLearningRepository(db);
    const work = await createProductiveWorkRepository(db);
    const principal = {
      userId: randomUUID(),
      sessionId: randomUUID(),
      role: "learner" as const,
    };
    const original = originalEnglish[0]!;
    await db.query("UPDATE lessons SET content=$2,version=1 WHERE id=$1", [
      original.id,
      JSON.stringify(original),
    ]);
    await db.query(
      "DELETE FROM lesson_revisions WHERE lesson_id=$1 AND version>1",
      [original.id],
    );
    await repository.enroll(principal, {
      courseId: original.courseId,
      goals: [],
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [principal.userId],
    );
    const task = original.unit!.tasks.find((item) => item.kind === "writing")!;
    const previous = await work.save(principal, {
      requestId: randomUUID(),
      lessonId: original.id,
      lessonVersion: 1,
      taskId: task.id,
      expectedRevision: 0,
      text: task.model,
      checks: [],
      action: "submit",
    });
    const editorBase = lessons.find((item) => item.id === "en-a2-01")!;
    const editor = {
      ...editorBase,
      version: 5,
      title: { ...editorBase.title, en: "Editor-owned practice" },
    };
    await db.query("UPDATE lessons SET content=$2,version=5 WHERE id=$1", [
      editor.id,
      JSON.stringify(editor),
    ]);
    await db.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content,actor) VALUES($1,5,$2,$3)",
      [editor.id, JSON.stringify(editor), randomUUID()],
    );
    await createLearningRepository(db);
    const current = (
      await db.query<{ content: typeof original }>(
        "SELECT content FROM lessons WHERE id=$1",
        [original.id],
      )
    ).rows[0]!.content;
    assert.equal(
      current.version,
      lessons.find((lesson) => lesson.id === original.id)!.version,
    );
    assert.equal(current.unit!.tasks[0]!.practiceTier, "glyph");
    const retained = (await work.list(principal, original.id)).find(
      (item) => item.id === previous.id,
    )!;
    assert.equal(retained.lessonVersion, 1);
    assert.equal(retained.text, task.model);
    assert.equal(retained.feedback?.model, task.model);
    const stillEditor = (
      await db.query<{ content: typeof editor }>(
        "SELECT content FROM lessons WHERE id=$1",
        [editor.id],
      )
    ).rows[0]!.content;
    assert.deepEqual(stillEditor, editor);
  } finally {
    await db.close();
  }
});

test("copying and optional paragraphs replay once, stay private and never grant lesson or streak credit", async () => {
  const db = await openDatabase({ name: "writing-credit-boundary" }),
    secret = "writing-credit-boundary-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  try {
    const lesson = lessons.find((item) => item.id === "en-c2-01")!;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers,
          payload: { courseId: lesson.courseId, goals: [] },
        })
      ).statusCode,
      201,
    );
    await db.query(
      "UPDATE enrollments SET placement_level=6 WHERE user_id=$1",
      [userId],
    );
    const dashboard = async () => {
      const view = (await app.inject({ url: "/v1/dashboard", headers })).json()
        .data;
      const { serverTime: _time, ...stable } = view;
      return stable;
    };
    const before = await dashboard();
    for (const task of lesson.unit!.tasks.filter(
      (item) => item.kind === "writing",
    )) {
      const payload = {
        requestId: randomUUID(),
        lessonId: lesson.id,
        lessonVersion: lesson.version,
        taskId: task.id,
        expectedRevision: 0,
        text: task.model,
        checks: [],
        action: "submit",
      };
      const replies = await Promise.all(
        [1, 2].map(() =>
          app.inject({ method: "POST", url: "/v1/work", headers, payload }),
        ),
      );
      for (const reply of replies)
        assert.equal(reply.statusCode, 200, reply.body);
      assert.deepEqual(replies[0]!.json().data, replies[1]!.json().data);
      const feedback = replies[0]!.json().data.feedback;
      assert.equal(
        feedback.targetMatch?.percent,
        task.practiceTier === "paragraph" ? undefined : 100,
      );
    }
    assert.deepEqual(await dashboard(), before);
    const commands = (
      await db.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM learning_work_commands WHERE user_id=$1",
        [userId],
      )
    ).rows[0]!;
    assert.equal(Number(commands.count), 2);
    const other = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
    };
    assert.deepEqual(
      (
        await app.inject({
          url: `/v1/work?lessonId=${lesson.id}`,
          headers: other,
        })
      ).json().data,
      [],
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("guided drawings save independently of typing, bind to the task and replay without duplicate work or credit", async () => {
  const db = await openDatabase({ name: "writing-guided-evidence" }),
    secret = "writing-guided-evidence-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const userId = randomUUID(),
    headers = {
      authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
    };
  try {
    const lesson = lessons.find((item) => item.id === "zh-1-01")!,
      task = lesson.unit!.tasks[0]!;
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: lesson.courseId, goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [userId],
    );
    const payload = {
      requestId: randomUUID(),
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      taskId: task.id,
      expectedRevision: 0,
      text: "",
      checks: [],
      action: "submit",
      practice: {
        mode: "drawing",
        drawing: {
          kind: "guided-hanzi",
          glyphs: [
            {
              index: 0,
              character: "你",
              expectedStrokes: 7,
              correctStrokes: 7,
              mistakes: 2,
              hints: 0,
            },
          ],
        },
      },
    };
    const response = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload,
    });
    assert.equal(response.statusCode, 200, response.body);
    assert.deepEqual(response.json().data.practice, payload.practice);
    assert.equal(response.json().data.text, "");
    assert.equal(
      response.json().data.feedback,
      null,
      "a drawing must not receive a typing comparison",
    );
    const replay = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload,
    });
    assert.deepEqual(replay.json().data, response.json().data);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: {
            ...payload,
            practice: { ...payload.practice, mode: "typing" },
          },
        })
      ).statusCode,
      409,
    );
    const invalid = structuredClone(payload);
    invalid.requestId = randomUUID();
    invalid.expectedRevision = 1;
    invalid.practice.drawing.glyphs[0]!.character = "我";
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: invalid,
        })
      ).statusCode,
      422,
    );
    const incomplete = structuredClone(payload);
    incomplete.requestId = randomUUID();
    incomplete.expectedRevision = 1;
    incomplete.practice.drawing.glyphs[0]!.correctStrokes = 1;
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/work",
          headers,
          payload: incomplete,
        })
      ).statusCode,
      422,
    );
    const typing = {
      ...payload,
      requestId: randomUUID(),
      expectedRevision: 1,
      text: "你",
      practice: { mode: "typing" },
    };
    const typed = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: typing,
    });
    assert.equal(typed.statusCode, 200, typed.body);
    assert.equal(typed.json().data.feedback.targetMatch.percent, 100);
    assert.equal(
      typed.json().data.practice.drawing,
      undefined,
      "typing cannot synthesize stroke evidence",
    );
    const dashboard = (
      await app.inject({ url: "/v1/dashboard", headers })
    ).json().data;
    assert.equal(dashboard.completed, 0);
    assert.equal(dashboard.streak, 0);
    const history = (
      await app.inject({ url: "/v1/work/history", headers })
    ).json().data;
    assert.equal(
      history[0].practice,
      undefined,
      "history summaries do not copy drawing vectors",
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("freehand vectors remain bounded and cannot replace legacy or Han stroke evidence", async () => {
  const db = await openDatabase({ name: "writing-freehand-bounds" }),
    secret = "writing-freehand-bounds-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const userId = randomUUID(),
    headers = {
      authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
    };
  try {
    const lesson = lessons.find((item) => item.id === "en-a1-01")!,
      task = lesson.unit!.tasks[0]!;
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: lesson.courseId, goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1 WHERE user_id=$1",
      [userId],
    );
    const payload = {
      requestId: randomUUID(),
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      taskId: task.id,
      expectedRevision: 0,
      text: "I",
      checks: [],
      action: "submit",
      practice: {
        mode: "both",
        drawing: {
          kind: "freehand",
          strokes: [
            [
              [0.1, 0.1],
              [0.1, 0.9],
            ],
          ],
        },
      },
    };
    const first = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload,
    });
    assert.equal(first.statusCode, 200, first.body);
    assert.deepEqual(first.json().data.practice, payload.practice);
    assert.equal(first.json().data.feedback.targetMatch.percent, 100);
    const send = (practice: unknown, extra = {}) =>
      app.inject({
        method: "POST",
        url: "/v1/work",
        headers,
        payload: {
          ...payload,
          expectedRevision: 1,
          ...extra,
          requestId: randomUUID(),
          practice,
        },
      });
    assert.equal(
      (
        await send({
          mode: "drawing",
          drawing: { kind: "freehand", strokes: [[[-1, 0.5]]] },
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await send({
          mode: "drawing",
          drawing: {
            kind: "freehand",
            strokes: Array.from({ length: 17 }, () =>
              Array.from({ length: 128 }, () => [0.1, 0.2]),
            ),
          },
        })
      ).statusCode,
      422,
    );
    assert.equal(
      (
        await send({
          mode: "drawing",
          drawing: { kind: "freehand", strokes: [] },
        })
      ).statusCode,
      422,
    );
    assert.equal(
      (
        await send(
          { mode: "both", drawing: payload.practice.drawing },
          { text: "" },
        )
      ).statusCode,
      422,
    );
    assert.equal(
      (await send(payload.practice, { lessonVersion: 1, expectedRevision: 0 }))
        .statusCode,
      404,
    );
    const result = (
      await app.inject({ url: `/v1/work?lessonId=${lesson.id}`, headers })
    ).json().data;
    assert.equal(result.length, 1);
    assert.equal(result[0].revision, 1);
    const principal = {
      userId,
      role: "learner" as const,
      sessionId: randomUUID(),
    };
    const work = await createProductiveWorkRepository(db);
    const before = await work.list(principal, lesson.id);
    assert.deepEqual(before[0]!.practice, payload.practice);
  } finally {
    await app.close();
    await db.close();
  }
});

test("writing counts NFC graphemes and target feedback measures copies without grading free paragraphs by model equality", () => {
  assert.equal(productiveLength("e\u0301", "characters"), 1);
  assert.equal(productiveLength("\u{20000}", "characters"), 1);
  const base = lessons.find((lesson) => lesson.id === "en-c2-01")!.unit!
    .tasks[0]!;
  const feedback = (text: string, task: LearningUnit["tasks"][number]) =>
    workFeedback({
      text,
      task,
      language: "en",
      revision: 1,
      pronunciation: [],
      createdAt: "2026-10-17T00:00:00Z",
    }) as ReturnType<typeof workFeedback> & {
      targetMatch?: { percent: number; exact: boolean; metric: string };
    };
  const copy = {
    ...base,
    practiceTier: "word" as const,
    model: "café",
    lengthUnit: "characters" as const,
    minLength: 1,
    maxLength: 10,
  };
  assert.deepEqual(feedback("cafe\u0301", copy).targetMatch, {
    percent: 100,
    exact: true,
    metric: "nfc-grapheme-edit-v1",
  });
  assert.equal(feedback("cafe", copy).targetMatch?.percent, 75);
  assert.equal(feedback("cafe", copy).issues[0]?.code, "target-copy");
  assert.equal(feedback("cafe", copy).issues[0]?.replacement, "café");
  assert.deepEqual(feedback("cafe\u0301", copy).focus, []);
  assert.equal(feedback("caféé", copy).targetMatch?.percent, 80);
  assert.equal(feedback("", copy).targetMatch?.percent, 0);
  assert.equal(
    feedback("Different valid ideas.", {
      ...base,
      practiceTier: "paragraph",
      optional: true,
    }).targetMatch,
    undefined,
  );
  const { practiceTier: _tier, optional: _optional, ...legacy } = base;
  assert.equal(feedback("Another answer.", legacy).targetMatch, undefined);
});

test("new installations retain prior curriculum revisions alongside current writing targets", async () => {
  const db = await openDatabase({ name: "writing-revision-history" });
  try {
    await createFreshLearningRepository(db);
    const revisions = (
      await db.query<{
        lesson_id: string;
        version: number;
        content: (typeof lessons)[number];
      }>(
        "SELECT lesson_id,version,content FROM lesson_revisions WHERE lesson_id IN('en-a1-01','zh-1-01','en-introductions') ORDER BY lesson_id,version",
      )
    ).rows;
    assert.deepEqual(
      revisions.filter((r) => r.lesson_id === "en-a1-01").map((r) => r.version),
      [1, 2, 3, 4],
    );
    assert.deepEqual(
      revisions.filter((r) => r.lesson_id === "zh-1-01").map((r) => r.version),
      [1, 2, 3, 4, 5],
    );
    const previous = revisions.find(
      (r) => r.lesson_id === "en-a1-01" && r.version === 1,
    )!;
    const current = revisions.find(
      (r) => r.lesson_id === "en-a1-01" && r.version === 2,
    )!;
    assert.ok(previous.content.unit!.tasks[0]!.minLength > 1);
    assert.equal(previous.content.unit!.tasks[0]!.practiceTier, undefined);
    assert.equal(current.content.unit!.tasks[0]!.practiceTier, "glyph");
    assert.deepEqual(current.content.questions, previous.content.questions);
    assert.equal(current.content.text, previous.content.text);
    assert.ok(
      revisions.some(
        (r) =>
          r.lesson_id === "en-introductions" &&
          r.version === 1 &&
          !r.content.unit,
      ),
    );
  } finally {
    await db.close();
  }
});

test("published writing progression reaches words and sentences while paragraphs are advanced and optional", () => {
  for (const courseId of ["en-a1", "zh-1"]) {
    const tiers = new Set(
      lessons
        .filter((lesson) => lesson.courseId === courseId)
        .flatMap((lesson) =>
          lesson.unit!.tasks.filter((task) => task.kind === "writing"),
        )
        .map((task) =>
          "practiceTier" in task ? task.practiceTier : undefined,
        ),
    );
    assert.deepEqual(tiers, new Set(["glyph", "word", "sentence"]));
  }
  for (const courseId of ["en-c2", "zh-9"]) {
    const units = lessons.filter((lesson) => lesson.courseId === courseId);
    for (const lesson of units) {
      const writing = lesson.unit!.tasks.filter(
        (task) => task.kind === "writing",
      );
      assert.ok(
        writing.some(
          (task) => "practiceTier" in task && task.practiceTier === "sentence",
        ),
      );
      const paragraph = writing.find(
        (task) => "practiceTier" in task && task.practiceTier === "paragraph",
      );
      assert.ok(
        paragraph,
        `${lesson.id}: retain an advanced extended response`,
      );
      assert.equal(
        "optional" in paragraph ? paragraph.optional : undefined,
        true,
      );
    }
  }
});

test("adding writing units keeps foundation placement scoped to its original course passages", async () => {
  const db = await openDatabase({ name: "writing-foundation-placement" }),
    secret = "writing-foundation-placement-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  try {
    for (const courseId of ["en-everyday", "zh-foundations"]) {
      const headers = {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
      };
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId, goals: [] },
      });
      const response = await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId },
      });
      assert.equal(response.statusCode, 201);
      const attempt = response.json().data;
      assert.equal(attempt.questions.length, 6);
      assert.equal(attempt.passages.length, 2);
      const allowed = new Set(
        lessons
          .filter((lesson) => lesson.courseId === courseId)
          .map((lesson) => lesson.id),
      );
      assert.ok(
        attempt.passages.every((passage: { id: string }) =>
          allowed.has(passage.id),
        ),
      );
      assert.equal(attempt.unit, undefined);
      assert.ok(
        attempt.questions.every(
          (question: { type: string; options?: string[] }) =>
            question.type !== "choice" || question.options?.length === 4,
        ),
      );
    }
    const headers = {
      authorization: `Bearer ${signAssertion({ userId: "00000000-0000-4000-8000-000000000001", sessionId: randomUUID(), role: "learner" }, secret)}`,
    };
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-a1", goals: [] },
    });
    const leveled = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-a1" },
      })
    ).json().data;
    assert.equal(leveled.questions.length, 18);
    assert.ok(
      leveled.passages.every(
        (passage: { id: string }) =>
          lessons.find((lesson) => lesson.id === passage.id)?.courseId !==
          "en-everyday",
      ),
    );
  } finally {
    await app.close();
    await db.close();
  }
});
