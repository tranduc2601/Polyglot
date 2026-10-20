import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";
import { lessons } from "../apps/learning/content.js";
import { signAssertion } from "../packages/runtime/security.js";

test("curriculum HTTP: editors inspect versions and save provenance; only administrators publish or rollback validated releases", async () => {
  const db = await openDatabase({ name: "curriculum-publication-http" }),
    secret = "curriculum-http-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });
  const principal = {
    userId: randomUUID(),
    role: "admin" as const,
    sessionId: randomUUID(),
  };
  const headers = (role: "learner" | "editor" | "admin") => ({
    authorization: `Bearer ${signAssertion({ ...principal, role }, secret)}`,
  });
  const source = lessons.filter((l) => l.courseId === "en-a1");
  const command = {
    requestId: randomUUID(),
    expectedHeadRevision: 1,
    requiredLessonIds: source.map((l) => l.id),
    optionalLessonIds: [],
    lessonVersions: Object.fromEntries(source.map((l) => [l.id, l.version])),
    frameworkRef: {
      examFamily: "CEFR",
      version: "2020",
      sourceUrl:
        "https://www.coe.int/en/web/common-european-framework-reference-languages",
      targetBand: "A1",
    },
    blueprintRef: "fixture-blueprint-1",
  };
  try {
    for (const role of ["learner", "editor"] as const) {
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/admin/courses/en-a1/releases",
            headers: headers(role),
            payload: command,
          })
        ).statusCode,
        403,
      );
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/admin/courses/en-a1/releases/rollback",
            headers: headers(role),
            payload: {
              requestId: randomUUID(),
              expectedHeadRevision: 1,
              releaseId: randomUUID(),
            },
          })
        ).statusCode,
        403,
      );
    }
    const incomplete = await app.inject({
      method: "POST",
      url: "/v1/admin/courses/en-a1/releases",
      headers: headers("admin"),
      payload: {
        ...command,
        requiredLessonIds: command.requiredLessonIds.slice(0, 19),
      },
    });
    assert.equal(incomplete.statusCode, 409);
    assert.equal(incomplete.json().error.code, "CURRICULUM_INCOMPLETE");
    const history = await app.inject({
      url: "/v1/admin/courses/en-a1/releases",
      headers: headers("editor"),
    });
    assert.equal(history.statusCode, 200);
    assert.equal(history.json().data.headRevision, 1);
    assert.equal(history.json().data.releases.length, 1);
    assert.equal(history.json().data.draftLessons.length, source.length);
    assert.equal(
      (
        await app.inject({
          url: "/v1/admin/courses/en-a1/releases",
          headers: headers("learner"),
        })
      ).statusCode,
      403,
    );
    const first = source[0]!;
    const saved = await app.inject({
      method: "PUT",
      url: `/v1/admin/lessons/${first.id}`,
      headers: headers("editor"),
      payload: {
        expectedVersion: first.version,
        lesson: {
          ...first,
          provenance: {
            kind: "AI-SYNTHESIZED",
            revision: "fixture-1",
            reviewedLocales: ["vi", "en", "zh"],
          },
        },
      },
    });
    assert.equal(saved.statusCode, 200);
    assert.equal(
      (await app.inject({ url: `/v1/lessons/${first.id}` })).json().data
        .version,
      first.version,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/v1/admin/courses/en-a1/releases",
          headers: headers("admin"),
          payload: { ...command, skipAudio: true },
        })
      ).statusCode,
      400,
    );
  } finally {
    await app.close();
    await db.close();
  }
});
