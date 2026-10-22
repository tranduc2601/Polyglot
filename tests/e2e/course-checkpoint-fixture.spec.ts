import { test, expect, type Page } from "@playwright/test";
import type {
  CheckpointAttempt,
  Grade,
} from "../../packages/contracts/index.js";
import type {
  CheckpointReadiness,
  CheckpointSkillProfile,
  IssueCheckpoint,
} from "../../packages/contracts/course-checkpoint.js";

test.skip(
  !process.env.UNIT_FIXTURE,
  "Isolated UI protocol fixture; native PostgreSQL/Gateway acceptance is separate",
);
async function setup(page: Page, loseFirstAcknowledgement = false) {
  const releaseId = "11111111-1111-4111-8111-111111111111";
  const policy = {
    version: "course-readiness-v1",
    minimumScore: 70,
    weighting: "equal-question",
  } as const;
  let active: CheckpointAttempt | null = null,
    last: CheckpointAttempt | null = null;
  const receipts = new Map<string, CheckpointAttempt>();
  const posts: IssueCheckpoint[] = [];
  const helpRequests: { scope: unknown; locale?: string }[] = [];
  const profile: CheckpointSkillProfile = {
    courseId: "test",
    formal: null,
    assisted: null,
    history: [],
  };
  const ready = (): CheckpointReadiness => ({
    releaseId,
    required: 20,
    completed: 14,
    minimumRequired: 14,
    eligible: true,
    reasons: [],
    activeAttemptId: active?.id ?? null,
    blockers: active ? ["active-attempt"] : [],
    preview: active
      ? null
      : {
          id: "a".repeat(64),
          retakeOf: last?.id ?? null,
          durationSeconds: 5940,
          timingPolicyRevision: "checkpoint-timing-v1",
          passPolicy: policy,
          targetCourseId: "test-next",
          formIndex: last ? 1 - last.checkpoint.formIndex : 0,
          assisted: false,
        },
  });
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname.replace("/api/v1", "");
    if (path.endsWith("/observation-review") && request.method() === "GET")
      return route.fulfill({ json: { data: null } });
    if (path.endsWith("/observations") && request.method() === "GET")
      return route.fulfill({
        status: 503,
        json: {
          error: { code: "OBSERVATIONS_UNAVAILABLE", message: "Unavailable" },
        },
      });
    let data: unknown = [];
    if (path === "/time") data = { serverTime: new Date().toISOString() };
    else if (path === "/courses/test")
      data = {
        id: "test",
        language: "en",
        title: { en: "Reading skills", vi: "Kỹ năng đọc", zh: "阅读技能" },
      };
    else if (path.endsWith("/checkpoint/eligibility")) {
      data = ready();
      if (
        url.searchParams.get("mode") === "practice" &&
        (data as CheckpointReadiness).preview
      )
        (data as CheckpointReadiness).preview!.assisted = true;
    } else if (path.endsWith("/skill-profile")) data = profile;
    else if (path === "/attempts/active") data = active;
    else if (path.includes("/checkpoint/receipts/"))
      data = receipts.get(path.split("/").at(-1)!) ?? null;
    else if (path.endsWith("/checkpoint/attempts")) {
      const input = request.postDataJSON() as IssueCheckpoint;
      posts.push(input);
      if (receipts.has(input.requestId)) data = receipts.get(input.requestId);
      else {
        active = {
          id: `22222222-2222-4222-8222-${String(posts.length).padStart(12, "0")}`,
          courseId: "test",
          scope: "course-checkpoint",
          mode: input.mode ?? "exam",
          state: "open",
          language: "en",
          expiresAt: new Date(Date.now() + 5940000).toISOString(),
          savedAnswers: {},
          answerRevision: 0,
          checkpoint: {
            releaseId,
            blueprintRevision: "fixture",
            bankRevision: "fixture",
            bankContentSha256: "b".repeat(64),
            formIndex: last ? 1 - last.checkpoint.formIndex : 0,
            passPolicy: policy,
            progressionRevision: "fixture",
            targetCourseId: "test-next",
          },
          questions: [
            {
              id: "read",
              passageId: "read",
              type: "choice",
              skill: "reading",
              prompt: "Why did the meeting change?",
              options: [
                "A broken lift",
                "Rain",
                "A closed road",
                "An absent guide",
              ],
            },
            {
              id: "listen",
              passageId: "listen",
              type: "choice",
              skill: "listening",
              prompt: "When will they return?",
              options: ["Friday", "Sunday", "Monday", "Wednesday"],
            },
          ],
          passages: [
            {
              id: "read",
              kind: "reading",
              text: "The lift is broken. We will meet downstairs.",
              audioLocale: "en-US",
            },
            {
              id: "listen",
              kind: "listening",
              audioLocale: "en-US",
              audio: {
                src: `/audio/en/${"c".repeat(64)}.wav`,
                sha256: "d".repeat(64),
                durationSeconds: 1,
              },
            },
          ],
        };
        receipts.set(input.requestId, active);
        data = active;
      }
      if (loseFirstAcknowledgement && posts.length === 1)
        return route.abort("failed");
    } else if (path.endsWith("/answers") && active) {
      const payload = request.postDataJSON() as {
        answers: Record<string, string>;
        expectedRevision: number;
      };
      if (payload.expectedRevision !== active.answerRevision)
        return route.fulfill({
          status: 409,
          json: {
            error: {
              code: "ANSWER_CONFLICT",
              message: "Changed on another device",
            },
          },
        });
      active.savedAnswers = payload.answers;
      active.answerRevision = (active.answerRevision ?? 0) + 1;
      data = {
        answers: active.savedAnswers,
        revision: active.answerRevision,
        serverTime: new Date().toISOString(),
      };
    } else if (path.endsWith("/submit") && active) {
      const submitted = request.postDataJSON() as {
        answers: Record<string, string>;
      };
      const correct =
        Number(submitted.answers.read === "A broken lift") +
        Number(submitted.answers.listen === "Sunday");
      const result: Grade = {
        attemptId: active.id,
        score: correct * 50,
        correct,
        total: 2,
        feedback: [],
        assisted: active.mode === "practice",
        checkpoint: {
          ...active.checkpoint,
          meetsThreshold: correct === 2,
          assessedAt: new Date().toISOString(),
          grant: null,
          skills: {
            reading: { status: "assessed", correct: 1, total: 1, score: 100 },
            listening: {
              status: "assessed",
              correct: correct - 1,
              total: 1,
              score: (correct - 1) * 100,
            },
            writing: { status: "unassessed" },
            speaking: { status: "unassessed" },
            typing: { status: "unassessed" },
            handwriting: { status: "unassessed" },
          },
          remediation:
            correct < 2
              ? [
                  {
                    lessonId: "source-unit",
                    lessonVersion: 3,
                    objectiveIndex: 0,
                    skill: "listening",
                  },
                ]
              : [],
        },
      };
      active.result = result;
      active.state = "submitted";
      last = active;
      active = null;
      const evidence = {
        attemptId: last.id,
        releaseId,
        bankRevision: "fixture",
        blueprintRevision: "fixture",
        policyRevision: policy.version,
        assessedAt: result.checkpoint!.assessedAt,
        assisted: result.assisted,
        skills: result.checkpoint!.skills,
      };
      profile[result.assisted ? "assisted" : "formal"] = evidence;
      profile.history.unshift(evidence);
      data = result;
    } else if (/^\/attempts\/[a-f0-9-]+$/.test(path)) data = active ?? last;
    else if (path === "/enrollments")
      data = [{ courseId: "test", explanationLocale: "vi" }];
    else if (path === "/lessons/source-unit/versions/3")
      data = {
        id: "source-unit",
        courseId: "test",
        version: 3,
        title: { en: "Original travel plan", vi: "Kế hoạch gốc" },
        text: "Original retained reading",
        audioLocale: "en-US",
        explanation: { vi: "Giải thích gốc" },
        vocabulary: [],
        questions: [],
        unit: {
          objectives: [{ vi: "Phân biệt mốc thời gian" }],
          readingTranslation: { vi: "Bản dịch gốc" },
          teachingPoints: [],
        },
      };
    else if (path === "/tutor/threads/resolve") {
      helpRequests.push(request.postDataJSON());
      data = { threadId: null, messages: [] };
    } else if (path === "/tutor/chat") {
      helpRequests.push(request.postDataJSON());
      data = {
        threadId: "fixture-thread",
        messageId: "fixture-message",
        answer: "student là người học.",
        source: "curriculum",
        liveAI: false,
        scopeRevision: "lesson:source-unit:3",
      };
    } else if (path === "/learning-policy")
      data = { examActive: active?.mode === "exam" };
    await route.fulfill({ json: { data } });
  });
  await page.goto("/?view=checkpoint");
  return { posts, helpRequests, active: () => active };
}

test("checkpoint UI: preflight, listening-only exam, failed result and exact-source remediation at320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const state = await setup(page);
  const prep = page.locator(".checkpoint-preparation");
  await expect(prep).toContainText("99 minutes");
  await expect(prep).toContainText("70 / 100");
  await prep
    .getByRole("button", { name: "Start checkpoint", exact: true })
    .click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page
    .getByRole("button", { name: "Study assistant", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Study assistant" }),
  ).toContainText("Help is locked");
  expect(state.helpRequests).toHaveLength(0);
  await page
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await page
    .getByRole("button", { name: "A broken lift", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(page.locator("audio")).toHaveAttribute(
    "src",
    `/audio/en/${"c".repeat(64)}.wav`,
  );
  await expect(page.locator(".assessment-reading .target-text")).toHaveCount(0);
  await page.getByRole("button", { name: "Friday", exact: true }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.locator(".checkpoint-result")).toContainText("Not passed");
  await expect(page.locator(".checkpoint-result")).toContainText("50%");
  await expect(
    page
      .locator(".checkpoint-result")
      .getByText("Not assessed", { exact: true }),
  ).toHaveCount(4);
  await page.locator("[data-remediation-lesson='source-unit']").click();
  await expect(page.locator(".checkpoint-review")).toContainText(
    "Phân biệt mốc thời gian",
  );
  await expect(page.locator(".assistant-bubble")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect
    .poll(() => state.helpRequests[0]?.scope)
    .toEqual({
      kind: "lesson",
      lessonId: "source-unit",
      version: 3,
    });
  await page.getByLabel("Your question", { exact: true }).fill("student");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("log")).toContainText("student là người học.");
  expect(state.helpRequests.at(-1)).toMatchObject({
    scope: { kind: "lesson", lessonId: "source-unit", version: 3 },
    locale: "vi",
  });
  await page
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await page.getByRole("button", { name: "Close review", exact: true }).click();
  await page
    .getByRole("button", { name: "Study assistant", exact: true })
    .click();
  await expect
    .poll(() => state.helpRequests.at(-1)?.scope)
    .toEqual({
      kind: "course",
      courseId: "test",
      releaseId: "11111111-1111-4111-8111-111111111111",
    });
  await page
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  expect(state.posts).toHaveLength(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("checkpoint UI: lost start acknowledgement recovers the persisted receipt without another issue POST after reload", async ({
  page,
}) => {
  const state = await setup(page, true);
  await page.locator("[data-checkpoint-start]").click();
  await expect(page.locator(".notice")).toContainText("not been confirmed");
  const id = state.posts[0]!.requestId;
  await page.reload();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(state.posts).toHaveLength(1);
  expect(state.posts[0]!.requestId).toBe(id);
  expect(state.active()!.id).toBe("22222222-2222-4222-8222-000000000001");
  const before = await page.getByRole("timer").innerText();
  await page.evaluate(() => {
    Date.now = () => 4102444800000;
  });
  const after = await page.getByRole("timer").innerText();
  expect(after).not.toContain("0:00");
  const minutes = (text: string) => Number(text.match(/(\d+):\d{2}/)![1]);
  expect(Math.abs(minutes(after) - minutes(before))).toBeLessThanOrEqual(1);
});

test("checkpoint UI: all system locales preserve the course-language question and pre-issued duration", async ({
  page,
}) => {
  await setup(page);
  await expect(page.locator(".checkpoint-preparation")).toContainText(
    "99 minutes",
  );
  await page.getByLabel("Fixture UI locale").selectOption("vi");
  await expect(page.locator(".checkpoint-preparation")).toContainText(
    "99 phút",
  );
  await page.getByLabel("Fixture UI locale").selectOption("zh");
  await expect(page.locator(".checkpoint-preparation")).toContainText(
    "99 分钟",
  );
  await page.locator("[data-checkpoint-start]").click();
  await expect(
    page.getByText("Why did the meeting change?", { exact: true }),
  ).toBeVisible();
});

test("checkpoint assisted practice binds each question to its owned attempt and clears the previous chat", async ({
  page,
}) => {
  const state = await setup(page);
  await page
    .getByRole("combobox", { name: "Assessment mode", exact: true })
    .selectOption("practice");
  await expect(page.locator(".checkpoint-preparation")).toContainText(
    "99 minutes",
  );
  await page.locator("[data-checkpoint-start]").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.locator(".assistant-bubble")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect
    .poll(() => state.helpRequests.at(-1)?.scope)
    .toEqual({
      kind: "checkpointPractice",
      attemptId: state.active()!.id,
      questionId: "read",
    });
  await page.getByLabel("Your question", { exact: true }).fill("student");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("log")).toContainText("student là người học.");
  expect(state.helpRequests.at(-1)?.locale).toBe("vi");
  await page
    .getByRole("button", { name: "Close assistant", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(page.locator(".assistant-bubble")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Lesson assistant", exact: true })
    .click();
  await expect
    .poll(() => state.helpRequests.at(-1)?.scope)
    .toEqual({
      kind: "checkpointPractice",
      attemptId: state.active()!.id,
      questionId: "listen",
    });
  await expect(page.getByRole("log")).not.toContainText(
    "student là người học.",
  );
  await page.getByRole("button", { name: "Close assistant", exact: true }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  const heading = page.locator(".checkpoint-result h2");
  await expect(heading).toHaveText("Assisted practice");
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await heading.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = element.getBoundingClientRect();
      return [...range.getClientRects()].every(
        (line) => line.left >= box.left - 1 && line.right <= box.right + 1,
      );
    })).toBe(true);
  }
});

test("course entry offers explicit dated placement reuse without another assessment or copying lesson completions", async ({
  page,
}) => {
  let granted = false;
  const posts: { path: string; body: unknown }[] = [];
  const sourceId = "33333333-3333-4333-8333-333333333333";
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname.replace("/api/v1", "");
    if (request.method() !== "GET")
      posts.push({ path, body: request.postDataJSON() });
    let data: unknown = [];
    if (path === "/courses/test/placement-access") {
      granted = true;
      data = { state: "granted" };
    } else if (path === "/courses/test")
      data = {
        id: "test",
        language: "en",
        level: "C2",
        title: { en: "Advanced English" },
        description: { en: "Advanced reading" },
        lessons: [
          {
            id: "advanced-reading",
            title: { en: "Advanced reading lesson" },
            level: 6,
            skill: "reading",
            position: 1,
            minutes: 10,
            version: 1,
          },
        ],
        access: {
          state: granted ? "granted" : "placement-required",
          minimumLevel: 6,
          placementLevel: granted ? 6 : null,
          recommendedCourseId: null,
          ...(!granted
            ? {
                reusablePlacement: {
                  attemptId: sourceId,
                  sourceCourseId: "foundation",
                  assessedAt: "2026-10-19T06:00:00.000Z",
                },
              }
            : {}),
        },
      };
    else if (path === "/enrollments")
      data = [
        {
          id: "enrollment",
          courseId: "test",
          language: "en",
          goals: ["reading"],
          explanationLocale: "vi",
          showPinyin: false,
          placementLevel: granted ? 6 : null,
          completedLessons: [],
          skillProfile: {},
        },
      ];
    await route.fulfill({ json: { data } });
  });
  await page.goto("/?view=course");
  const lesson = page.getByRole("button", {
    name: "Advanced reading lesson",
    exact: true,
  });
  await expect(lesson).toBeDisabled();
  const reuse = page.getByRole("button", { name: /Use previous placement/ });
  await expect(reuse.locator("time")).toHaveAttribute(
    "dateTime",
    "2026-10-19T06:00:00.000Z",
  );
  await reuse.click();
  await expect(lesson).toBeEnabled();
  expect(posts).toEqual([
    { path: "/courses/test/placement-access", body: { attemptId: sourceId } },
  ]);
  await expect(
    page.getByRole("button", { name: /Use previous placement/ }),
  ).toHaveCount(0);
  await expect(page.locator(".course-overview")).toContainText("0");
});
