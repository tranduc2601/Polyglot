import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { randomUUID } from "node:crypto";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";
import type { Attempt, Course, Locale } from "../packages/contracts/index.js";

(globalThis as unknown as { React: typeof React }).React = React;

function makeAppContext(locale: Locale) {
  return {
    locale,
    t: (key: string) => String(key),
    user: {
      id: "u-placement-zh-test",
      email: "learner@polyglot.local",
      name: "Learner",
      role: "learner" as const,
      uiLocale: locale,
      themeMode: "dark" as const,
      presentationMode: "basic" as const,
      timezone: "Asia/Ho_Chi_Minh",
      ageAssurance: "verified" as const,
      dateOfBirth: "2000-01-01",
    },
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 0,
    setExamMode: () => {},
    studyFocus: false,
    setStudyFocus: () => {},
  };
}

test("PLACEMENT-ZH-01: LessonPage does not dereference undefined audioLocale on Course payloads from #placement/:courseId", async () => {
  const lessonSource = fs.readFileSync(
    path.join(process.cwd(), "apps", "web", "src", "lesson.tsx"),
    "utf8",
  );
  assert.equal(
    /state\.data\?\.audioLocale\.startsWith/.test(lessonSource),
    false,
    "lesson.tsx must not call .startsWith directly on optional state.data?.audioLocale",
  );

  const mod = (await import(
    new URL("../apps/web/src/lesson.tsx", import.meta.url).href
  )) as Record<string, unknown>;
  assert.equal(
    typeof mod.resolveLessonTargetLang,
    "function",
    "lesson.tsx must export resolveLessonTargetLang",
  );
  const resolveLessonTargetLang = mod.resolveLessonTargetLang as (
    data: { audioLocale?: string; language?: string } | null | undefined,
    courseId?: string,
  ) => "en" | "zh" | "vi";

  const db = await openDatabase({ name: `placement-zh-course-${randomUUID()}` });
  const secret = "placement-zh-render-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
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
    for (const courseId of ["zh-1", "en-a1"] as const) {
      await publishFixtureCurriculum(
        db,
        courseId,
        lessons.filter((l) => l.courseId === courseId),
      );
      const res = await app.inject({
        method: "GET",
        url: `/v1/courses/${courseId}`,
        headers,
      });
      assert.equal(res.statusCode, 200);
      const course = res.json().data as Course & { audioLocale?: string };
      assert.equal(course.audioLocale, undefined);
      assert.equal(
        resolveLessonTargetLang(course, courseId),
        courseId.startsWith("zh") ? "zh" : "en",
      );
    }
  } finally {
    await app.close();
    await db.close();
  }
});

test("PLACEMENT-ZH-02: real zh-1 and en-a1 placement preparation + AssessmentWorkspace render cleanly across vi/en/zh", async () => {
  const { AppContext } = (await import(
    new URL("../apps/web/src/context.tsx", import.meta.url).href
  )) as { AppContext: React.Context<unknown> };
  const { AssessmentWorkspace } = (await import(
    new URL("../apps/web/src/assessment-workspace.tsx", import.meta.url).href
  )) as { AssessmentWorkspace: React.ComponentType<Record<string, unknown>> };
  const { LessonPage } = (await import(
    new URL("../apps/web/src/lesson.tsx", import.meta.url).href
  )) as { LessonPage: React.ComponentType<Record<string, unknown>> };

  const db = await openDatabase({ name: `placement-zh-render-${randomUUID()}` });
  const secret = "placement-zh-render-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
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
    for (const courseId of ["zh-1", "en-a1"] as const) {
      await publishFixtureCurriculum(
        db,
        courseId,
        lessons.filter((l) => l.courseId === courseId),
      );
      const enrollRes = await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId, goals: [] },
      });
      assert.ok(enrollRes.statusCode === 200 || enrollRes.statusCode === 201);

      const prepRes = await app.inject({
        method: "GET",
        url: `/v1/courses/${courseId}/placement/preparation`,
        headers,
      });
      assert.equal(prepRes.statusCode, 200);
      const prepData = prepRes.json().data as { preview: { id: string } };
      assert.ok(prepData.preview?.id);

      const attemptRes = await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId, previewId: prepData.preview.id },
      });
      assert.equal(attemptRes.statusCode, 201);
      const attempt = attemptRes.json().data as Attempt;
      assert.ok(attempt.questions.length > 0);

      for (const locale of ["vi", "en", "zh"] as const) {
        const ctx = makeAppContext(locale);
        const pageHtml = renderToStaticMarkup(
          React.createElement(
            AppContext.Provider,
            { value: ctx },
            React.createElement(LessonPage, { courseId }),
          ),
        );
        assert.equal(typeof pageHtml, "string");

        const workspaceHtml = renderToStaticMarkup(
          React.createElement(
            AppContext.Provider,
            { value: ctx },
            React.createElement(AssessmentWorkspace, {
              attempt,
              targetLanguage: courseId.startsWith("zh") ? "zh" : "en",
              draftKey: `test:${courseId}:${locale}`,
              onSubmit: async () => {},
              onCancel: async () => {},
            }),
          ),
        );
        assert.ok(workspaceHtml.includes("assessment-workspace"));
        assert.ok(workspaceHtml.includes("four-skills-stepper-bar"));
      }
    }
  } finally {
    await app.close();
    await db.close();
  }
});
