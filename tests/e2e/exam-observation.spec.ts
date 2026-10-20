import { test, expect, type Page } from "@playwright/test";
import { summarizeObservations } from "../../packages/contracts/exam-observation.js";
import type {
  ObservationReview,
  ReviewCommand,
} from "../../packages/contracts/exam-observation-review.js";

test.skip(
  !process.env.UNIT_FIXTURE,
  "Use the isolated UI protocol fixture; real Gateway/Identity proof is separate",
);
const resourceId = "11111111-1111-4111-8111-111111111111",
  staffOwner = "22222222-2222-4222-8222-222222222222";
const summary = summarizeObservations(["q"], ["q"], []);
function initialReview(ownerId = "one"): ObservationReview {
  return {
    case: {
      resourceId,
      ownerId,
      state: "open",
      revision: 1,
      summary,
      createdAt: "2026-10-20T12:00:00Z",
      updatedAt: "2026-10-20T12:00:00Z",
    },
    actions: [
      {
        action: "open",
        note: "Please explain the interruption in this record.",
        revision: 1,
        actorRole: "admin",
        createdAt: "2026-10-20T12:00:00Z",
      },
    ],
  };
}
async function ownerFixture(page: Page) {
  let review = initialReview(),
    lost = false;
  const requests: ReviewCommand[] = [];
  const receipts = new Map<string, { case: ObservationReview["case"] }>();
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    if (path.endsWith("/observation-review") && request.method() === "GET") {
      if (request.headers().cookie?.includes("fixtureOwner=two"))
        return route.fulfill({
          status: 404,
          json: {
            error: {
              code: "ATTEMPT_NOT_FOUND",
              message: "Owned examination unavailable.",
            },
          },
        });
      return route.fulfill({ json: { data: review } });
    }
    if (path.endsWith("/observation-review/actions")) {
      const body = request.postDataJSON() as ReviewCommand;
      requests.push(body);
      if (!receipts.has(body.requestId)) {
        review = {
          case: {
            ...review.case,
            state: "appealed",
            revision: review.case.revision + 1,
            updatedAt: "2026-10-20T12:01:00Z",
          },
          actions: [
            ...review.actions,
            {
              action: "explain",
              note: body.note,
              revision: review.case.revision + 1,
              actorRole: "learner",
              createdAt: "2026-10-20T12:01:00Z",
            },
          ],
        };
        receipts.set(body.requestId, { case: structuredClone(review.case) });
      }
      if (!lost) {
        lost = true;
        return route.abort("failed");
      }
      return route.fulfill({ json: { data: receipts.get(body.requestId) } });
    }
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto(`/?view=review&resourceId=${resourceId}`);
  return { requests, review: () => review };
}

test("learner review retries the same persisted explanation after a lost acknowledgement and preserves course-independent UI locales", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const fixture = await ownerFixture(page);
  const note = "My microphone permission window briefly covered the question.";
  await page.getByLabel("Your explanation", { exact: true }).fill(note);
  await page
    .getByRole("button", { name: "Send explanation", exact: true })
    .click();
  await expect(
    page.getByText(
      "The previous request has not been confirmed. Send it again to confirm its status.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(fixture.requests).toHaveLength(1);
  const command = fixture.requests[0]!;
  await page.reload();
  await expect(
    page.getByLabel("Your explanation", { exact: true }),
  ).toHaveValue(note);
  await page.getByRole("button", { name: "Send again", exact: true }).click();
  await expect(
    page.getByLabel("Your explanation", { exact: true }),
  ).toHaveValue("");
  expect(fixture.requests).toHaveLength(2);
  expect(fixture.requests[1]).toEqual(command);
  expect(
    fixture.review().actions.filter((action) => action.note === note),
  ).toHaveLength(1);
  await page.getByLabel("Fixture UI locale").selectOption("vi");
  await expect(
    page.getByRole("heading", { name: "Rà soát bài thi", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".review-history")).toContainText(note);
  await page.getByLabel("Fixture UI locale").selectOption("zh");
  await expect(
    page.getByRole("heading", { name: "测评复核", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("logout and account change cannot expose or replay the previous learner explanation", async ({
  page,
}) => {
  const fixture = await ownerFixture(page);
  const note = "A private explanation for the first learner.";
  await page.getByLabel("Your explanation", { exact: true }).fill(note);
  await page
    .getByRole("button", { name: "Send explanation", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Send again", exact: true }),
  ).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("polyglot.account-leaving")),
  );
  expect(
    await page.evaluate(
      () =>
        Object.keys(localStorage).filter((key) =>
          key.startsWith("polyglot.exam-review.one:"),
        ).length,
    ),
  ).toBe(0);
  await page.getByLabel("Fixture account").selectOption("two");
  await expect(
    page.getByLabel("Your explanation", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(note, { exact: true })).toHaveCount(0);
  expect(fixture.requests).toHaveLength(1);
});

test("admin revision conflict keeps the note and service changes isolate maintenance cursors and selected cases", async ({
  page,
}) => {
  let review = initialReview(staffOwner),
    conflict = true;
  const commands: ReviewCommand[] = [];
  const maintenance: { path: string; body: unknown }[] = [];
  let finishOld!: () => Promise<void>;
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname;
    if (path.endsWith("/retention")) {
      maintenance.push({ path, body: request.postDataJSON() });
      if (path.includes("/exam-observation-reviews/"))
        return new Promise<void>((resolve) => {
          finishOld = async () => {
            await route
              .fulfill({
                json: {
                  data: {
                    retired: 1,
                    examined: 20,
                    nextCursor: { resourceId, ownerId: staffOwner },
                  },
                },
              })
              .catch(() => {});
            resolve();
          };
        });
      return route.fulfill({
        json: { data: { retired: 0, examined: 0, nextCursor: null } },
      });
    }
    if (path.endsWith("/admin/exam-observation-reviews")) {
      const { summary: _, ...item } = review.case;
      return route.fulfill({ json: { data: [item] } });
    }
    if (path.endsWith("/admin/ranked-observation-reviews"))
      return route.fulfill({ json: { data: [] } });
    if (path.endsWith("/observations"))
      return route.fulfill({ json: { data: summary } });
    if (path.endsWith("/observation-review") && request.method() === "GET") {
      expect(url.searchParams.get("ownerId")).toBe(staffOwner);
      return route.fulfill({ json: { data: review } });
    }
    if (path.endsWith("/observation-review/actions")) {
      const body = request.postDataJSON() as ReviewCommand;
      commands.push(body);
      if (conflict) {
        conflict = false;
        review = {
          case: {
            ...review.case,
            state: "clarified",
            revision: 2,
            updatedAt: "2026-10-20T12:01:00Z",
          },
          actions: [
            ...review.actions,
            {
              action: "clarify",
              note: "Another administrator added context.",
              revision: 2,
              actorRole: "admin",
              createdAt: "2026-10-20T12:01:00Z",
            },
          ],
        };
        return route.fulfill({
          status: 409,
          json: {
            error: { code: "REVIEW_CHANGED", message: "Review changed." },
          },
        });
      }
      review = {
        case: {
          ...review.case,
          state: "clarified",
          revision: 3,
          updatedAt: "2026-10-20T12:02:00Z",
        },
        actions: [
          ...review.actions,
          {
            action: "clarify",
            note: body.note,
            revision: 3,
            actorRole: "admin",
            createdAt: "2026-10-20T12:02:00Z",
          },
        ],
      };
      return route.fulfill({ json: { data: { case: review.case } } });
    }
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto("/?view=review-admin");
  await page.locator(".review-queue button").click();
  const note = "The explanation is consistent with the recorded interruption.";
  await page.getByLabel("Review note", { exact: true }).fill(note);
  await page
    .getByRole("button", { name: "Mark clarified", exact: true })
    .click();
  await expect(page.locator(".review-history")).toContainText(
    "Another administrator added context.",
  );
  await expect(page.getByLabel("Review note", { exact: true })).toHaveValue(
    note,
  );
  await page
    .getByRole("button", { name: "Mark clarified", exact: true })
    .click();
  await expect(page.locator(".review-history")).toContainText(note);
  expect(commands.map((command) => command.expectedRevision)).toEqual([1, 2]);
  expect(commands[0]!.requestId).not.toBe(commands[1]!.requestId);
  expect(commands.every((command) => command.ownerId === staffOwner)).toBe(
    true,
  );
  await page.getByText("Manage older timing records", { exact: true }).click();
  await page
    .getByRole("button", { name: "Process next batch", exact: true })
    .click();
  await expect.poll(() => maintenance.length).toBe(1);
  await page
    .getByLabel("Examination reviews", { exact: true })
    .selectOption("matches");
  await expect(
    page.getByText("No review cases yet.", { exact: true }),
  ).toBeVisible();
  await finishOld();
  await expect(page.locator(".review-history")).toHaveCount(0);
  await page.getByText("Manage older timing records", { exact: true }).click();
  await page
    .getByRole("button", { name: "Process next batch", exact: true })
    .click();
  await expect.poll(() => maintenance.length).toBe(2);
  expect(maintenance[1]!.path).toContain(
    "/ranked-observation-reviews/retention",
  );
  expect(maintenance[1]!.body).toEqual({ limit: 20 });
});
