import { seedLegacyLearning } from "./fixtures/legacy-learning.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { lessons } from "../apps/learning/content.js";

test("placement independently grades legal cross-course duplicate question IDs and preserves issued snapshots", async () => {
  const db = await openDatabase({
    name: "diagnostic-duplicate-ids",
    postgresUrl: process.env.CORE_DIAGNOSTIC_TEST_URL,
  });
  const legacyBases = ["en-a1-01", "en-a2-01"].map((id) =>
    lessons.find((l) => l.id === id)!,
  );
  await seedLegacyLearning(db, [
    legacyBases[0]!,
    { ...legacyBases[1]!, unit: undefined },
  ]);
  const secret = "diagnostic-duplicate-id-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const headers = (role: "learner" | "editor") => ({
    authorization: `Bearer ${signAssertion({ userId: role === "learner" ? learnerId : editorId, sessionId: randomUUID(), role }, secret)}`,
  });
  const learnerId = randomUUID(),
    editorId = randomUUID();
  const bases = ["en-a1-01", "en-a2-01"].map((id) =>
    lessons.find((lesson) => lesson.id === id)!,
  );
  const editions = bases.map((lesson, index) => ({
    ...lesson,
    version: lesson.version + 1,
    questions: [
      {
        id: "shared-q1",
        prompt: `Independent band ${index + 1} reading response`,
        type: "choice" as const,
        skill: "reading" as const,
        options: ["yes", "no"],
        answer: index === 0 ? "yes" : "no",
        feedback: "Fixture response checked.",
      },
    ],
  }));
  try {
    await db.query(
      "UPDATE courses SET published=false WHERE language='en' AND id NOT IN ('en-a1','en-a2')",
    );
    await db.query(
      "UPDATE lessons SET content=content-'unit' WHERE course_id IN ('en-a1','en-a2') AND id<>$1",
      [bases[0]!.id],
    );
    const save = (index: number) =>
      app.inject({
        method: "PUT",
        url: `/v1/admin/lessons/${editions[index]!.id}`,
        headers: headers("editor"),
        payload: {
          expectedVersion: bases[index]!.version,
          lesson: editions[index],
        },
      });
    assert.equal((await save(0)).statusCode, 200);
    await publishFixtureCurriculum(db, "en-a1", [editions[0]!]);
    for (const courseId of ["en-a1"])
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/enrollments",
            headers: headers("learner"),
            payload: { courseId, goals: [] },
          })
        ).statusCode,
        201,
      );
    const oldReply = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers("learner"),
      payload: { courseId: "en-a1" },
    });
    assert.equal(oldReply.statusCode, 201);
    const oldAttempt = oldReply.json().data;
    assert.equal(oldAttempt.questions.length, 1);
    assert.equal(
      (await save(1)).statusCode,
      200,
      "Question IDs may legally repeat across different courses",
    );
    await publishFixtureCurriculum(db, "en-a2", [editions[1]!]);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/enrollments",
          headers: headers("learner"),
          payload: { courseId: "en-a2", goals: [] },
        })
      ).statusCode,
      201,
    );
    const issued = await app.inject({
      method: "POST",
      url: "/v1/placement",
      headers: headers("learner"),
      payload: { courseId: "en-a2" },
    });
    assert.equal(issued.statusCode, 201);
    const attempt = issued.json().data;
    assert.equal(attempt.questions.length, 2);
    assert.equal(
      new Set(attempt.questions.map((q: { id: string }) => q.id)).size,
      2,
      "Both responses must have distinct snapshot keys",
    );
    for (const question of attempt.questions) {
      assert.equal(question.answer, undefined);
      assert.equal(question.feedback, undefined);
      assert.ok(editions.some((lesson) => lesson.id === question.passageId));
    }
    const answers = Object.fromEntries(
      attempt.questions.map((question: { id: string; passageId: string }) => [
        question.id,
        editions.find((lesson) => lesson.id === question.passageId)!
          .questions[0]!.answer,
      ]),
    );
    const grade = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/submit`,
      headers: headers("learner"),
      payload: { answers },
    });
    assert.equal(grade.statusCode, 200);
    assert.equal(grade.json().data.correct, 2);
    assert.equal(grade.json().data.score, 100);
    const enrollment = (
      await app.inject({ url: "/v1/enrollments", headers: headers("learner") })
    )
      .json()
      .data.find((item: { courseId: string }) => item.courseId === "en-a2");
    assert.equal(enrollment.placementLevel, 2);
    const oldGrade = await app.inject({
      method: "POST",
      url: `/v1/attempts/${oldAttempt.id}/submit`,
      headers: headers("learner"),
      payload: { answers: { [oldAttempt.questions[0].id]: "yes" } },
    });
    assert.equal(oldGrade.statusCode, 200);
    assert.equal(oldGrade.json().data.correct, 1);
    assert.equal(
      oldGrade.json().data.score,
      100,
      "Already-issued snapshot keys and answers remain gradeable",
    );
    for (const lesson of editions) {
      const stored = (
        await db.query<{ content: typeof lesson }>(
          "SELECT content FROM lessons WHERE id=$1",
          [lesson.id],
        )
      ).rows[0]!.content;
      assert.equal(
        stored.questions[0]!.id,
        "shared-q1",
        "Published administrator IDs must be preserved",
      );
    }
  } finally {
    await app.close();
    await db.close();
  }
});
for (const scenario of [
  {
    courseId: "en-c2",
    capstoneId: "en-c2-12",
    foundation: "en-a1-",
    band: "C2",
    level: 6,
    language: "en",
    draft: "My private capstone draft for the review meeting.",
  },
  {
    courseId: "zh-5",
    capstoneId: "zh-5-10",
    foundation: "zh-1-",
    band: "Chinese 5",
    level: 5,
    language: "zh",
    draft:
      "这是我自己的方案记录，先核对人数和时间，再保留尚未解决的口语练习问题。",
  },
  {
    courseId: "zh-6",
    capstoneId: "zh-6-10",
    foundation: "zh-1-",
    band: "Chinese 6",
    level: 6,
    language: "zh",
    draft:
      "先保留七点关门的现行安排，核对第二名值班者与清洁条件后再公布试行日期。",
  },
  {
    courseId: "zh-7",
    capstoneId: "zh-7-10",
    foundation: "zh-1-",
    band: "Chinese 7",
    level: 7,
    language: "zh",
    draft:
      "先核对周六场地与还原条件，再说明读者反馈选择、记录范围和复查时点，未知部分不能作为已获准。",
  },
  {
    courseId: "zh-8",
    capstoneId: "zh-8-10",
    foundation: "zh-1-",
    band: "Chinese 8",
    level: 8,
    language: "zh",
    draft:
      "先保留两种对话的上下文，再说明展板与试听记录各自支持什么，不能把一句话的语气读法当成全体人的共同意思。",
  },
  {
    courseId: "zh-9",
    capstoneId: "zh-9-10",
    foundation: "zh-1-",
    band: "Chinese 9",
    level: 9,
    language: "zh",
    draft:
      "据作者来信，两篇已有条件性同意；六人中四份辨别报告不等于诗意得分，公开日仍待确认。我建议先核选段和录音稿，再分项目收反馈。",
  },
]) {
  test(`placement samples authored passages and opens ${scenario.courseId} with graded history and private work`, async () => {
    const capstone = lessons.find((item) => item.id === scenario.capstoneId);
    assert.ok(capstone, `${scenario.courseId} is missing from the catalog`);
    const db = await openDatabase({
        name: "diagnostic-" + scenario.language,
        postgresUrl: process.env.CORE_DIAGNOSTIC_TEST_URL,
      }),
      secret = "diagnostic-fixture-test-secret";
    const app = await createLearningApp({
      db,
      secret,
      authorize: async (principal) => principal,
    });
    const headers = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
    };
    try {
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId: scenario.courseId, goals: [] },
      });
      const reply = await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: scenario.courseId },
      });
      assert.equal(reply.statusCode, 201);
      const attempt = reply.json().data;
      assert.ok(
        attempt.questions.some((question: { id: string }) =>
          question.id.startsWith(scenario.courseId + "-"),
        ),
        "advanced band missing from diagnostic",
      );
      assert.ok(
        attempt.questions.some((question: { id: string }) =>
          question.id.startsWith(scenario.foundation),
        ),
        "foundation band missing",
      );
      assert.ok(
        attempt.questions.some(
          (question: { skill: string }) => question.skill === "typing",
        ),
      );
      assert.ok(attempt.passages.length >= 3);
      for (const question of attempt.questions) {
        assert.equal(question.answer, undefined);
        assert.equal(question.feedback, undefined);
        assert.ok(
          attempt.passages.some(
            (passage: { id: string }) => passage.id === question.passageId,
          ),
        );
      }
      assert.equal(attempt.unit, undefined);
      const bank = lessons.flatMap((item) => item.questions);
      const questionLevels = new Map(
        lessons.flatMap((lesson) =>
          lesson.questions.map(
            (question) => [question.id, lesson.level] as const,
          ),
        ),
      );
      const answers = Object.fromEntries(
        attempt.questions.map((question: { id: string }) => {
          const source = bank.find((item) => item.id === question.id)!;
          assert.ok(source);
          return [
            question.id,
            questionLevels.get(question.id)! <= scenario.level
              ? source.answer
              : source.type === "choice"
                ? source.options!.find((option) => option !== source.answer)!
                : "__incorrect_higher_band__",
          ];
        }),
      );
      const grade = await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: { answers },
      });
      assert.equal(grade.statusCode, 200);
      const expectedCorrect = attempt.questions.filter(
        (question: { id: string }) =>
          questionLevels.get(question.id)! <= scenario.level,
      ).length;
      assert.equal(grade.json().data.correct, expectedCorrect);
      if (scenario.level === 5) {
        assert.equal(grade.json().data.correct, 15);
      }
      if (expectedCorrect === attempt.questions.length) {
        assert.equal(grade.json().data.score, 100);
      } else {
        assert.ok(grade.json().data.score < 100);
      }
      const enrollment = (
        await app.inject({ url: "/v1/enrollments", headers })
      ).json().data[0];
      assert.equal(enrollment.placementLevel, scenario.level);
      assert.equal(enrollment.courseId, scenario.courseId);
      assert.equal(enrollment.skillProfile.reading.status, "assessed");
      assert.equal(enrollment.skillProfile.typing.status, "assessed");
      for (const skill of ["listening", "speaking", "handwriting"])
        assert.equal(enrollment.skillProfile[skill].status, "unassessed");

      const opened = await app.inject({
        url: `/v1/lessons/${capstone.id}`,
        headers,
      });
      assert.equal(opened.statusCode, 200);
      assert.equal(opened.json().data.unit.band, scenario.band);
      const exam = await app.inject({
        method: "POST",
        url: "/v1/attempts",
        headers,
        payload: { lessonId: capstone.id, mode: "exam" },
      });
      assert.equal(exam.statusCode, 201);
      const issued = exam.json().data;
      assert.equal(issued.passages[0].text, capstone.text);
      for (const field of ["unit", "explanation", "vocabulary"])
        assert.equal(issued[field], undefined);
      for (const question of issued.questions) {
        assert.equal(question.answer, undefined);
        assert.equal(question.feedback, undefined);
      }
      const result = await app.inject({
        method: "POST",
        url: `/v1/attempts/${issued.id}/submit`,
        headers,
        payload: {
          answers: Object.fromEntries(
            capstone.questions.map((question) => [
              question.id,
              question.answer,
            ]),
          ),
        },
      });
      assert.equal(result.statusCode, 200);
      assert.equal(result.json().data.score, 100);
      const history = (await app.inject({ url: "/v1/history", headers })).json()
        .data;
      assert.ok(
        history.some(
          (item: {
            id: string;
            courseId: string;
            language: string;
            lessonVersion: number;
            result: { score: number };
          }) =>
            item.id === issued.id &&
            item.courseId === scenario.courseId &&
            item.language === scenario.language &&
            item.lessonVersion === capstone.version &&
            item.result.score === 100,
        ),
      );

      const task = capstone.unit!.tasks.find(
        (item) => item.kind === "writing",
      )!;
      const saved = await app.inject({
        method: "POST",
        url: "/v1/work",
        headers,
        payload: {
          requestId: randomUUID(),
          lessonId: capstone.id,
          lessonVersion: capstone.version,
          taskId: task.id,
          expectedRevision: 0,
          text: scenario.draft,
          checks: [],
          action: "save",
        },
      });
      assert.equal(saved.statusCode, 200);
      const reloaded = (
        await app.inject({ url: `/v1/work?lessonId=${capstone.id}`, headers })
      ).json().data;
      assert.ok(
        reloaded.some(
          (item: { taskId: string; lessonVersion: number; text: string }) =>
            item.taskId === task.id &&
            item.lessonVersion === capstone.version &&
            item.text === saved.json().data.text,
        ),
      );
    } finally {
      await app.close();
      await db.close();
    }
  });
}
