import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { recordedCurriculum } from "./fixtures/recorded-curriculum.js";
import { signAssertion } from "../packages/runtime/security.js";

test("curriculum preflight gives editors actionable content/media issues without publishing or consuming command IDs", async () => {
  const db = await openDatabase({ name: "curriculum-preflight" });
  const secret = "curriculum-preflight-secret";
  const repo = await createLearningRepository(db);
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const admin = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "admin" as const,
  };
  const headers = (role: "admin" | "editor" | "learner") => ({
    authorization: `Bearer ${signAssertion({ ...admin, role }, secret)}`,
  });
  const { course, units } = recordedCurriculum("qa-preflight");
  const command = {
    requestId: randomUUID(),
    expectedHeadRevision: 0,
    requiredLessonIds: units.map((u) => u.id),
    optionalLessonIds: [],
    lessonVersions: Object.fromEntries(units.map((u) => [u.id, 1])),
    frameworkRef: {
      examFamily: "custom",
      version: "2026-1",
      sourceUrl:
        "https://www.coe.int/en/web/common-european-framework-reference-languages",
      targetBand: "Practice",
    },
    blueprintRef: "preflight-2026-1",
  };
  const check = (role = "editor", body = command) =>
    app.inject({
      method: "POST",
      url: `/v1/admin/courses/${course.id}/releases/validate`,
      headers: headers(role as "editor"),
      payload: body,
    });
  try {
    await repo.addCourse(admin, course);
    for (const unit of units) await repo.saveLesson(admin, unit.id, 0, unit);
    assert.equal((await check("learner")).statusCode, 403);
    assert.equal(
      (await check("editor", { ...command, extra: true } as any)).statusCode,
      400,
    );
    const incomplete = await check("editor", {
      ...command,
      requiredLessonIds: command.requiredLessonIds.slice(0, 19),
    });
    assert.equal(incomplete.statusCode, 200);
    assert.equal(incomplete.json().data.valid, false);
    assert.ok(
      incomplete
        .json()
        .data.issues.some((i: any) => i.code === "REQUIRED_LESSON_COUNT"),
    );
    const first = units[0]!;
    await repo.saveLesson(admin, first.id, 1, {
      ...first,
      text: "This original sentence has no published audio recording yet.",
    });
    command.lessonVersions[first.id] = 2;
    const missingAudio = await check();
    assert.equal(missingAudio.statusCode, 200);
    assert.ok(
      missingAudio
        .json()
        .data.issues.some(
          (i: any) => i.code === "AUDIO_NOT_READY" && i.lessonId === first.id,
        ),
    );
    await repo.saveLesson(admin, first.id, 2, first);
    command.lessonVersions[first.id] = 3;
    const good = await check();
    assert.equal(good.statusCode, 200);
    assert.equal(good.json().data.valid, true);
    assert.deepEqual(good.json().data.issues, []);
    assert.match(good.json().data.audioManifestSha256, /^[a-f0-9]{64}$/);
    assert.equal((await repo.curriculumReleases(course.id)).releases.length, 0);
    assert.equal(
      (
        await db.query(
          "SELECT * FROM curriculum_publication_commands WHERE actor=$1",
          [admin.userId],
        )
      ).rows.length,
      0,
    );
    const result = await repo.publishCurriculumRelease(
      admin,
      course.id,
      command as any,
    );
    assert.equal(result.headRevision, 1);
    assert.equal((await check()).statusCode, 409);
    assert.equal((await repo.curriculumReleases(course.id)).releases.length, 1);
  } finally {
    await app.close();
    await db.close();
  }
});
