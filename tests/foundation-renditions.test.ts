import { seedLegacyLearning } from "./fixtures/legacy-learning.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as foundation from "../apps/learning/curriculum/zh-1.js";
import * as second from "../apps/learning/curriculum/zh-2.js";
import * as third from "../apps/learning/curriculum/zh-3.js";
import {
  lessons as canonicalLessons,
  annotatedLessons,
  type ContentLesson,
} from "../apps/learning/content.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
import { signAssertion } from "../packages/runtime/security.js";

test("Chinese1 reading renditions preserve dialogue, demonstratives and completed negation", () => {
  for (const lesson of foundation.lessons) {
    assert.equal(
      lesson.unit!.readingTranslation.zh,
      lesson.text,
      `${lesson.id}: same-language reading is the original, not a synopsis`,
    );
    assert.equal(
      lesson.version,
      2,
      `${lesson.id}: publish the translation correction as a new revision`,
    );
  }
  const characters = foundation.lessons[1]!.unit!.readingTranslation;
  assert.match(characters.en!, /An:.*Teacher:/u);
  assert.match(characters.en!, /this character.*口.*that.*木/iu);
  assert.match(characters.vi!, /chữ này.*口.*chữ kia.*木/iu);
  const negation = foundation.lessons[6]!.unit!.readingTranslation;
  assert.match(negation.vi!, /hôm qua.*không đi/iu);
  assert.doesNotMatch(negation.vi!, /hôm qua.*chưa đi/iu);
  const weekend = foundation.lessons[9]!.unit!.readingTranslation;
  assert.doesNotMatch(weekend.en!, /skips school/iu);
});

test("Chinese2/3 renditions retain full dialogue, constraints, filenames and explicit responsibilities", () => {
  for (const lesson of [...second.lessons, ...third.lessons]) {
    assert.equal(lesson.unit!.readingTranslation.zh, lesson.text, lesson.id);
    assert.equal(lesson.version, 2, lesson.id);
  }
  assert.match(
    second.lessons[4]!.unit!.readingTranslation.en!,
    /do not (?:come|arrive) too early/iu,
  );
  assert.match(
    second.lessons[9]!.unit!.readingTranslation.en!,
    /can you bring (?:a |the )?map/iu,
  );
  assert.match(
    third.lessons[0]!.unit!.readingTranslation.en!,
    /wrote ‘河旁’ instead of ‘河边’/u,
  );
  assert.match(
    third.lessons[0]!.unit!.readingTranslation.vi!,
    /kiểm tra.*số.*(?:viết|bổ sung).*kết/iu,
  );
  assert.match(
    third.lessons[6]!.unit!.readingTranslation.en!,
    /Friday evening.*before (?:setting out|leaving)/iu,
  );
});

test("seed translation release upgrades untouched v1 once while preserving work, snapshots and admin edits", async () => {
  const db = await openDatabase({
    name: "foundation-rendition-release",
    postgresUrl: process.env.CORE_RENDITION_TEST_URL,
  });
  const secret = "foundation-rendition-release-test";
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  const initial =
    (foundation as typeof foundation & { initialLessons?: ContentLesson[] })
      .initialLessons ?? foundation.lessons;
  const original = initial[1]!;
  const additionalBases = [second, third].map(
    (band) =>
      (band as typeof band & { initialLessons?: ContentLesson[] })
        .initialLessons?.[0] ?? band.lessons[0]!,
  );
  const principal = {
    userId: randomUUID(),
    role: "learner" as const,
    sessionId: randomUUID(),
  };
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  try {
    await seedLegacyLearning(db, [
      ...initial,
      ...((second as typeof second & { initialLessons?: ContentLesson[] })
        .initialLessons ?? second.lessons),
      ...((third as typeof third & { initialLessons?: ContentLesson[] })
        .initialLessons ?? third.lessons),
    ]);
    const edited = {
      ...initial[2]!,
      version: 3,
      title: { ...initial[2]!.title, en: "Administrator edition" },
    };
    await db.query("UPDATE lessons SET version=3,content=$2 WHERE id=$1", [
      edited.id,
      JSON.stringify(edited),
    ]);
    await db.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content,actor) VALUES($1,3,$2,$3)",
      [edited.id, JSON.stringify(edited), randomUUID()],
    );
    const changedV1 = {
      ...initial[3]!,
      title: { ...initial[3]!.title, en: "Unrecognized old content" },
    };
    await db.query("UPDATE lessons SET content=$2 WHERE id=$1", [
      changedV1.id,
      JSON.stringify(changedV1),
    ]);
    await db.query(
      "UPDATE lesson_revisions SET content=$2 WHERE lesson_id=$1 AND version=1",
      [changedV1.id, JSON.stringify(changedV1)],
    );
    const reservedRevision = {
      ...initial[4]!,
      version: 2,
      title: { ...initial[4]!.title, en: "Existing administrator revision" },
    };
    await db.query(
      "INSERT INTO lesson_revisions(lesson_id,version,content,actor) VALUES($1,2,$2,$3)",
      [reservedRevision.id, JSON.stringify(reservedRevision), randomUUID()],
    );
    app = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
    });
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "zh-1", goals: [] },
    });
    await db.query(
      "UPDATE enrollments SET placement_level=1,completed_lessons=$2 WHERE user_id=$1 AND course_id='zh-1'",
      [principal.userId, JSON.stringify(["zh-1-01"])],
    );
    const task = original.unit!.tasks.find((t) => t.kind === "writing")!;
    const saved = await app.inject({
      method: "POST",
      url: "/v1/work",
      headers,
      payload: {
        requestId: randomUUID(),
        lessonId: original.id,
        lessonVersion: 1,
        taskId: task.id,
        text: task.model,
        expectedRevision: 0,
        action: "save",
        checks: [],
      },
    });
    assert.equal(saved.statusCode, 200, saved.body);
    const work = saved.json().data;
    const issued = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: original.id, mode: "exam" },
    });
    assert.equal(issued.statusCode, 201, issued.body);
    const attempt = issued.json().data;
    const snapshotBefore = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM learning_attempts WHERE id=$1",
        [attempt.id],
      )
    ).rows[0]!.content;
    await Promise.all([
      createLearningRepository(db),
      createLearningRepository(db),
    ]);
    const pinned = (
      await app.inject({ url: `/v1/lessons/${original.id}`, headers })
    ).json().data;
    assert.equal(
      pinned.version,
      original.version,
      "A saved enrollment must retain its published snapshot",
    );
    const current = (
      await db.query<{ content: ContentLesson }>(
        "SELECT content FROM lessons WHERE id=$1",
        [original.id],
      )
    ).rows[0]!.content;
    assert.equal(
      current.version,
      canonicalLessons.find((lesson) => lesson.id === original.id)!.version,
      "Existing installations must receive the correction, not only fresh databases",
    );
    assert.ok(current.unit);
    assert.equal(current.unit.readingTranslation.zh, current.text);
    const reservedCurrent = await db.query<{ content: ContentLesson }>(
      "SELECT content FROM lessons WHERE id=$1",
      [reservedRevision.id],
    );
    assert.deepEqual(
      reservedCurrent.rows[0]!.content,
      initial[4]!,
      "An existing higher revision must preserve the current source rather than abort service startup",
    );
    const reservedHistory = await db.query<{ content: ContentLesson }>(
      "SELECT content FROM lesson_revisions WHERE lesson_id=$1 AND version=2",
      [reservedRevision.id],
    );
    assert.deepEqual(reservedHistory.rows[0]!.content, reservedRevision);
    for (const before of additionalBases) {
      const released = (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM lessons WHERE id=$1",
          [before.id],
        )
      ).rows[0]!.content;
      assert.equal(
        released.version,
        canonicalLessons.find((lesson) => lesson.id === before.id)!.version,
        `${before.id}: all declared foundation releases upgrade old installations`,
      );
      assert.ok(released.unit);
      assert.equal(released.unit.readingTranslation.zh, before.text);
      const retained = await db.query<{ content: ContentLesson }>(
        "SELECT content FROM lesson_revisions WHERE lesson_id=$1 AND version=1",
        [before.id],
      );
      assert.deepEqual(retained.rows[0]!.content, before);
    }
    const revisions = (
      await db.query<{ version: number; content: ContentLesson }>(
        "SELECT version,content FROM lesson_revisions WHERE lesson_id=$1 ORDER BY version",
        [original.id],
      )
    ).rows;
    assert.deepEqual(
      revisions.map((r) => r.version),
      [1, 2, 3, 4, 5],
    );
    assert.deepEqual(revisions[0]!.content, original);
    assert.deepEqual(revisions[1]!.content, foundation.lessons[1]!);
    assert.deepEqual(
      revisions[3]!.content,
      annotatedLessons.find((lesson) => lesson.id === original.id),
    );
    assert.deepEqual(
      revisions[4]!.content,
      canonicalLessons.find((lesson) => lesson.id === original.id),
    );
    const history = (
      await app.inject({ url: `/v1/work?lessonId=${original.id}`, headers })
    ).json().data;
    assert.equal(history[0].id, work.id);
    assert.equal(history[0].lessonVersion, 1);
    assert.equal(history[0].text, task.model);
    assert.deepEqual(
      (
        await db.query<{ completed_lessons: string[] }>(
          "SELECT completed_lessons FROM enrollments WHERE user_id=$1 AND course_id='zh-1'",
          [principal.userId],
        )
      ).rows[0]!.completed_lessons,
      ["zh-1-01"],
    );
    assert.deepEqual(
      (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM lessons WHERE id=$1",
          [edited.id],
        )
      ).rows[0]!.content,
      edited,
    );
    assert.deepEqual(
      (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM lessons WHERE id=$1",
          [changedV1.id],
        )
      ).rows[0]!.content,
      changedV1,
    );
    assert.deepEqual(
      (
        await db.query<{ content: ContentLesson }>(
          "SELECT content FROM learning_attempts WHERE id=$1",
          [attempt.id],
        )
      ).rows[0]!.content,
      snapshotBefore,
    );
    const submitted = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/submit`,
      headers,
      payload: {
        answers: Object.fromEntries(
          original.questions.map((q) => [q.id, q.answer]),
        ),
      },
    });
    assert.equal(submitted.statusCode, 200, submitted.body);
    assert.equal(submitted.json().data.score, 100);
  } finally {
    await app?.close();
    await db.close();
  }
});
