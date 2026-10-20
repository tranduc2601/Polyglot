import { test, expect, type Page } from "@playwright/test";
import type { Attempt } from "../../packages/contracts/index.js";
import type { ObservationBatch } from "../../packages/contracts/exam-observation.js";
test.skip(!process.env.UNIT_FIXTURE, "Use isolated component fixture");
async function setup(
  page: Page,
  duration: number,
  transit = 0,
  typing = false,
  autoStart = true,
  loseAcknowledgement = false,
) {
  let deadline = 0,
    revision = 0;
  let saved: Record<string, string> = {};
  let issued: Attempt | null = null,
    issues = 0;
  const issuedInFullscreen: boolean[] = [];
  const id = "6fdbb317-dc18-4b15-b56f-8f5c7557d671";
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (
      path.endsWith("/observation-review") &&
      route.request().method() === "GET"
    )
      return route.fulfill({ json: { data: null } });
    if (path.endsWith("/observations") && route.request().method() === "GET")
      return route.fulfill({
        status: 503,
        json: {
          error: { code: "OBSERVATIONS_UNAVAILABLE", message: "Unavailable" },
        },
      });
    let data: unknown = [];
    if (path.endsWith("/courses/test"))
      data = { id: "test", title: { en: "Placement" } };
    if (path.endsWith("/courses/test/placement/preparation"))
      data = {
        attempt: issued,
        preview: issued
          ? null
          : {
              id: "a".repeat(64),
              courseId: "test",
              retakeOf: null,
              questionCount: 1,
              durationSeconds: 1800,
              timingPolicyRevision: "placement-timing-v1",
            },
      };
    if (path.endsWith("/placement")) {
      issues++;
      issuedInFullscreen.push(
        await page.evaluate(
          () => document.fullscreenElement === document.documentElement,
        ),
      );
      deadline = Date.now() + duration;
      data = {
        id,
        courseId: "test",
        lessonId: "placement-test",
        mode: "placement",
        expiresAt: new Date(deadline).toISOString(),
        questions: [
          {
            id: "q",
            type: typing ? "typing" : "choice",
            skill: "reading",
            prompt: "Choose an answer",
            options: ["Alpha", "Beta"],
          },
        ],
      };
      issued = data as Attempt;
      if (loseAcknowledgement && issues === 1) return route.abort("failed");
    }
    if (path.endsWith("/time")) {
      data = { serverTime: new Date().toISOString() };
      await new Promise((r) => setTimeout(r, transit));
    }
    if (path.endsWith("/answers")) {
      await new Promise((r) => setTimeout(r, 20));
      if (Date.now() >= deadline)
        return route.fulfill({
          status: 409,
          json: { error: { code: "ATTEMPT_EXPIRED", message: "Expired" } },
        });
      saved = route.request().postDataJSON().answers;
      data = { answers: saved, revision: ++revision };
    }
    if (path.endsWith("/finish"))
      data = {
        attemptId: id,
        score: Object.keys(saved).length ? 100 : 0,
        correct: Object.keys(saved).length,
        total: 1,
        feedback: [],
        assisted: false,
        outcome: "deadline",
      };
    await route.fulfill({ json: { data } });
  });
  await page.goto("/?course=test");
  await expect(page.locator(".placement-preparation")).toContainText(
    "30 minutes",
  );
  expect(deadline).toBe(0);
  if (autoStart) {
    await page
      .getByRole("button", { name: "Start placement", exact: true })
      .click();
    await expect(page.getByRole("timer")).toBeVisible();
  }
  return {
    saved: () => saved,
    deadline: () => deadline,
    issues: () => issues,
    issuedInFullscreen,
  };
}

test("native fullscreen precedes placement issue and unsupported browsers never start the exam clock", async ({
  page,
}) => {
  const state = await setup(page, 60000, 0, false, false);
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(state.issuedInFullscreen).toEqual([true]);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.fullscreenElement === document.documentElement,
      ),
    )
    .toBe(true);
});

test("unsupported fullscreen keeps placement preparation available without issuing an attempt", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      get: () => false,
    }),
  );
  const state = await setup(page, 60000, 0, false, false);
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("supported browser");
  expect(state.issues()).toBe(0);
  expect(state.deadline()).toBe(0);
  await expect(page.locator(".placement-preparation")).toBeVisible();
});

test("leaving fullscreen keeps the server deadline and draft while offering an explicit return", async ({
  page,
}) => {
  const state = await setup(page, 60000);
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect.poll(() => state.saved().q).toBe("Alpha");
  const deadline = state.deadline();
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.getByRole("alert")).toContainText("timer continues");
  await page
    .getByRole("button", { name: "Return to fullscreen", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.fullscreenElement === document.documentElement,
      ),
    )
    .toBe(true);
  expect(state.deadline()).toBe(deadline);
  expect(state.issues()).toBe(1);
  await expect(
    page.getByRole("button", { name: "Alpha", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("native observation lifecycle flushes private event IDs before grading without recording answers or blur", async ({
  page,
}) => {
  const batches: {
    sessionEpoch: string;
    events: {
      eventId: string;
      sequence: number;
      kind: string;
      elapsedMs: number;
    }[];
  }[] = [];
  await setup(page, 60000, 0, false, false);
  await page.route(
    "**/api/v1/attempts/*/observation-session",
    async (route) => {
      const body = route.request().postDataJSON();
      await route.fulfill({
        json: {
          data: {
            resourceId: "6fdbb317-dc18-4b15-b56f-8f5c7557d671",
            sessionEpoch: body.sessionEpoch,
            storedEvents: 0,
          },
        },
      });
    },
  );
  await page.route("**/api/v1/attempts/*/observations", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        json: {
          data: {
            assurance: "client-reported",
            quality: "partial",
            questions: [{ questionId: "q", activeMs: 500, reliable: false }],
            activeVisibleMs: 500,
            observedWallMs: 1000,
            hiddenEpisodes: 0,
            fullscreenExits: 1,
            eventCount: 7,
            droppedEvents: 0,
            meanAnswerMs: null,
            flags: ["incomplete-answered-timing"],
          },
        },
      });
    const batch = route.request().postDataJSON();
    batches.push(batch);
    await route.fulfill({
      json: {
        data: {
          sessionEpoch: batch.sessionEpoch,
          acknowledged: batch.events.map(
            (event: { sequence: number }) => event.sequence,
          ),
        },
      },
    });
  });
  await page.route("**/api/v1/attempts/*/submit", (route) =>
    route.fulfill({
      json: {
        data: {
          attemptId: "6fdbb317-dc18-4b15-b56f-8f5c7557d671",
          score: 100,
          correct: 1,
          total: 1,
          feedback: [],
          assisted: false,
        },
      },
    }),
  );
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect.poll(() => batches.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await page.evaluate(() => {
    window.dispatchEvent(new Event("blur"));
    document.dispatchEvent(new Event("blur"));
    Date.now = () => 4102444800000;
  });
  await page.evaluate(() => document.exitFullscreen());
  await page
    .getByRole("button", { name: "Return to fullscreen", exact: true })
    .click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.locator(".result-card")).toContainText("100%");
  const events = [
    ...new Map(
      batches
        .flatMap((batch) => batch.events)
        .map((event) => [event.eventId, event]),
    ).values(),
  ];
  expect(events.map((event) => event.kind)).toEqual(
    expect.arrayContaining([
      "visible",
      "question-enter",
      "fullscreen-exit",
      "session-end",
    ]),
  );
  expect(events.filter((event) => event.kind === "hidden")).toHaveLength(0);
  expect(events.every((event) => event.elapsedMs < 60000)).toBe(true);
  expect(JSON.stringify(batches)).not.toContain("Alpha");
  expect(JSON.stringify(batches)).not.toContain("clipboard");
});
test("lost observation acknowledgement survives reload and temporary pressure with unchanged identities while grading remains independent of the old writer lease", async ({
  page,
}) => {
  const state = await setup(page, 60000, 0, false, false);
  const batches: ObservationBatch[] = [];
  const stored = new Map<string, string>();
  let writer = "",
    conflicts = 0;
  await page.route(
    "**/api/v1/attempts/*/observation-session",
    async (route) => {
      const epoch = route.request().postDataJSON().sessionEpoch as string;
      if (writer && writer !== epoch) {
        conflicts++;
        return route.fulfill({
          status: 409,
          json: {
            error: {
              code: "OBSERVATION_WRITER_BUSY",
              message: "Another writer holds the lease.",
            },
          },
        });
      }
      writer = epoch;
      return route.fulfill({
        json: {
          data: {
            resourceId: "6fdbb317-dc18-4b15-b56f-8f5c7557d671",
            sessionEpoch: epoch,
            storedEvents: stored.size,
          },
        },
      });
    },
  );
  await page.route("**/api/v1/attempts/*/observations", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        status: 503,
        json: {
          error: {
            code: "OBSERVATIONS_UNAVAILABLE",
            message: "Summary unavailable",
          },
        },
      });
    const batch = route.request().postDataJSON() as ObservationBatch;
    batches.push(batch);
    if (batches.length === 2)
      return route.fulfill({
        status: 429,
        json: {
          error: {
            code: "OBSERVATIONS_BUSY",
            message: "Temporary observation pressure.",
          },
        },
      });
    for (const event of batch.events) {
      if (stored.has(event.eventId))
        expect(stored.get(event.eventId)).toBe(JSON.stringify(event));
      stored.set(event.eventId, JSON.stringify(event));
    }
    if (batches.length === 1) return route.abort("failed");
    return route.fulfill({
      json: {
        data: {
          sessionEpoch: batch.sessionEpoch,
          acknowledged: batch.events.map((event) => event.sequence),
        },
      },
    });
  });
  await page.route("**/api/v1/attempts/*/submit", (route) =>
    route.fulfill({
      json: {
        data: {
          attemptId: "6fdbb317-dc18-4b15-b56f-8f5c7557d671",
          score: 100,
          correct: 1,
          total: 1,
          feedback: [],
          assisted: false,
        },
      },
    }),
  );
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect.poll(() => batches.length).toBe(1);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Object.keys(localStorage).filter((key) =>
            key.startsWith("polyglot.exam-observation.one."),
          ).length,
      ),
    )
    .toBe(1);
  const original = structuredClone(batches[0]!);
  const deadline = state.deadline();
  await page.reload();
  await expect.poll(() => batches.length, { timeout: 15000 }).toBe(3);
  expect(batches[2]).toEqual(batches[1]);
  const replayed = batches[2]!;
  expect(replayed.sessionEpoch).toBe(original.sessionEpoch);
  expect(replayed.events.slice(0, original.events.length)).toEqual(
    original.events,
  );
  expect(
    replayed.events
      .slice(original.events.length)
      .every((event) => ["hidden", "fullscreen-exit"].includes(event.kind)),
  ).toBe(true);
  expect(stored.size).toBe(replayed.events.length);
  await expect.poll(() => conflicts).toBeGreaterThan(0);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Object.keys(localStorage).filter((key) =>
            key.startsWith("polyglot.exam-observation.one."),
          ).length,
      ),
    )
    .toBe(0);
  expect(state.issues()).toBe(1);
  expect(state.deadline()).toBe(deadline);
  await page
    .getByRole("button", { name: "Return to fullscreen", exact: true })
    .click();
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect.poll(() => state.saved().q).toBe("Alpha");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.locator(".result-card")).toContainText("100%");
  expect(JSON.stringify(batches)).not.toContain("Alpha");
});

test("two real browser pages share one observation writer without blocking either page answers", async ({
  page,
  context,
}) => {
  const peer = await context.newPage();
  const first = await setup(page, 60000, 0, false, false);
  const second = await setup(peer, 60000, 0, false, false);
  let writer = "",
    conflicts = 0;
  const writingEpochs = new Set<string>();
  const savedEvents = new Map<string, string>();
  for (const target of [page, peer]) {
    await target.route(
      "**/api/v1/attempts/*/observation-session",
      async (route) => {
        const epoch = route.request().postDataJSON().sessionEpoch as string;
        if (writer && writer !== epoch) {
          conflicts++;
          return route.fulfill({
            status: 409,
            json: {
              error: {
                code: "OBSERVATION_WRITER_BUSY",
                message: "Another writer holds the lease.",
              },
            },
          });
        }
        writer = epoch;
        return route.fulfill({
          json: {
            data: {
              resourceId: "6fdbb317-dc18-4b15-b56f-8f5c7557d671",
              sessionEpoch: epoch,
              storedEvents: savedEvents.size,
            },
          },
        });
      },
    );
    await target.route("**/api/v1/attempts/*/observations", async (route) => {
      const batch = route.request().postDataJSON() as ObservationBatch;
      writingEpochs.add(batch.sessionEpoch);
      for (const event of batch.events) {
        if (savedEvents.has(event.eventId))
          expect(savedEvents.get(event.eventId)).toBe(JSON.stringify(event));
        savedEvents.set(event.eventId, JSON.stringify(event));
      }
      return route.fulfill({
        json: {
          data: {
            sessionEpoch: batch.sessionEpoch,
            acknowledged: batch.events.map((event) => event.sequence),
          },
        },
      });
    });
  }
  await page.bringToFront();
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect.poll(() => writingEpochs.size).toBe(1);
  await peer.bringToFront();
  await peer
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect.poll(() => conflicts).toBeGreaterThan(0);
  await peer.getByRole("button", { name: "Beta", exact: true }).click();
  await expect.poll(() => second.saved().q).toBe("Beta");
  await page.bringToFront();
  const returnButton = page.getByRole("button", {
    name: "Return to fullscreen",
    exact: true,
  });
  if (await returnButton.isVisible()) await returnButton.click();
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect.poll(() => first.saved().q).toBe("Alpha");
  expect(writingEpochs.size).toBe(1);
  expect([...savedEvents.values()].join("")).not.toContain("Alpha");
  expect([...savedEvents.values()].join("")).not.toContain("Beta");
});

test("a final-second choice reaches the server without a trailing delay", async ({
  page,
}) => {
  const state = await setup(page, 1600);
  await expect(
    page.getByRole("button", { name: "Alpha", exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(Math.max(0, state.deadline() - Date.now() - 350));
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect.poll(() => state.saved().q).toBe("Alpha");
  await expect(page.locator(".result-card")).toContainText("100%");
});
test("continuous editing cannot starve saves", async ({ page }) => {
  const state = await setup(page, 1600, 0, true);
  const input = page.getByRole("textbox", { name: "Choose an answer" });
  await expect(input).toBeEnabled();
  await input.pressSequentially("abcdefghijk", { delay: 90 });
  expect(state.saved().q?.length ?? 0).toBeGreaterThan(3);
  await expect.poll(() => state.saved().q).toBe("abcdefghijk");
});
test("delayed server time cannot advertise the response transit as answering time", async ({
  page,
}) => {
  const state = await setup(page, 6000, 2000);
  await expect(
    page.getByRole("button", { name: "Alpha", exact: true }),
  ).toBeEnabled();
  const shown = (await page.getByRole("timer").locator("strong").innerText())
    .split(":")
    .map(Number);
  const remaining = shown[0]! * 60 + shown[1]!;
  expect(remaining).toBeLessThanOrEqual(
    Math.ceil((state.deadline() - Date.now()) / 1000),
  );
  expect(remaining).toBeLessThanOrEqual(4);
});

test("changes rejected at expiry remain in the local draft and are reported beside the result", async ({
  page,
}) => {
  await setup(page, 1400);
  await page.route("**/api/v1/attempts/*/answers", async (route) => {
    await new Promise((r) => setTimeout(r, 1600));
    await route.fulfill({
      status: 409,
      json: { error: { code: "ATTEMPT_EXPIRED", message: "Expired" } },
    });
  });
  await page.getByRole("button", { name: "Alpha", exact: true }).click();
  await expect(page.locator(".result-card")).toContainText(
    "Some changes could not be accepted before the deadline",
  );
  expect(
    await page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem(
            "polyglot.placement.one:6fdbb317-dc18-4b15-b56f-8f5c7557d671",
          )!,
        ).answers.q,
    ),
  ).toBe("Alpha");
});

test("placement preparation does not consume time before the click and recovers an unacknowledged start without a new deadline", async ({
  page,
}) => {
  const state = await setup(page, 60000, 0, false, false, true);
  await expect(page.getByRole("timer")).toHaveCount(0);
  expect(state.issues()).toBe(0);
  await page.getByLabel("Fixture UI locale").selectOption("vi");
  await expect(page.locator(".placement-preparation")).toContainText("30 phút");
  await page.getByLabel("Fixture UI locale").selectOption("zh");
  await expect(page.locator(".placement-preparation")).toContainText("30 分钟");
  await page.getByLabel("Fixture UI locale").selectOption("en");
  await page
    .getByRole("button", { name: "Start placement", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  expect(state.issues()).toBe(1);
  const deadline = state.deadline();
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(state.issues()).toBe(1);
  expect(state.deadline()).toBe(deadline);
  await page.reload();
  await expect(page.getByRole("timer")).toBeVisible();
  expect(state.issues()).toBe(1);
  expect(state.deadline()).toBe(deadline);
});
