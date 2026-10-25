import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/media-presentation-parity");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: [
    "--disable-gpu",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const results: any[] = [];
const makeUser = (suffix: string) => ({
  id: "a0500000-0000-4000-8000-00000000000" + suffix,
  name: "Permission" + suffix,
  email: "permission" + suffix + "@example.invalid",
  role: "learner",
  uiLocale: "en",
  timezone: "Asia/Saigon",
  ageAssurance: "unverified",
  dateOfBirth: "2000-01-01",
  themeMode: "light",
  presentationMode: "basic",
});
try {
  for (const kind of [
    "retain-and-release",
    "route-before-release",
    "account-before-release",
    "deny-and-retry",
  ]) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
    });
    await context.addInitScript({
      content: `
localStorage.clear(); localStorage.setItem('polyglot.locale','en');
const audit={calls:0,recorders:0,streams:[],mode:'hold',finish:null};
window.mediaParity=audit;
const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia=async function(constraints){
  audit.calls++;
  if(audit.mode==='deny')throw new DOMException('Fixture denial','NotAllowedError');
  const stream=await native(constraints); audit.streams.push(stream);
  if(audit.mode==='hold')return new Promise(resolve=>{audit.finish=()=>resolve(stream);});
  return stream;
};
if(window.MediaRecorder)window.MediaRecorder=new Proxy(window.MediaRecorder,{construct(target,args){audit.recorders++;return Reflect.construct(target,args);}});
const getContext=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:getContext.call(this,type,...args);};
`,
    });
    const a = makeUser("1"),
      b = makeUser("2");
    let current: any = a;
    const preferences = new Map<string, any>(),
      writes: any[] = [],
      unexpected: string[] = [],
      errors: string[] = [];
    const defaults = {
      sendCamera: false,
      receiveCamera: false,
      microphone: false,
      recordingRequested: false,
    };
    await context.route("**/api/v1/**", async (route) => {
      const request = route.request(),
        path = new URL(request.url()).pathname.replace("/api/v1", "");
      let data: any;
      if (path === "/me") {
        if (!current)
          return route.fulfill({
            status: 401,
            json: { error: { code: "UNAUTHENTICATED", message: "Fixture" } },
          });
        data = current;
      } else if (path === "/auth/logout") {
        current = null;
        data = {};
      } else if (path === "/auth/login") {
        current = b;
        data = { user: b };
      } else if (path === "/me/preferences") {
        current = { ...current, ...request.postDataJSON() };
        data = current;
      } else if (path === "/media/preferences") {
        const prior = preferences.get(current.id) ?? {
          revision: 0,
          preferences: { ...defaults },
        };
        if (request.method() === "PATCH") {
          const body = request.postDataJSON();
          assert.equal(body.expectedRevision, prior.revision);
          writes.push({ owner: current.id, preferences: body.preferences });
          data = {
            revision: prior.revision + 1,
            preferences: body.preferences,
          };
          preferences.set(current.id, data);
        } else
          data = {
            ...prior,
            warning: {
              day: "2026-10-25",
              timezone: "Asia/Saigon",
              suppressed: false,
            },
          };
      } else if (path === "/matchmaking")
        data = { ticket: null, match: null, cooldownUntil: null };
      else if (path === "/attempts/active") data = null;
      else if (path === "/courses" || path === "/enrollments") data = [];
      else if (path === "/dashboard")
        data = {
          enrollments: [],
          completed: 0,
          studySessions: 0,
          streak: 0,
          dueReview: 0,
          activeDays: [],
          streakTimezone: "Asia/Saigon",
          serverTime: new Date().toISOString(),
        };
      else if (path === "/study-plan")
        data = {
          enrollments: [],
          enrollmentLimit: 20,
          timezone: "Asia/Saigon",
          day: "2026-10-25",
          serverTime: new Date().toISOString(),
        };
      else {
        if (request.method() !== "GET") unexpected.push(path);
        return route.fulfill({
          status: 404,
          json: {
            error: { code: "NOT_FOUND", message: "Outside fixture scope" },
          },
        });
      }
      return route.fulfill({ json: { data } });
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(String(error)));
    const on = () =>
      page.getByRole("button", { name: "Turn on microphone", exact: true });
    const off = () =>
      page.getByRole("button", { name: "Turn off microphone", exact: true });
    const stopped = async () =>
      expect
        .poll(() =>
          page.evaluate(() =>
            (window as any).mediaParity.streams.every((stream: MediaStream) =>
              stream.getTracks().every((track) => track.readyState === "ended"),
            ),
          ),
        )
        .toBe(true);
    const modes = async () => {
      for (const mode of ["cinematic", "basic"]) {
        const picker = page.locator("[data-presentation-picker]").first();
        await expect(picker).toBeEnabled();
        await picker.selectOption(mode);
        await expect(picker).toHaveValue(mode);
        await expect(picker).toBeEnabled();
        assert.ok(
          await page.evaluate(
            () =>
              (window as any).mediaParityNode ===
              document.querySelector(".practice-media"),
          ),
        );
      }
    };
    try {
      await page.goto(
        (process.env.DEFERRED_BASE_URL ?? "http://127.0.0.1:5189") +
          "/#practice",
      );
      await expect(on()).toBeEnabled();
      await page.evaluate(() => {
        (window as any).mediaParityNode =
          document.querySelector(".practice-media");
      });
      if (kind === "deny-and-retry") {
        await page.evaluate(() => {
          (window as any).mediaParity.mode = "deny";
        });
        await on().click();
        await expect(
          page.locator(".practice-media [role=alert]"),
        ).toBeVisible();
        await expect(on()).toHaveAttribute("aria-pressed", "false");
        await modes();
        assert.equal(writes.length, 0);
        await page.evaluate(() => {
          (window as any).mediaParity.mode = "normal";
        });
        await on().click();
        await expect(off()).toBeEnabled();
        await expect.poll(() => writes.length).toBe(1);
        await off().click();
        await expect(on()).toBeEnabled();
        await stopped();
        await expect.poll(() => writes.length).toBe(2);
      } else {
        await on().click();
        await expect
          .poll(() =>
            page.evaluate(() => typeof (window as any).mediaParity.finish),
          )
          .toBe("function");
        await modes();
        assert.equal(writes.length, 0);
        assert.equal(
          await page.evaluate(() => (window as any).mediaParity.calls),
          1,
        );
        if (kind === "retain-and-release") {
          await page.evaluate(() => (window as any).mediaParity.finish());
          await expect(off()).toBeEnabled();
          await expect.poll(() => writes.length).toBe(1);
          await modes();
          await expect(off()).toHaveAttribute("aria-pressed", "true");
          assert.ok(
            await page.evaluate(() =>
              (window as any).mediaParity.streams.every((stream: MediaStream) =>
                stream
                  .getTracks()
                  .every((track) => track.readyState === "live"),
              ),
            ),
          );
          await page.evaluate(() => {
            location.hash = "courses";
          });
          await expect(page.locator(".practice-media")).toHaveCount(0);
          await stopped();
          assert.equal(writes.length, 1);
        } else {
          if (kind === "route-before-release") {
            await page.evaluate(() => {
              location.hash = "courses";
            });
            await expect(page.locator(".practice-media")).toHaveCount(0);
          } else {
            await page.locator(".sidebar-footer button").click();
            await expect(page.locator(".auth-layout")).toBeVisible();
            await page.locator('.auth-form input[type="email"]').fill(b.email);
            await page
              .locator('.auth-form input[type="password"]')
              .fill("Permission-fixture-only-2026");
            await page.locator(".auth-form form button").last().click();
            await expect(page.locator(".sidebar-footer strong")).toHaveText(
              b.name,
            );
            await page.evaluate(() => {
              location.hash = "practice";
            });
            await expect(on()).toBeEnabled();
          }
          await page.evaluate(() => (window as any).mediaParity.finish());
          await stopped();
          assert.equal(writes.length, 0);
          if (kind === "account-before-release")
            await expect(on()).toHaveAttribute("aria-pressed", "false");
        }
      }
      const audit = await page.evaluate(() => ({
        calls: (window as any).mediaParity.calls,
        recorders: (window as any).mediaParity.recorders,
        streams: (window as any).mediaParity.streams.length,
      }));
      assert.equal(audit.calls, kind === "deny-and-retry" ? 2 : 1);
      assert.equal(audit.streams, 1);
      assert.equal(audit.recorders, 0);
      assert.ok(writes.every((row) => row.owner === a.id));
      assert.deepEqual(unexpected, []);
      assert.deepEqual(errors, []);
      results.push({
        kind,
        passed: true,
        ...audit,
        preferenceWrites: writes.length,
        nativeFakeDevices: true,
        physicalPermissions: false,
      });
    } catch (error) {
      results.push({
        kind,
        passed: false,
        error: String(error),
        errors,
        unexpected,
        preferenceWrites: writes.length,
      });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === 4 && results.every((row) => row.passed));
