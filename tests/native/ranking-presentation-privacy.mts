import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { openDatabase } from "../../packages/runtime/database.js";
import { signAssertion } from "../../packages/runtime/security.js";
import { createCommunityApp } from "../../apps/community/app.js";
import { rankingCopy } from "../../apps/web/src/ranking-copy.js";
import { translator } from "../../apps/web/src/i18n.js";

const base = process.env.RANKING_PRIVACY_URL ?? "http://127.0.0.1:5189";
assert.ok(["http://127.0.0.1:5189", "http://127.0.0.1:5190"].includes(base));
const out = resolve(process.argv[2]!);
mkdirSync(out, { recursive: true });
const secret = "Owned ephemeral ranking QA assertion secret, no production use";
const db = await openDatabase({ name: "native-ranking-privacy" });
assert.equal(db.mode, "embedded");
const app = await createCommunityApp({
  db, secret, authorize: async principal => principal,
  media: { enabled: false }, examObservations: { enabled: false },
});
const results: Record<string, unknown>[] = [];
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
});
try {
  for (const locale of ["vi", "en", "zh"] as const)
    for (const width of [375, 1280]) {
      const id = randomUUID(), name = "Named fixture " + locale + width;
      const headers = { authorization: "Bearer " + signAssertion({
        userId: id, sessionId: randomUUID(), role: "learner",
      }, secret) };
      const initialized = await app.inject({ method: "PUT", url: "/v1/rankings/preferences",
        headers, payload: { optIn: true, displayMode: "named", displayName: name, expectedRevision: 0 } });
      assert.equal(initialized.statusCode, 200);
      assert.equal(initialized.json().data.revision, 1);
      for (const [language, ruleset, points] of [
        ["en", "foundation-v1", 3], ["zh", "foundation-v1", 1], ["en", "unrelated-rules", 300],
      ]) await db.query(
        "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,$3,$4,1,$5)",
        [randomUUID(), id, language, ruleset, points],
      );
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        localStorage.setItem("polyglot.presentation.active", "basic");
        (window as any).__rankingLate = { aborted: false, consumed: false };
        const fetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
          const detach = (window as any).__detachRankingZh &&
            String(input).endsWith("/rankings?language=zh");
          if (detach) {
            (window as any).__detachRankingZh = false;
            init?.signal?.addEventListener("abort", () => {
              (window as any).__rankingLate.aborted = true;
            }, { once: true });
          }
          const response = await fetch(input, detach ? { ...init, signal: undefined } : init);
          if (detach) {
            const json = response.json.bind(response);
            response.json = async () => {
              const body = await json();
              (window as any).__rankingLate.consumed = true;
              return body;
            };
          }
          return response;
        };
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (
          this: HTMLCanvasElement, type: string, ...args: any[]
        ) {
          return type.startsWith("webgl") ? null : (original as any).call(this, type, ...args);
        } as typeof original;
      });
      let user = { id, name, email: "ranking@example.invalid", role: "learner", uiLocale: locale,
        timezone: "Asia/Saigon", themeMode: "light", presentationMode: "basic",
        ageAssurance: "unverified", dateOfBirth: "2000-01-01" };
      let release!: () => void, pending = false, held = false, rankingReads = 0;
      const gate = new Promise<void>(done => { release = done; });
      let holdZh = false, pendingZh = false, releaseZh!: () => void;
      const lateGate = new Promise<void>(done => { releaseZh = done; });
      const writes: { path: string; body: any }[] = [], cacheHeaders: string[] = [],
        unexpected: string[] = [], errors: string[] = [];
      const mutations: { body: any; data: any }[] = [];
      await context.route("**/*", async route => {
        const request = route.request(), url = new URL(request.url());
        if (url.origin !== base) {
          if (url.origin !== "https://fonts.googleapis.com") unexpected.push("external");
          return route.abort();
        }
        if (!url.pathname.startsWith("/api/")) return route.continue();
        const path = url.pathname.replace("/api/v1", "");
        if (request.method() !== "GET") writes.push({ path, body: request.postDataJSON() });
        if (path === "/me") return route.fulfill({ json: { data: user } });
        if (path === "/me/preferences" && request.method() === "PATCH") {
          user = { ...user, ...request.postDataJSON() };
          return route.fulfill({ json: { data: user } });
        }
        if ((path === "/rankings" || path === "/rankings/preferences") &&
            ["GET", "PUT"].includes(request.method())) {
          if (request.method() === "GET") rankingReads++;
          const body = request.method() === "PUT" ? request.postDataJSON() : undefined;
          const response = await app.inject({ method: request.method() as "GET" | "PUT",
            url: "/v1" + path + url.search, headers,
            ...(body === undefined ? {} : { payload: body }) });
          const cache = String(response.headers["cache-control"]);
          cacheHeaders.push(cache);
          assert.equal(response.statusCode, 200, response.body);
          assert.match(cache, /private.*no-store/);
          if (body) {
            mutations.push({ body, data: response.json().data });
            assert.ok(!response.body.includes(name) && !response.body.includes(id));
            if (!held) { held = true; pending = true; await gate; pending = false; }
          }
          if (holdZh && path === "/rankings" && url.searchParams.get("language") === "zh") {
            holdZh = false;
            pendingZh = true;
            await lateGate;
          }
          return route.fulfill({ status: response.statusCode, contentType: "application/json",
            headers: { "cache-control": cache }, body: response.body });
        }
        unexpected.push(request.method() + " " + path);
        return route.fulfill({ status: 500, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", error => errors.push(error.message));
      try {
        const t = translator(locale), copy = rankingCopy(locale);
        await page.goto(base + "/#rankings");
        const language = page.getByRole("combobox", { name: t("language"), exact: true });
        const identity = page.getByRole("combobox", { name: copy.identity, exact: true });
        const optIn = page.getByRole("checkbox", { name: t("optIn"), exact: true });
        const table = page.locator(".ranking-table");
        const expectBoard = async (label: string, points: number, languageName: string) => {
          await expect(table.locator("tbody tr")).toHaveCount(1);
          await expect(table.locator("tbody tr td").nth(1)).toHaveText(label);
          await expect(table.locator("tbody tr td").nth(2)).toHaveText(String(points));
          await expect(table.locator("tbody tr td").nth(3)).toHaveText("1");
          await expect(table.locator("caption")).toHaveText(languageName + " · " + copy.foundation);
        };
        await expectBoard(name, 3, copy.en);
        const identityNode = await identity.elementHandle();
        await language.selectOption("zh");
        await expectBoard(name, 1, copy.zh);
        await identity.selectOption("anonymous");
        await expect.poll(() => pending).toBe(true);
        await expect(table).toHaveCount(0);
        await expect(language).toBeDisabled();
        await expect(identity).toBeDisabled();
        await expect(optIn).toBeDisabled();
        const readsBefore = rankingReads;
        for (const mode of ["cinematic", "basic"]) {
          await page.locator("[data-presentation-picker]").first().selectOption(mode);
          await expect(page.locator("html")).toHaveAttribute("data-presentation-mode", mode);
          await expect(table).toHaveCount(0);
          await expect(identity).toBeDisabled();
          await expect(language).toHaveValue("zh");
          assert.ok(await identityNode!.evaluate(node => node.isConnected));
          assert.equal(rankingReads, readsBefore);
          assert.ok(pending);
        }
        release();
        await expect(identity).toHaveValue("anonymous");
        await expect(identity).toBeEnabled();
        const alias = mutations[0]!.data.anonymousLabel;
        assert.match(alias, /^Learner-[a-f0-9]{12}$/);
        await expectBoard(alias, 1, copy.zh);
        await expect(table).not.toContainText(name);
        await language.selectOption("en");
        await expectBoard(alias, 3, copy.en);
        holdZh = true;
        await page.evaluate(() => { (window as any).__detachRankingZh = true; });
        await language.selectOption("zh");
        await expect.poll(() => pendingZh).toBe(true);
        await expect(table).toHaveCount(0);
        await language.selectOption("en");
        await expectBoard(alias, 3, copy.en);
        releaseZh();
        await expect.poll(() => page.evaluate(() => (window as any).__rankingLate.consumed)).toBe(true);
        await page.evaluate(() => new Promise<void>(done =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        const late = await page.evaluate(() => (window as any).__rankingLate);
        assert.deepEqual(late, { aborted: true, consumed: true });
        await expect(language).toHaveValue("en");
        await expectBoard(alias, 3, copy.en);
        await expect(optIn).toBeChecked();
        await optIn.click();
        await expect(optIn).toBeEnabled();
        await expect(optIn).not.toBeChecked();
        await expect(table).toHaveCount(0);
        await optIn.click();
        await expect(optIn).toBeEnabled();
        await expect(optIn).toBeChecked();
        await expectBoard(alias, 3, copy.en);
        await page.reload();
        await expect(identity).toHaveValue("anonymous");
        await expect(optIn).toBeChecked();
        await expectBoard(alias, 3, copy.en);
        assert.deepEqual(mutations.map(row => row.body), [
          { optIn: true, displayMode: "anonymous", expectedRevision: 1 },
          { optIn: false, displayMode: "anonymous", expectedRevision: 2 },
          { optIn: true, displayMode: "anonymous", expectedRevision: 3 },
        ]);
        assert.deepEqual(mutations.map(row => row.data.revision), [2, 3, 4]);
        assert.ok(mutations.every(row => row.data.anonymousLabel === alias && row.data.displayName === alias));
        assert.deepEqual(writes.map(row => row.path), [
          "/rankings/preferences", "/me/preferences", "/me/preferences",
          "/rankings/preferences", "/rankings/preferences",
        ]);
        const stored = await db.query("SELECT language,ruleset,points FROM ranked_results WHERE user_id=$1 ORDER BY language,ruleset", [id]);
        assert.deepEqual(stored.rows, [
          { language: "en", ruleset: "foundation-v1", points: 3 },
          { language: "en", ruleset: "unrelated-rules", points: 300 },
          { language: "zh", ruleset: "foundation-v1", points: 1 },
        ]);
        assert.deepEqual(unexpected, []);
        assert.deepEqual(errors, []);
        results.push({ locale, width, passed: true, backend: "real community app.inject + ephemeral in-memory PGlite",
          anonymousAliasStable: true, revisions: [1, 2, 3, 4], languagePoints: { en: 3, zh: 1 },
          unrelatedRulesetPointsExcluded: 300, optOutPreservedResults: stored.rows.length,
          pendingModes: ["cinematic", "basic"], outOfOrderZhIgnored: late, cacheHeaders });
      } catch (error) {
        results.push({ locale, width, passed: false, error: String(error),
          writes, rankingReads, pending, unexpected, errors });
      } finally {
        release();
        releaseZh();
        await context.close();
        await db.query("UPDATE ranking_preferences SET opt_in=false WHERE user_id=$1", [id]);
        writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
      }
    }
} finally {
  await browser.close();
  await app.close();
  await db.close();
}
console.log(JSON.stringify({ cases: results.length, passed: results.filter(row => row.passed).length,
  failures: results.filter(row => !row.passed) }, null, 2));
assert.equal(results.length, 6);
assert.ok(results.every(row => row.passed));
