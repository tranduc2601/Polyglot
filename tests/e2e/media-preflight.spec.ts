import { test, expect, type Page } from "@playwright/test";
import {
  DEFAULT_MEDIA_PREFERENCES,
  type MediaPreferences,
} from "../../packages/contracts/media-consent.js";
import { translator } from "../../apps/web/src/i18n.js";
test.skip(
  !process.env.UNIT_FIXTURE,
  "Isolated native-device UI fixture; real Identity/Community and physical hardware gates are separate",
);

async function setup(
  page: Page,
  { saved = false, staleDay = false, holdAck = false } = {},
) {
  const state = {
    mediaUnavailable: false,
    queuePosts: 0,
    prefPosts: [] as { owner: string; body: any }[],
    acks: [] as any[],
    day: "2026-10-21",
    releaseAck: () => {},
  };
  const savedByOwner = new Map<
    string,
    { revision: number; preferences: MediaPreferences }
  >();
  savedByOwner.set("one", {
    revision: saved ? 2 : 0,
    preferences: {
      ...DEFAULT_MEDIA_PREFERENCES,
      sendCamera: saved,
      microphone: saved,
    },
  });
  let queued = false;
  await page.addInitScript(() => {
    const audit = {
      calls: 0,
      recorders: 0,
      streams: [] as MediaStream[],
      mode: "normal",
      finish: null as (() => void) | null,
    };
    Object.assign(window, { mediaAudit: audit });
    const native = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      audit.calls++;
      if (audit.mode === "deny")
        throw new DOMException("Denied", "NotAllowedError");
      const stream = await native(constraints);
      audit.streams.push(stream);
      if (audit.mode === "late")
        return new Promise<MediaStream>((resolve) => {
          audit.finish = () => resolve(stream);
        });
      return stream;
    };
    if (typeof MediaRecorder !== "undefined") {
      const Native = MediaRecorder;
      Object.assign(window, {
        MediaRecorder: class extends Native {
          constructor(stream: MediaStream, options?: MediaRecorderOptions) {
            super(stream, options);
            audit.recorders++;
          }
        },
      });
    }
  });
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname.replace("/api/v1", "");
    const owner = request.headers().cookie?.includes("fixtureOwner=two")
      ? "two"
      : "one";
    const current = savedByOwner.get(owner) ?? {
      revision: 0,
      preferences: { ...DEFAULT_MEDIA_PREFERENCES },
    };
    if (path === '/media/capabilities')
      return route.fulfill({json:{data:{enabled:!state.mediaUnavailable}}});
    if (path === "/media/preferences") {
      if (state.mediaUnavailable)
        return route.fulfill({
          status: 503,
          json: {
            error: { code: "MEDIA_UNAVAILABLE", message: "Unavailable" },
          },
        });
      if (request.method() === "PATCH") {
        const body = request.postDataJSON();
        state.prefPosts.push({ owner, body });
        if (body.expectedRevision !== current.revision)
          return route.fulfill({
            status: 409,
            json: {
              error: { code: "MEDIA_PREFERENCES_CHANGED", message: "Changed" },
            },
          });
        const next = {
          preferences: body.preferences,
          revision: current.revision + 1,
        };
        savedByOwner.set(owner, next);
        return route.fulfill({ json: { data: next } });
      }
      return route.fulfill({
        json: {
          data: {
            ...current,
            warning: {
              day: state.day,
              timezone: "Asia/Saigon",
              serverTime: "2026-10-20T19:00:00.000Z",
              expiresAt:
                state.day === "2026-10-21"
                  ? "2026-10-21T17:00:00.000Z"
                  : "2026-10-22T17:00:00.000Z",
              suppressed: false,
            },
          },
        },
      });
    }
    if (path === "/media/warning-ack") {
      const body = request.postDataJSON();
      state.acks.push(body);
      if (staleDay && state.acks.length === 1) {
        state.day = "2026-10-22";
        return route.fulfill({
          status: 409,
          json: {
            error: { code: "MEDIA_DAY_CHANGED", message: "Day changed" },
          },
        });
      }
      if (holdAck)
        await new Promise<void>((resolve) => {
          state.releaseAck = resolve;
        });
      return route.fulfill({
        json: {
          data: {
            day: state.day,
            timezone: "Asia/Saigon",
            expiresAt: "2026-10-22T17:00:00.000Z",
            suppressed: true,
          },
        },
      });
    }
    if (path === "/matchmaking") {
      if (request.method() === "POST") {
        state.queuePosts++;
        queued = true;
      }
      return route.fulfill({
        json: {
          data: {
            match: null,
            ticket: queued ? { state: "queued" } : null,
            cooldownUntil: null,
          },
        },
      });
    }
    return route.fulfill({ json: { data: [] } });
  });
  await page.goto("/?view=practice");
  await expect(
    page.getByRole("button", { name: "Turn on camera", exact: true }),
  ).toBeEnabled();
  return state;
}

test("saved desired choices never open devices until explicit use and unmount releases native fake tracks", async ({
  page,
}) => {
  await setup(page, { saved: true });
  await expect(
    page.getByRole("button", { name: "Use saved device choices" }),
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).mediaAudit.calls)).toBe(0);
  await page.getByRole("button", { name: "Use saved device choices" }).click();
  await expect(
    page.getByRole("button", { name: "Turn off camera", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Turn off microphone", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).mediaAudit.recorders)).toBe(
    0,
  );
  await page.getByRole("button", { name: "Unmount practice fixture" }).click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).mediaAudit.streams.every((s: MediaStream) =>
          s.getTracks().every((t) => t.readyState === "ended"),
        ),
      ),
    )
    .toBe(true);
});

test("late device permission after account switch is stopped and cannot save another account choice", async ({
  page,
}) => {
  const state = await setup(page);
  await page.evaluate(() => {
    (window as any).mediaAudit.mode = "late";
  });
  await page
    .getByRole("button", { name: "Turn on camera", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => typeof (window as any).mediaAudit.finish))
    .toBe("function");
  await page.getByLabel("Fixture account").selectOption("two");
  await expect(
    page.getByRole("button", { name: "Turn on camera", exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => {
    (window as any).mediaAudit.finish();
  });
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).mediaAudit.streams.every((s: MediaStream) =>
          s.getTracks().every((t) => t.readyState === "ended"),
        ),
      ),
    )
    .toBe(true);
  expect(state.prefPosts).toEqual([]);
  expect(await page.evaluate(() => (window as any).mediaAudit.recorders)).toBe(
    0,
  );
});

test("matching cancels unresolved device opening so late permission cannot turn camera on in queue", async ({
  page,
}) => {
  const state = await setup(page);
  await page.evaluate(() => {
    (window as any).mediaAudit.mode = "late";
  });
  await page
    .getByRole("button", { name: "Turn on camera", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => typeof (window as any).mediaAudit.finish))
    .toBe("function");
  await page
    .getByRole("button", { name: translator("en")("queue"), exact: true })
    .click();
  await expect.poll(() => state.queuePosts).toBe(1);
  await page.evaluate(() => {
    (window as any).mediaAudit.finish();
  });
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).mediaAudit.streams.every((s: MediaStream) =>
          s.getTracks().every((t) => t.readyState === "ended"),
        ),
      ),
    )
    .toBe(true);
  expect(state.prefPosts).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Turn on camera", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("turn off before matching stops devices before delayed daily acknowledgement and ignores Date2099", async ({
  page,
}) => {
  const state = await setup(page, { holdAck: true });
  await page
    .getByRole("button", { name: "Turn on microphone", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Turn off microphone", exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => {
    Date.now = () => 4070908800000;
  });
  await page
    .getByRole("button", { name: translator("en")("queue"), exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(state.queuePosts).toBe(0);
  await dialog.getByLabel("Don't remind me again today").check();
  await dialog.getByRole("button", { name: "Turn off and continue" }).click();
  await expect.poll(() => state.acks.length).toBe(1);
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).mediaAudit.streams.every((s: MediaStream) =>
          s.getTracks().every((t) => t.readyState === "ended"),
        ),
      ),
    )
    .toBe(true);
  expect(state.queuePosts).toBe(0);
  expect(state.acks[0]).toMatchObject({
    expectedDay: "2026-10-21",
    expectedTimezone: "Asia/Saigon",
  });
  state.releaseAck();
  await expect.poll(() => state.queuePosts).toBe(1);
  await expect(dialog).not.toBeVisible();
});

test("changed server day keeps confirmation open without silently acknowledging next day", async ({
  page,
}) => {
  const state = await setup(page, { staleDay: true });
  await page
    .getByRole("button", { name: "Turn on microphone", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Turn off microphone", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: translator("en")("queue"), exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Don't remind me again today").check();
  await dialog.getByRole("button", { name: "Keep on and continue" }).click();
  await expect(
    dialog.getByLabel("Don't remind me again today"),
  ).not.toBeChecked();
  expect(state.queuePosts).toBe(0);
  expect(state.acks.length).toBe(1);
  await dialog.getByLabel("Don't remind me again today").check();
  await dialog.getByRole("button", { name: "Keep on and continue" }).click();
  await expect.poll(() => state.queuePosts).toBe(1);
  expect(state.acks.map((x) => x.expectedDay)).toEqual([
    "2026-10-21",
    "2026-10-22",
  ]);
  await page.getByRole("button", { name: "Turn off devices" }).click();
});

test("optional media outage stops capture and retry restores controls without reopening devices", async ({
  page,
}) => {
  const state = await setup(page);
  await page
    .getByRole("button", { name: "Turn on microphone", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Turn off microphone", exact: true }),
  ).toBeEnabled();
  const writesBefore = state.prefPosts.length;
  const callsBefore = await page.evaluate(
    () => (window as any).mediaAudit.calls,
  );
  state.mediaUnavailable = true;
  await page
    .getByRole("button", { name: translator("en")("queue"), exact: true })
    .click();
  await expect.poll(() => state.queuePosts).toBe(1);
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).mediaAudit.streams.every((s: MediaStream) =>
          s.getTracks().every((t) => t.readyState === "ended"),
        ),
      ),
    )
    .toBe(true);
  state.mediaUnavailable = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Turn on microphone", exact: true }),
  ).toBeEnabled();
  expect(await page.evaluate(() => (window as any).mediaAudit.calls)).toBe(
    callsBefore,
  );
  expect(state.prefPosts.length).toBe(writesBefore);
});

test("device denial leaves track indicators off and all three UI locales fit320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await setup(page);
  await page.evaluate(() => {
    (window as any).mediaAudit.mode = "deny";
  });
  await page
    .getByRole("button", { name: "Turn on camera", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("permissions");
  for (const [locale, label] of [
    ["vi", "Bật camera"],
    ["zh", "开启摄像头"],
    ["en", "Turn on camera"],
  ]) {
    await page.getByLabel("Fixture UI locale").selectOption(locale!);
    await expect(
      page.getByRole("button", { name: label, exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .locator(".practice-media")
      .screenshot({
        path: test.info().outputPath(`media-preflight-${locale}-320.png`),
      });
  }
  expect(await page.evaluate(() => (window as any).mediaAudit.recorders)).toBe(
    0,
  );
});
