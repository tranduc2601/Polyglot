import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const base = process.env.CHAT_PARITY_URL ?? "http://127.0.0.1:5190";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const language of ["en", "zh"])
    for (const width of [375, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      await context.addInitScript(() => {
        localStorage.setItem("polyglot.presentation.active", "basic");
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement,
          type: string,
          ...args: any[]
        ) {
          return type.startsWith("webgl")
            ? null
            : (original as any).call(this, type, ...args);
        } as typeof original;
        const fetch = window.fetch.bind(window);
        (window as any).__chatResponseConsumed = false;
        window.fetch = async (input, init) => {
          const messagePost =
            init?.method === "POST" &&
            /\/rooms\/[^/]+\/messages$/.test(String(input));
          const response = await fetch(
            input,
            messagePost ? { ...init, signal: undefined } : init,
          );
          if (messagePost) {
            const json = response.json.bind(response);
            response.json = async () => {
              const body = await json();
              (window as any).__chatResponseConsumed = true;
              return body;
            };
          }
          return response;
        };
      });
      const roomIds = [
        "a0630000-0000-4000-8000-000000000011",
        "a0630000-0000-4000-8000-000000000012",
      ];
      let user = {
        id: "a0630000-0000-4000-8000-000000000001",
        name: "Chat fixture",
        email: "chat@example.invalid",
        role: "learner",
        uiLocale: "en",
        timezone: "Asia/Saigon",
        themeMode: "light",
        presentationMode: "basic",
        ageAssurance: "unverified",
        dateOfBirth: "2000-01-01",
      };
      const match = (index: number) => ({
        id: roomIds[index],
        partnerId: "a0630000-0000-4000-8000-000000000002",
        mode: "practice",
        language,
        state: "active",
        deadline: new Date(Date.now() + 3600000).toISOString(),
        questions: [],
      });
      let room = match(0),
        sendRequested = false,
        release!: () => void;
      const sendGate = new Promise<void>((done) => {
        release = done;
      });
      const writes: string[] = [],
        errors: string[] = [],
        unexpected: string[] = [];
      await context.route("**/*", async (route) => {
        const request = route.request(),
          url = new URL(request.url());
        if (url.origin !== base) {
          if (url.origin !== "https://fonts.googleapis.com")
            unexpected.push("external resource");
          return route.abort();
        }
        if (url.pathname === "/pinyin/lexicon.tsv")
          return route.fulfill({
            status: 503,
            body: "Dictionary fixture unavailable",
          });
        if (!url.pathname.startsWith("/api/")) return route.continue();
        const path = url.pathname.replace("/api/v1", "");
        if (request.method() !== "GET") writes.push(path);
        let data: unknown;
        if (path === "/me") data = user;
        else if (path === "/me/preferences" && request.method() === "PATCH") {
          user = { ...user, ...request.postDataJSON() };
          data = user;
        } else if (path === "/media/preferences")
          data = {
            revision: 0,
            preferences: {
              sendCamera: false,
              receiveCamera: false,
              microphone: false,
              recordingRequested: false,
            },
            warning: {
              day: "2026-10-25",
              timezone: "Asia/Saigon",
              suppressed: false,
            },
          };
        else if (path === "/matchmaking")
          data = { ticket: null, match: room, cooldownUntil: null };
        else if (path === "/matches/" + room.id) data = room;
        else if (
          path === "/rooms/" + roomIds[0] + "/messages" &&
          request.method() === "POST"
        ) {
          const body = request.postDataJSON();
          assert.match(body.clientId, /^[0-9a-f-]{36}$/i);
          assert.equal(body.text, "Pending old message");
          sendRequested = true;
          await sendGate;
          data = {};
        } else if (path === "/rooms/" + room.id + "/messages")
          data =
            room.id === roomIds[0]
              ? [
                  {
                    id: "a0630000-0000-4000-8000-000000000021",
                    userId: room.partnerId,
                    text: "Prior room only",
                    createdAt: new Date().toISOString(),
                  },
                ]
              : [];
        else if (
          path === "/rooms/" + roomIds[0] + "/skip" &&
          request.method() === "POST"
        ) {
          room = match(1);
          data = {};
        } else if (
          path === "/rooms/" + roomIds[1] + "/leave" &&
          request.method() === "POST"
        ) {
          room = { ...room, state: "finished" };
          data = {};
        } else {
          unexpected.push(request.method() + " " + path);
          return route.fulfill({
            status: 500,
            json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } },
          });
        }
        return route.fulfill({ json: { data } });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        await page.goto(base + "/#practice");
        const input = page.getByRole("textbox", {
          name: "Message",
          exact: true,
        });
        const log = page.getByRole("log");
        await expect(log).toContainText("Prior room only");
        await input.fill("Unsent room draft");
        const node = await input.elementHandle();
        for (const mode of ["cinematic", "basic"]) {
          await page
            .locator("[data-presentation-picker]")
            .first()
            .evaluate((node, mode) => {
              const select = node as HTMLSelectElement;
              select.value = mode;
              select.dispatchEvent(new Event("change", { bubbles: true }));
            }, mode);
          await expect(page.locator("html")).toHaveAttribute(
            "data-presentation-mode",
            mode,
          );
          await expect(input).toHaveValue("Unsent room draft");
          assert.ok(await node!.evaluate((node) => node.isConnected));
          await expect(log).toContainText("Prior room only");
        }
        await input.fill("Pending old message");
        await page.getByRole("button", { name: "Send", exact: true }).click();
        await expect.poll(() => sendRequested).toBe(true);
        await page
          .getByRole("button", { name: "Skip partner", exact: true })
          .click();
        await expect(input).toHaveValue("");
        await expect(log).not.toContainText("Prior room only");
        await expect(
          page.getByRole("button", { name: "Skip partner", exact: true }),
        ).toBeEnabled();
        await input.fill("New room draft");
        const settled = page.waitForResponse(
          (response) =>
            response.url().endsWith("/rooms/" + roomIds[0] + "/messages") &&
            response.request().method() === "POST",
        );
        release();
        const response = await settled;
        assert.equal(await response.finished(), null);
        await page.waitForFunction(
          () => (window as any).__chatResponseConsumed,
        );
        await page.evaluate(
          () =>
            new Promise<void>((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => done())),
            ),
        );
        await expect(input).toHaveValue("New room draft");
        await expect(log).not.toContainText("Prior room only");
        await page
          .getByRole("button", { name: "End session", exact: true })
          .click();
        await expect(page.getByRole("log")).toHaveCount(0);
        await expect(input).toHaveCount(0);
        const cached = await page.evaluate(() =>
          Object.values(localStorage).join("\n"),
        );
        assert.ok(
          !/Prior room only|Pending old message|New room draft/.test(cached),
        );
        assert.deepEqual(writes, [
          "/me/preferences",
          "/me/preferences",
          "/rooms/" + roomIds[0] + "/messages",
          "/rooms/" + roomIds[0] + "/skip",
          "/rooms/" + roomIds[1] + "/leave",
        ]);
        assert.deepEqual(errors, []);
        assert.deepEqual(unexpected, []);
        results.push({
          language,
          width,
          passed: true,
          sameInputAcrossModes: true,
          freshRoomForSamePartner: true,
          lateOldSendRetainsNewDraft: true,
          endedChatCleared: true,
        });
      } catch (error) {
        results.push({
          language,
          width,
          passed: false,
          error: String(error),
          writes,
          errors,
          unexpected,
        });
      } finally {
        release();
        await context.close();
        writeFileSync(
          resolve(out, "results.json"),
          JSON.stringify(results, null, 2),
        );
      }
    }
} finally {
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
assert.equal(results.length, 4);
assert.ok(results.every((row) => row.passed));
