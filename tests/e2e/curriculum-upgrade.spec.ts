import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, mkdir } from "node:fs/promises";
import { openDatabase } from "../../packages/runtime/database.js";
import { recordedCurriculum } from "../fixtures/recorded-curriculum.js";
import { lessons } from "../../apps/learning/content.js";
import type { PublishCurriculumRelease } from "../../packages/contracts/curriculum-release.js";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires owned native QA services");
test("a learner previews a real curriculum upgrade, keeps prior history and retries a lost acknowledgement once", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  const origin = new URL(process.env.E2E_BASE_URL!).origin,
    headers = { origin };
  const env = JSON.parse(await readFile(".data/core-qa-env.json", "utf8"));
  const identityUrl = new URL(env.IDENTITY_DATABASE_URL),
    learningUrl = new URL(env.LEARNING_DATABASE_URL);
  for (const [url, name] of [
    [identityUrl, "identity"],
    [learningUrl, "learning"],
  ] as const) {
    expect(url.hostname).toBe("127.0.0.1");
    expect(url.port).toBe("5449");
    expect(url.pathname).toBe(`/coreqa_${name}_6e5f768403`);
  }
  const identity = await openDatabase({
    name: "p07-native-role",
    postgresUrl: identityUrl.toString(),
  });
  const learning = await openDatabase({
    name: "p07-native-course",
    postgresUrl: learningUrl.toString(),
  });
  const adminContext = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL,
  });
  const admin = await adminContext.newPage();
  admin.setDefaultTimeout(10000);
  page.setDefaultTimeout(10000);
  const tag = randomUUID().replaceAll("-", "").slice(0, 12),
    prefix = "qa-curriculum-" + tag;
  const { course, units } = recordedCurriculum(prefix);
  course.title = {
    vi: "Giao tiếp theo tình huống",
    en: "Communication in context",
    zh: "情境交流",
  };
  course.level = "Practice";
  let adminId: string | undefined, adminEmail: string | undefined;
  const learnerEmail = `curriculum-learner-${tag}@example.invalid`;
  const credentials = {
    password: "native-curriculum-password",
    dateOfBirth: "2000-01-01",
    uiLocale: "en",
  };
  try {
    const learner = await page.request.post("/api/v1/auth/register", {
      headers,
      data: { ...credentials, email: learnerEmail, name: "Minh" },
    });
    expect(learner.status()).toBe(201);
    const learnerId = (await learner.json()).data.user.id;
    adminEmail = `curriculum-editor-${tag}@example.invalid`;
    const teacher = await admin.request.post("/api/v1/auth/register", {
      headers,
      data: { ...credentials, email: adminEmail, name: "Lan" },
    });
    expect(teacher.status()).toBe(201);
    adminId = (await teacher.json()).data.user.id;
    expect(
      (
        await identity.query(
          "UPDATE users SET role='admin' WHERE id=$1 AND email=$2 AND role='learner' RETURNING id",
          [adminId, adminEmail],
        )
      ).rowCount,
    ).toBe(1);
    expect(
      (
        await admin.request.post("/api/v1/admin/courses", {
          headers,
          data: course,
        })
      ).status(),
    ).toBe(201);
    for (const unit of units) {
      const saved = await admin.request.put(
        `/api/v1/admin/lessons/${unit.id}`,
        { headers, data: { expectedVersion: 0, lesson: unit } },
      );
      expect(saved.status(), await saved.text()).toBe(200);
    }
    const base: PublishCurriculumRelease = {
      requestId: randomUUID(),
      expectedHeadRevision: 0,
      requiredLessonIds: units.map((l) => l.id),
      optionalLessonIds: [],
      lessonVersions: Object.fromEntries(units.map((l) => [l.id, 1])),
      frameworkRef: {
        examFamily: "custom",
        version: "2026-1",
        sourceUrl:
          "https://www.coe.int/en/web/common-european-framework-reference-languages",
        targetBand: "Practice",
      },
      blueprintRef: "communication-2026-1",
    };
    const missingPhonetics = structuredClone(units[0]!);
    missingPhonetics.id = `${prefix}-missing-phonetics`;
    missingPhonetics.position = 21;
    missingPhonetics.title = {
      vi: "Bản nháp thiếu phiên âm",
      en: "Draft without phonetics",
      zh: "缺少注音的草稿",
    };
    missingPhonetics.questions.forEach((q, i) => {
      q.id = `${missingPhonetics.id}-q${i + 1}`;
    });
    delete missingPhonetics.unit!.pronunciation[0]!.annotations;
    const incompleteDraft = await admin.request.put(
      `/api/v1/admin/lessons/${missingPhonetics.id}`,
      { headers, data: { expectedVersion: 0, lesson: missingPhonetics } },
    );
    expect(incompleteDraft.status(), await incompleteDraft.text()).toBe(200);
    const incompleteCheck = await admin.request.post(
      `/api/v1/admin/courses/${course.id}/releases/validate`,
      {
        headers,
        data: {
          ...base,
          requiredLessonIds: [
            missingPhonetics.id,
            ...base.requiredLessonIds.slice(1),
          ],
          lessonVersions: { ...base.lessonVersions, [missingPhonetics.id]: 1 },
        },
      },
    );
    expect(incompleteCheck.status(), await incompleteCheck.text()).toBe(200);
    expect((await incompleteCheck.json()).data.issues).toContainEqual({
      code: "INVALID_PHONETIC_ANNOTATION",
      lessonId: missingPhonetics.id,
    });
    await admin.goto("/#admin");
    const releaseTab = admin.getByRole("button", {
      name: "Curriculum releases",
      exact: true,
    });
    await expect(releaseTab).toBeVisible({ timeout: 10000 });
    await releaseTab.click();
    const releasePanel = admin.getByRole("region", {
      name: "Curriculum releases",
      exact: true,
    });
    await releasePanel
      .getByLabel("Course", { exact: true })
      .selectOption(course.id);
    await releasePanel
      .getByLabel("Framework", { exact: true })
      .selectOption("custom");
    await releasePanel
      .getByLabel("Framework version", { exact: true })
      .fill(base.frameworkRef.version);
    await releasePanel
      .getByLabel("Source URL", { exact: true })
      .fill(base.frameworkRef.sourceUrl);
    await releasePanel
      .getByLabel("Target band", { exact: true })
      .fill(base.frameworkRef.targetBand);
    await releasePanel
      .getByLabel("Blueprint reference", { exact: true })
      .fill(base.blueprintRef);
    await releasePanel
      .getByLabel("Draft without phonetics", { exact: true })
      .selectOption("excluded");
    await releasePanel
      .locator(".curriculum-selection select")
      .first()
      .selectOption("optional");
    await releasePanel
      .getByRole("button", { name: "Check curriculum", exact: true })
      .click();
    await expect(releasePanel.getByRole("alert")).toContainText(
      "At least 20 required lessons are needed.",
    );
    await expect(
      releasePanel.getByRole("button", {
        name: "Publish curriculum",
        exact: true,
      }),
    ).toBeDisabled();
    await releasePanel
      .locator(".curriculum-selection select")
      .first()
      .selectOption("required");
    await releasePanel
      .getByRole("button", { name: "Check curriculum", exact: true })
      .click();
    await expect(releasePanel.getByRole("status")).toHaveText(
      "Curriculum is ready to publish",
    );
    const publicationBodies: unknown[] = [];
    await admin.route(
      `**/api/v1/admin/courses/${course.id}/releases`,
      async (route) => {
        if (route.request().method() !== "POST") return route.continue();
        publicationBodies.push(route.request().postDataJSON());
        if (publicationBodies.length === 1) {
          const response = await route.fetch();
          expect(response.status()).toBe(201);
          await route.abort("failed");
        } else await route.continue();
      },
    );
    await releasePanel
      .getByRole("button", { name: "Publish curriculum", exact: true })
      .click();
    await expect(releasePanel.getByRole("alert")).toBeVisible();
    await releasePanel
      .getByRole("button", { name: "Publish curriculum", exact: true })
      .click();
    await expect(
      releasePanel
        .getByRole("status")
        .filter({ hasText: /^Curriculum published$/ }),
    ).toBeVisible();
    expect(publicationBodies).toHaveLength(2);
    expect(publicationBodies[1]).toEqual(publicationBodies[0]);
    await admin.unroute(`**/api/v1/admin/courses/${course.id}/releases`);
    const firstHistory = (
      await (
        await admin.request.get(`/api/v1/admin/courses/${course.id}/releases`)
      ).json()
    ).data;
    expect(firstHistory.releases).toHaveLength(1);
    const a = {
      release: firstHistory.releases[0],
      headRevision: firstHistory.headRevision,
    };
    const joined = await page.request.post("/api/v1/enrollments", {
      headers,
      data: { courseId: course.id, goals: ["conversation"] },
    });
    expect(joined.status()).toBe(201);
    const enrollment = (await joined.json()).data;
    expect(
      (
        await learning.query(
          "UPDATE enrollments SET placement_level=1 WHERE id=$1 AND user_id=$2 AND course_id=$3 RETURNING id",
          [enrollment.id, learnerId, course.id],
        )
      ).rowCount,
    ).toBe(1);
    const first = units[0]!,
      last = units.at(-1)!;
    for (const unit of [first, last]) {
      const attempt = await page.request.post("/api/v1/attempts", {
        headers,
        data: { lessonId: unit.id, mode: "practice" },
      });
      expect(attempt.status()).toBe(201);
      const grade = await page.request.post(
        `/api/v1/attempts/${(await attempt.json()).data.id}/submit`,
        {
          headers,
          data: {
            answers: Object.fromEntries(
              unit.questions.map((q) => [q.id, q.answer]),
            ),
          },
        },
      );
      expect(grade.status()).toBe(200);
      expect((await grade.json()).data.score).toBe(100);
    }
    expect(
      (
        await admin.request.put(`/api/v1/admin/lessons/${first.id}`, {
          headers,
          data: {
            expectedVersion: 1,
            lesson: {
              ...first,
              unit: {
                ...first.unit!,
                objectives: [
                  ...first.unit!.objectives,
                  {
                    vi: "Mục tiêu giao tiếp được mở rộng.",
                    en: "Use an additional communication objective.",
                    zh: "运用新增的交流目标。",
                  },
                ],
              },
            },
          },
        })
      ).status(),
    ).toBe(200);
    expect(
      (
        await admin.request.put(`/api/v1/admin/lessons/${last.id}`, {
          headers,
          data: {
            expectedVersion: 1,
            lesson: {
              ...last,
              provenance: {
                kind: "original",
                revision: "communication-2026-2",
                reviewedLocales: ["vi", "en", "zh"],
              },
            },
          },
        })
      ).status(),
    ).toBe(200);
    const added = {
      ...structuredClone(lessons.find((l) => l.id === "en-b1-06")!),
      id: prefix + "-new",
      courseId: course.id,
      position: 21,
      provenance: {
        kind: "original",
        revision: "communication-2026-2",
        reviewedLocales: ["vi", "en", "zh"],
      },
    };
    expect(
      (
        await admin.request.put(`/api/v1/admin/lessons/${added.id}`, {
          headers,
          data: { expectedVersion: 0, lesson: added },
        })
      ).status(),
    ).toBe(200);
    const optional = {
      ...structuredClone(lessons.find((l) => l.id === "en-b1-07")!),
      id: prefix + "-optional",
      courseId: course.id,
      position: 22,
      provenance: {
        kind: "original",
        revision: "communication-2026-2",
        reviewedLocales: ["vi", "en", "zh"],
      },
    };
    expect(
      (
        await admin.request.put(`/api/v1/admin/lessons/${optional.id}`, {
          headers,
          data: { expectedVersion: 0, lesson: optional },
        })
      ).status(),
    ).toBe(200);
    const next: PublishCurriculumRelease = {
      ...base,
      requestId: randomUUID(),
      expectedHeadRevision: 1,
      requiredLessonIds: [...base.requiredLessonIds, added.id],
      optionalLessonIds: [optional.id],
      lessonVersions: {
        ...base.lessonVersions,
        [first.id]: 2,
        [last.id]: 2,
        [added.id]: 1,
        [optional.id]: 1,
      },
    };
    const second = await admin.request.post(
      `/api/v1/admin/courses/${course.id}/releases`,
      { headers, data: next },
    );
    expect(second.status(), await second.text()).toBe(201);
    const b = (await second.json()).data;
    const assistantScope = {
      kind: "course",
      courseId: course.id,
      releaseId: "current",
    };
    const assistantChat = await page.request.post("/api/v1/tutor/chat", {
      headers,
      data: {
        scope: assistantScope,
        requestId: randomUUID(),
        locale: "en",
        question: "What should I study next?",
      },
    });
    expect(assistantChat.status(), await assistantChat.text()).toBe(200);
    const oldChat = (await assistantChat.json()).data;
    expect(oldChat.scopeRevision).toBe(a.release.id);
    expect(oldChat.liveAI).toBe(false);
    const oldLessonScope = { kind: "lesson", lessonId: first.id, version: 1 };
    const assistantLesson = await page.request.post(
      "/api/v1/tutor/threads/resolve",
      { headers, data: { scope: oldLessonScope } },
    );
    expect(assistantLesson.status(), await assistantLesson.text()).toBe(200);
    expect(
      (
        await page.request.get(`/api/v1/lessons/${first.id}/versions/2`)
      ).status(),
    ).toBe(404);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/#courses/" + course.id);
    await expect(
      page.locator(".course-overview .course-progress strong"),
    ).toHaveText("2 / 20");
    await expect(
      page.getByRole("button", {
        name: "Review curriculum update",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Review curriculum update", exact: true })
      .click();
    const panel = page.getByRole("region", {
      name: "Curriculum update",
      exact: true,
    });
    await expect(
      panel.getByText("20 required lessons", { exact: true }),
    ).toBeVisible();
    await expect(
      panel.getByText("21 required lessons", { exact: true }),
    ).toBeVisible();
    await mkdir("docs/screenshots", { recursive: true });
    await page.setViewportSize({ width: 375, height: 1000 });
    await page.locator(".course-overview").screenshot({
      path: "docs/screenshots/curriculum-upgrade-review-en-375.png",
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await panel
      .getByRole("button", { name: "Keep current curriculum", exact: true })
      .click();
    expect(
      (await (await page.request.get("/api/v1/enrollments")).json()).data.find(
        (e: any) => e.id === enrollment.id,
      ).releaseId,
    ).toBe(a.release.id);
    for (const [locale, region, review, keep, count] of [
      [
        "vi",
        "Cập nhật giáo trình",
        "Xem bản cập nhật",
        "Giữ giáo trình hiện tại",
        "21 bài bắt buộc",
      ],
      ["zh", "课程更新", "查看课程更新", "保留当前课程", "21节必修课"],
    ]) {
      await page
        .getByRole("combobox", { name: "Ngôn ngữ giao diện", exact: true })
        .selectOption(locale!);
      await expect(page.locator("html")).toHaveAttribute("lang", locale!);
      await page.getByRole("button", { name: review!, exact: true }).click();
      const translated = page.getByRole("region", {
        name: region!,
        exact: true,
      });
      await expect(translated.getByText(count!, { exact: true })).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      await page.setViewportSize({ width: 375, height: 1000 });
      await page.locator(".course-overview").screenshot({
        path: `docs/screenshots/curriculum-upgrade-review-${locale}-375.png`,
      });
      await page.setViewportSize({ width: 375, height: 812 });
      await translated
        .getByRole("button", { name: keep!, exact: true })
        .click();
    }
    await page
      .getByRole("combobox", { name: "Ngôn ngữ giao diện", exact: true })
      .selectOption("en");
    await page
      .getByRole("button", { name: "Review curriculum update", exact: true })
      .click();
    const bodies: any[] = [];
    let loseFirst = true;
    await page.route(
      `**/api/v1/enrollments/${enrollment.id}/curriculum-upgrade`,
      async (route) => {
        if (route.request().method() !== "POST") {
          await route.continue();
          return;
        }
        bodies.push(route.request().postDataJSON());
        if (loseFirst) {
          loseFirst = false;
          const saved = await route.fetch();
          expect(saved.status()).toBe(200);
          await route.abort("failed");
          return;
        }
        await route.continue();
      },
    );
    await panel
      .getByRole("button", { name: "Switch to new curriculum", exact: true })
      .click();
    await expect(panel.getByRole("alert")).toBeVisible();
    await panel
      .getByRole("button", { name: "Switch to new curriculum", exact: true })
      .click();
    await expect(
      page.locator(".course-overview .course-progress strong"),
    ).toHaveText("1 / 21");
    await expect(page.locator(".course-overview progress")).toHaveAttribute(
      "max",
      "21",
    );
    await expect(page.locator(".course-optional-lessons summary")).toHaveText(
      "Optional practice (1)",
    );
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual(bodies[0]);
    const saved = (
      await (await page.request.get("/api/v1/enrollments")).json()
    ).data.find((e: any) => e.id === enrollment.id);
    expect(saved.releaseId).toBe(b.release.id);
    const previousChat = await page.request.get(
      `/api/v1/tutor/threads/${oldChat.threadId}`,
    );
    expect(previousChat.status(), await previousChat.text()).toBe(200);
    expect((await previousChat.json()).data.messages).toHaveLength(1);
    expect(
      (
        await page.request.post("/api/v1/tutor/threads/resolve", {
          headers,
          data: { scope: oldLessonScope },
        })
      ).status(),
    ).toBe(200);
    const newAssistant = await page.request.post(
      "/api/v1/tutor/threads/resolve",
      { headers, data: { scope: assistantScope } },
    );
    expect(newAssistant.status()).toBe(200);
    expect((await newAssistant.json()).data.scope.releaseId).toBe(b.release.id);

    expect(saved.curriculumRevision).toBe(2);
    expect(saved.completedLessons).toEqual([last.id]);
    expect(
      (
        await learning.query(
          "SELECT id FROM curriculum_upgrades WHERE enrollment_id=$1",
          [enrollment.id],
        )
      ).rows,
    ).toHaveLength(1);
    await page
      .getByRole("button", { name: "Previous curriculum", exact: true })
      .click();
    await expect(page.getByText("2 / 20", { exact: true })).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await mkdir("docs/screenshots", { recursive: true });
    await page
      .locator(".course-overview")
      .screenshot({ path: "docs/screenshots/curriculum-upgrade-en-375.png" });
    const third = await admin.request.post(
      `/api/v1/admin/courses/${course.id}/releases`,
      {
        headers,
        data: {
          ...next,
          requestId: randomUUID(),
          expectedHeadRevision: 2,
          blueprintRef: "communication-2026-3",
        },
      },
    );
    expect(third.status()).toBe(201);
    const bContext = await browser.newContext({
      baseURL: process.env.E2E_BASE_URL,
    });
    const bPage = await bContext.newPage(),
      bEmail = `curriculum-other-${tag}@example.invalid`;
    let releaseRead!: () => void, entered!: () => void, finished!: () => void;
    const hold = new Promise<void>((resolve) => {
        releaseRead = resolve;
      }),
      accepted = new Promise<void>((resolve) => {
        entered = resolve;
      }),
      settled = new Promise<void>((resolve) => {
        finished = resolve;
      });
    try {
      const registered = await bPage.request.post("/api/v1/auth/register", {
        headers,
        data: { ...credentials, email: bEmail, name: "An" },
      });
      expect(registered.status()).toBe(201);
      const bUser = (await registered.json()).data.user;
      expect(
        (
          await bPage.request.post("/api/v1/tutor/threads/resolve", {
            headers,
            data: { scope: oldLessonScope },
          })
        ).status(),
      ).toBe(404);
      expect(
        (
          await bPage.request.get(`/api/v1/tutor/threads/${oldChat.threadId}`)
        ).status(),
      ).toBe(404);

      expect(
        (
          await bPage.request.post("/api/v1/enrollments", {
            headers,
            data: { courseId: course.id, goals: [] },
          })
        ).status(),
      ).toBe(201);
      await page.route(
        `**/api/v1/enrollments/${enrollment.id}/curriculum-upgrade`,
        async (route) => {
          if (route.request().method() !== "GET") {
            await route.continue();
            return;
          }
          const response = await route.fetch();
          expect(response.status()).toBe(200);
          entered();
          await hold;
          try {
            await route.fulfill({ response });
          } finally {
            finished();
          }
        },
      );
      await page.reload();
      await accepted;
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      const form = page.locator(".auth-form form");
      await form.getByLabel("Email", { exact: true }).fill(bEmail);
      await form
        .getByLabel("Password", { exact: true })
        .fill(credentials.password);
      await form.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page.locator(".app-shell")).toBeVisible();
      await page.goto("/#courses/" + course.id);
      await expect(
        page.locator(".course-overview .course-progress strong"),
      ).toHaveText("0 / 21");
      await page.evaluate(() => {
        (window as any).curriculumLeak = false;
        (window as any).curriculumObserver = new MutationObserver(() => {
          if (document.querySelector(".curriculum-upgrade h3"))
            (window as any).curriculumLeak = true;
        });
        (window as any).curriculumObserver.observe(document.body, {
          subtree: true,
          childList: true,
        });
      });
      releaseRead();
      await settled;
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      await expect(
        page.getByRole("button", {
          name: "Review curriculum update",
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Previous curriculum", exact: true }),
      ).toHaveCount(0);
      expect(await page.evaluate(() => (window as any).curriculumLeak)).toBe(
        false,
      );
      expect(
        (await (await page.request.get("/api/v1/me")).json()).data.id,
      ).toBe(bUser.id);
      expect(
        (
          await page.request.get(
            `/api/v1/enrollments/${enrollment.id}/curriculum-upgrade`,
          )
        ).status(),
      ).toBe(404);
    } finally {
      releaseRead();
      await bContext.close().catch(() => {});
    }
    await releasePanel
      .getByRole("button", { name: "Reload versions", exact: true })
      .click();
    const restore = releasePanel.getByLabel("Version to restore", {
      exact: true,
    });
    await expect(restore).toBeVisible();
    await restore.selectOption(a.release.id);
    await releasePanel
      .getByRole("button", { name: "Restore curriculum", exact: true })
      .click();
    await expect(
      releasePanel.getByText(
        "This changes the version offered to new learners. Existing learners keep their curriculum and progress.",
        { exact: true },
      ),
    ).toBeVisible();
    await releasePanel
      .getByRole("button", { name: "Confirm restoration", exact: true })
      .click();
    await expect(
      releasePanel
        .getByRole("status")
        .filter({ hasText: /^Curriculum restored$/ }),
    ).toBeVisible();
    const restoredHead = (
      await (
        await admin.request.get(`/api/v1/admin/courses/${course.id}/releases`)
      ).json()
    ).data;
    expect(restoredHead.headRevision).toBe(4);
    expect(restoredHead.publishedReleaseId).toBe(a.release.id);
    expect(
      (
        await learning.query(
          "SELECT release_id,completed_lessons FROM enrollments WHERE id=$1 AND user_id=$2",
          [enrollment.id, learnerId],
        )
      ).rows[0]!.release_id,
    ).toBe(b.release.id);
    expect(
      (
        await identity.query(
          "UPDATE users SET role='editor' WHERE id=$1 AND email=$2 AND role='admin' RETURNING id",
          [adminId, adminEmail],
        )
      ).rowCount,
    ).toBe(1);
    await admin.reload();
    await admin
      .getByRole("button", { name: "Curriculum releases", exact: true })
      .click();
    await releasePanel
      .getByLabel("Course", { exact: true })
      .selectOption(course.id);
    await expect(
      releasePanel.getByRole("button", {
        name: "Check curriculum",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      releasePanel.getByRole("button", {
        name: "Publish curriculum",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      releasePanel.getByRole("button", {
        name: "Restore curriculum",
        exact: true,
      }),
    ).toHaveCount(0);
    await admin.setViewportSize({ width: 375, height: 812 });
    for (const [locale, title] of [
      ["vi", "Giáo trình"],
      ["zh", "课程发布"],
      ["en", "Curriculum releases"],
    ] as const) {
      await admin
        .getByRole("combobox", { name: "Ngôn ngữ giao diện", exact: true })
        .selectOption(locale);
      const panel = admin.getByRole("region", { name: title, exact: true });
      await expect(panel).toBeVisible();
      expect(
        await admin.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await panel.locator(".curriculum-fields").screenshot({
        path: `docs/screenshots/curriculum-admin-${locale}-375.png`,
      });
    }
  } finally {
    await learning.query(
      "UPDATE courses SET published=false WHERE id=$1 AND language=$2",
      [course.id, "en"],
    );
    if (adminId && adminEmail)
      await identity.query(
        "UPDATE users SET role='learner' WHERE id=$1 AND email=$2 AND role IN ('admin','editor')",
        [adminId, adminEmail],
      );
    await identity.close();
    await learning.close();
    await adminContext.close().catch(() => {});
  }
});
