import test from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, type Route } from "@playwright/test";
import { DEFAULT_MEDIA_PREFERENCES } from "../../packages/contracts/media-consent.js";

test("P10 equal panels, icon controls and chat cancellation stay scoped to the active room", { timeout: 90000 }, async () => {
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    cacheDir: ".data/p10-layout-vite",
    optimizeDeps: { entries: ["tests/fixtures/media/main.tsx"], include: ["react-dom/client"] },
    plugins: [react(), { name: "p10-fixture", configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (req.url !== "/") return next();
        res.setHeader("Content-Type", "text/html");
        res.end(await vite.transformIndexHtml("/", '<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module">import "/apps/web/src/media-controls.css";import "/tests/fixtures/media/main.tsx";</script></body></html>'));
      });
    } }],
    server: { host: "127.0.0.1", port: 0, watch: null },
  });
  await server.listen();
  const address = server.httpServer!.address();
  assert.ok(address && typeof address === "object");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.E2E_BROWSER_PATH,
    channel: process.env.E2E_BROWSER_PATH ? undefined : "chrome" }).catch(async (error) => {
    await server.close();
    throw error;
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => console.error("P10 fixture:", error.message));
  const room = (id: string, state = "active") => ({ id, state, mode: "practice", language: "zh", partnerId: "peer", deadline: "2099-01-01T00:00:00Z", questions: [] });
  let match = room("22222222-2222-4222-8222-222222222221");
  let sendHeld: Route | null = null, leaveHeld: Route | null = null, skipCount = 0;
  let messagePosts = 0;
  const rows = new Map<string, { id: string; userId: string; text: string; createdAt: string }[]>([
    ["22222222-2222-4222-8222-222222222221", [{ id: "message-one", userId: "peer", text: "Only room one", createdAt: "2026-10-24T00:00:00Z" }]],
  ]);
  try {
    console.log("P10 fixture browser ready");
    await page.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
      const fulfill = (data: unknown) => route.fulfill({ json: { data } });
      if (path === "/me") return fulfill({ id: "11111111-1111-4111-8111-111111111111", name: "Learner", email: "fixture@example.invalid", role: "learner", uiLocale: "en", timezone: "Asia/Saigon", ageAssurance: "unverified", dateOfBirth: "2000-01-01" });
      if (path === "/media/preferences") return fulfill({ preferences: DEFAULT_MEDIA_PREFERENCES, revision: 0, warning: { day: "2026-10-24", timezone: "Asia/Saigon", serverTime: "2026-10-24T00:00:00Z", expiresAt: "2026-10-25T00:00:00Z", suppressed: true } });
      if (path.endsWith("/media/session")) {
        const epoch = route.request().method() === "POST" ? route.request().postDataJSON().sessionEpoch : new URL(route.request().url()).searchParams.get("sessionEpoch");
        const ownerId = "11111111-1111-4111-8111-111111111111";
        return fulfill({ roomId: path.split("/")[2], ownerId, sessionEpoch: epoch, state: "active", consentRevision: 1,
          polite: true, serverTime: new Date().toISOString(), leaseUntil: new Date(Date.now() + 15000).toISOString(),
          participants: [{ userId: ownerId, sessionEpoch: epoch }], peer: null, recording: null });
      }
      if (path === "/matchmaking") return fulfill({ match, ticket: null, cooldownUntil: null });
      if (path === `/matches/${match.id}`) return fulfill(match);
      if (path.endsWith("/messages")) {
        const id = path.split("/")[2]!;
        if (route.request().method() === "POST") {
          messagePosts++;
          if (messagePosts === 1) { sendHeld = route; return; }
          return fulfill({});
        }
        return fulfill(rows.get(id) ?? []);
      }
      if (path.endsWith("/leave")) { leaveHeld = route; return; }
      if (path.endsWith("/skip")) { skipCount++; match = room("22222222-2222-4222-8222-222222222224"); return fulfill({}); }
      return fulfill([]);
    });
    await page.goto(`http://127.0.0.1:${address.port}/`);
    console.log("P10 fixture page loaded");
    await page.locator(".practice-chat-card").waitFor({ timeout: 60000 });
    await page.locator(".practice-media-control-row button").first().waitFor();
    const remote = await page.locator(".practice-media-remote").boundingBox();
    const local = await page.locator(".practice-media-local").boundingBox();
    assert.ok(remote && local && remote.x < local.x && Math.abs(remote.width - local.width) < 1 && remote.width > 400);
    const toolbar = await page.locator(".practice-media-control-row").boundingBox();
    const chat = await page.locator(".practice-chat-card").boundingBox();
    assert.ok(toolbar && chat && toolbar.y >= remote.y + remote.height && chat.y > toolbar.y + toolbar.height);
    assert.deepEqual(await page.locator(".practice-media-control-row button").allTextContents(), Array(await page.locator(".practice-media-control-row button").count()).fill(""));
    const recordingSummary = page.locator('summary[aria-label="Recording controls"]');
    const requestRecord = page.getByRole("button", { name: "Ask to record", exact: true });
    assert.equal(await requestRecord.isVisible(), false);
    await recordingSummary.click();
    assert.equal(await requestRecord.isVisible(), true);
    await recordingSummary.press("Enter");
    assert.equal(await requestRecord.isVisible(), false);
    await page.getByRole("button", { name: "Connect call", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".practice-media-heading > span")?.textContent === "Waiting for partner");
    assert.equal(await page.getByRole("button", { name: "End call", exact: true }).count(), 0);
    assert.equal(await page.getByRole("button", { name: "End session", exact: true }).count(), 1);
    const input = page.getByRole("textbox", { name: "Message", exact: true });
    await input.fill("Late old send");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".message-compose button.primary")?.hasAttribute("disabled"));
    await page.getByRole("button", { name: "End session", exact: true }).click();
    assert.equal(await page.locator(".practice-chat-card").count(), 0, "chat must clear before leave acknowledgement");
    assert.ok(leaveHeld);
    match = room("22222222-2222-4222-8222-222222222222");
    await (leaveHeld as Route).fulfill({ json: { data: {} } });
    await page.locator(".practice-chat-card").waitFor();
    assert.equal(await input.inputValue(), "");
    assert.doesNotMatch(await page.locator(".messages").innerText(), /Only room one|Late old send/);
    if (sendHeld) await (sendHeld as Route).fulfill({ json: { data: {} } }).catch(() => {});
    await input.fill("ni");
    await input.dispatchEvent("compositionstart");
    match = room("22222222-2222-4222-8222-222222222222", "finished");
    await page.locator(".practice-chat-card").waitFor({ state: "detached", timeout: 6000 });
    match = room("22222222-2222-4222-8222-222222222223");
    await page.locator(".practice-chat-card").waitFor({ timeout: 6000 });
    assert.equal(await input.inputValue(), "");
    await input.fill("Fresh room message");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.waitForFunction(() => (document.querySelector('.message-compose input') as HTMLInputElement)?.value === "");
    assert.equal(messagePosts, 2, "room change resets stale native IME composition guard");
    await input.fill("Discard on skip");
    await page.getByRole("button", { name: "Skip partner", exact: true }).click();
    await page.waitForFunction(() => (document.querySelector('.message-compose input') as HTMLInputElement)?.value === "");
    assert.equal(skipCount, 1);
    await page.setViewportSize({ width: 390, height: 844 });
    const smallRemote = await page.locator(".practice-media-remote").boundingBox();
    const smallLocal = await page.locator(".practice-media-local").boundingBox();
    assert.ok(smallRemote && smallLocal && smallRemote.x < smallLocal.x && Math.abs(smallRemote.width - smallLocal.width) < 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mkdir(".data/p10-layout-evidence", { recursive: true });
    await page.screenshot({ path: ".data/p10-layout-evidence/mobile390.png", fullPage: true });
  } catch (error) {
    console.error("P10 fixture failure:", error);
    throw error;
  } finally {
    await browser.close();
    await server.close();
  }
});
