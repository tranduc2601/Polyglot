import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import {
  courses,
  lessons,
  zeroStartCourses,
  allCourses,
  vietnameseCourses,
  vietnameseLessons,
} from "../apps/learning/content.js";
import { isZeroStartCourse } from "../apps/learning/course-access.js";
import { starterArenaWords } from "../apps/web/src/game-engine.js";

test("Vietnamese A0 course installs cleanly on zero-start boot without mutating canonical counts", async () => {
  assert.equal(courses.length, 17);
  assert.equal(lessons.length, 340);
  assert.equal(zeroStartCourses.length, 2);
  assert.equal(allCourses.length, 19);
  assert.equal(vietnameseCourses.length, 1);
  assert.equal(vietnameseLessons.length, 10);
  assert.equal(isZeroStartCourse("vi-a0-survival"), true);

  const db = await openDatabase({ name: "vi-a0-course-test" });
  const secret = "vi-a0-course-secret-32characters!!";
  const learnerId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: learnerId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: Awaited<ReturnType<typeof createLearningApp>> | undefined;
  try {
    app = await createLearningApp({
      db,
      secret,
      authorize: async (p) => p,
      courseCheckpoints: { enabled: true },
      zeroStart: { enabled: true },
    });

    const catalogRes = await app.inject({ method: "GET", url: "/v1/courses" });
    assert.equal(catalogRes.statusCode, 200);
    const catalogIds = catalogRes.json().data.map((c: { id: string }) => c.id);
    assert.ok(catalogIds.includes("vi-a0-survival"));

    const courseRes = await app.inject({
      method: "GET",
      url: "/v1/courses/vi-a0-survival",
      headers,
    });
    assert.equal(courseRes.statusCode, 200);
    assert.equal(courseRes.json().data.language, "vi");
    assert.equal(courseRes.json().data.access.state, "granted");
    assert.equal(courseRes.json().data.access.entryAssessmentRequired, false);
    assert.equal(courseRes.json().data.lessons.length, 10);

    const enrollRes = await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "vi-a0-survival", goals: [] },
    });
    assert.equal(enrollRes.statusCode, 201);

    const attemptRes = await app.inject({
      method: "POST",
      url: "/v1/attempts",
      headers,
      payload: { lessonId: "vi-a0-01", mode: "practice" },
    });
    assert.ok(attemptRes.statusCode === 200 || attemptRes.statusCode === 201);
  } finally {
    await app?.close();
    await db.close();
  }
});

test("Vocabulary Arena provides Vietnamese starter words across all UI locales", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const words = starterArenaWords("vi", locale);
    assert.equal(words.length, 8);
    assert.ok(words.every((w) => w.language === "vi" && w.term.length > 0 && w.meaning.length > 0));
  }
});

test("UI contracts: persistent spatial-control-pill, header selects, and Arena start gate", () => {
  const root = process.cwd();
  const dockTsx = readFileSync(resolve(root, "apps/web/src/spatial-dock.tsx"), "utf8");
  const mainTsx = readFileSync(resolve(root, "apps/web/src/main.tsx"), "utf8");
  const spatialWorldTsx = readFileSync(resolve(root, "apps/web/src/spatial-world.tsx"), "utf8");
  const workshopTsx = readFileSync(resolve(root, "apps/web/src/workshop.tsx"), "utf8");

  assert.ok(dockTsx.includes('data-testid="spatial-control-pill"'));
  assert.equal(dockTsx.includes("isSubRoute"), false);

  assert.equal(mainTsx.includes("cinematic-topbar-routes"), false);
  assert.ok(mainTsx.includes('data-testid="learning-language-select"'));
  assert.ok(mainTsx.includes('aria-label="Ngôn ngữ giao diện"'));

  assert.ok(spatialWorldTsx.includes('data-testid="learning-language-select"'));
  assert.equal(spatialWorldTsx.includes("spatial-country-pills"), false);

  assert.ok(workshopTsx.includes('data-testid="arena-start-btn"'));
  assert.ok(workshopTsx.includes('data-testid="arena-start-screen"'));
});
