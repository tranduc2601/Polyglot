import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { recordedCurriculum } from "./fixtures/recorded-curriculum.js";

test("language publication: a registered catalog code stays private until readiness and a sealed twenty-lesson release agree", async () => {
  const db = await openDatabase({ name: "language-publication" });
  const secret = "fixture-language-publication";
  const principals = Object.fromEntries(
    (["learner", "editor", "admin"] as const).map(role => [role, {
      userId: randomUUID(), sessionId: randomUUID(), role,
    }]),
  ) as Record<"learner" | "editor" | "admin", Principal>;
  const app = await createLearningApp({
    db, secret, authorize: async p => p,
    courseCheckpoints: { enabled: false }, examObservations: { enabled: false },
  });
  const call = (method: "GET" | "POST" | "PUT", url: string, payload?: object,
    role: keyof typeof principals = "admin") => app.inject({
      method, url, payload,
      headers: { authorization: "Bearer " + signAssertion(principals[role], secret) },
    });
  const state = async () => ({
    language: (await db.query<{ state: string }>("SELECT state FROM languages WHERE code='qa'")).rows[0]?.state,
    audit: (await db.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM content_audit WHERE action='language.publish' AND resource='qa'",
    )).rows[0]!.count,
  });
  const publicCourse = () => app.inject({ url: "/v1/courses/qa-language-course" });
  try {
    const denied = await call("POST", "/v1/admin/languages", { code: "qa", name: "Fixture catalog" }, "learner");
    assert.equal(denied.statusCode, 403);
    assert.equal((await call("POST", "/v1/admin/languages", { code: "qa", name: "Fixture catalog" }, "editor")).statusCode, 201);
    assert.equal((await call("POST", "/v1/admin/languages", { code: "qa", name: "Duplicate" })).statusCode, 409);
    assert.deepEqual(await state(), { language: "draft", audit: "0" });
    const { course: recordedCourse, units } = recordedCurriculum("qa-language");
    const course = { ...recordedCourse, language: "qa" };
    assert.equal((await call("POST", "/v1/admin/courses", course, "editor")).statusCode, 201);
    const publish = () => call("POST", "/v1/admin/languages/qa/publish", {});
    assert.equal((await publish()).json().error.code, "LANGUAGE_INCOMPLETE");
    for (const lesson of units) {
      const response = await call("PUT", "/v1/admin/lessons/" + lesson.id,
        { expectedVersion: 0, lesson }, "editor");
      assert.equal(response.statusCode, 200, response.body);
    }
    const readiness = {
      curriculum: true, translations: true, audio: true, assessment: true,
      evidence: "Structural test fixture only; existing English media is not a new language or accent certification.",
    };
    assert.equal((await call("PUT", "/v1/admin/languages/qa/readiness", readiness, "editor")).statusCode, 403);
    assert.equal((await call("PUT", "/v1/admin/languages/qa/readiness", readiness)).statusCode, 200);
    const missingRelease = await publish();
    assert.equal(missingRelease.statusCode, 409);
    assert.equal(missingRelease.json().error.code, "CURRICULUM_RELEASE_REQUIRED");
    assert.deepEqual(await state(), { language: "draft", audit: "0" });
    assert.equal((await publicCourse()).statusCode, 404);
    const command = {
      requestId: randomUUID(), expectedHeadRevision: 0,
      requiredLessonIds: units.map(lesson => lesson.id), optionalLessonIds: [],
      lessonVersions: Object.fromEntries(units.map(lesson => [lesson.id, 1])),
      frameworkRef: { examFamily: "custom", version: "fixture-1",
        sourceUrl: "https://example.invalid/fixture-only",
        targetBand: "No linguistic proficiency claim" },
      blueprintRef: "fixture-only-blueprint",
    };
    const release = await call("POST", "/v1/admin/courses/" + course.id + "/releases", command);
    assert.equal(release.statusCode, 201, release.body);
    assert.equal(release.json().data.headRevision, 1);
    assert.equal(release.json().data.release.requiredLessonIds.length, 20);
    assert.equal(release.json().data.release.validationPolicy, "curriculum-v1");
    const releaseId = release.json().data.release.id;
    assert.equal((await publicCourse()).statusCode, 404,
      "a sealed course must not bypass its draft language");
    assert.deepEqual((await app.inject({ url: "/v1/courses" })).json().data, []);
    assert.equal((await call("PUT", "/v1/admin/languages/qa/readiness",
      { ...readiness, audio: false })).statusCode, 200);
    const incomplete = await publish();
    assert.equal(incomplete.statusCode, 409);
    assert.equal(incomplete.json().error.code, "LANGUAGE_INCOMPLETE");
    assert.deepEqual(await state(), { language: "draft", audit: "0" });
    assert.equal((await publicCourse()).statusCode, 404);
    assert.equal((await call("POST", "/v1/admin/languages/qa/publish", {}, "editor")).statusCode, 403);
    assert.equal((await call("PUT", "/v1/admin/languages/qa/readiness", readiness)).statusCode, 200);
    const published = await publish();
    assert.equal(published.statusCode, 200, published.body);
    assert.deepEqual(published.json().data, { code: "qa", state: "published" });
    assert.deepEqual(await state(), { language: "published", audit: "1" });
    const visible = await publicCourse();
    assert.equal(visible.statusCode, 200, visible.body);
    assert.equal(visible.json().data.language, "qa");
    assert.equal(visible.json().data.releaseId, releaseId);
    assert.equal(visible.json().data.release.revision, 1);
    assert.equal(visible.json().data.lessons.length, 20);
    assert.equal((await app.inject({ url: "/v1/courses" })).json().data.length, 1);
    assert.equal((await call("GET", "/v1/admin/languages", undefined, "learner")).statusCode, 403);
    const registry = await call("GET", "/v1/admin/languages", undefined, "editor");
    assert.equal(registry.statusCode, 200);
    assert.equal(registry.json().data.filter((row: { code: string }) => row.code === "qa").length, 1);
  } finally {
    await app.close();
    await db.close();
  }
});
