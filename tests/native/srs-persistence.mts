import assert from "node:assert/strict";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { createServer } from "node:http";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const root = resolve("apps/web/src").replaceAll("\\", "/");
const source = `import React from 'react';import{createRoot}from'react-dom/client';import{AppContext}from'${root}/context.tsx';import{DailyStudyPlan}from'${root}/daily-study-plan.tsx';createRoot(document.getElementById('root')).render(<AppContext.Provider value={{locale:'en',user:{id:'fixture'},t:key=>key,go:()=>{},revision:0}}><DailyStudyPlan/></AppContext.Provider>);`;
const built = await build({ configFile: false, logLevel: "error", plugins: [react(), { name: "srs-persistence", resolveId: id => id === "virtual:probe" ? "\0probe.tsx" : undefined, load: id => id === "\0probe.tsx" ? source : undefined }], build: { write: false, minify: true, rolldownOptions: { input: "virtual:probe" } } });
const output = Array.isArray(built) ? built[0]! : built;
if (!("output" in output)) throw Error("No bundle");
const entry = output.output.find(item => item.type === "chunk" && item.isEntry)!;
const server = createServer((req, res) => { if (req.url === "/") { res.setHeader("content-type", "text/html"); res.end(`<div id="root"></div><script type="module" src="/${entry.fileName}"></script>`); } else { const chunk = output.output.find(item => "/" + item.fileName === req.url); res.setHeader("content-type", "text/javascript"); if (chunk?.type === "chunk") res.end(chunk.code); else { res.statusCode = 404; res.end(); } } });
await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const context = await browser.newContext(), page = await context.newPage(), commands: any[] = [], errors: string[] = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => errors.push(error.message));
  await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const title = { en: "Real course", vi: "Khóa thật", zh: "课程" };
  const card = { itemId: "a".repeat(64), courseId: "real-course", lessonId: "real-lesson", lessonVersion: 1, language: "en", term: "SERVER-ONLY-WORD", meaning: title, intervalDays: 0, stability: 0, difficulty: 5, dueAt: new Date().toISOString(), reviewCount: 0, algorithm: "fsrs-lite-v1" };
  let committed = false, eligibility = "ready", rejectStale = false;
  const requested: string[] = [];
  await context.route("**/api/v1/**", async route => {
    const url = new URL(route.request().url());
    requested.push(url.pathname);
    if (url.pathname.endsWith("/study-plan")) return route.fulfill({ json: { data: { day: "2026-10-27", timezone: "UTC", enrollments: eligibility === "none" ? [] : [{ enrollmentId: "fixture", courseId: "real-course", language: "en", title, status: eligibility, next: eligibility === "complete" ? null : { id: "real-lesson", title }, review: [], weakSkills: [] }] } } });
    if (url.pathname.includes("/lessons/")) return route.fulfill({ json: { data: { id: "real-lesson", vocabulary: [{ term: "LOCAL-LESSON-WORD", meaning: title }], targetCharacters: [], text: "" } } });
    if (url.pathname.endsWith("/srs/deck")) return route.fulfill({ json: { data: { serverTime: new Date().toISOString(), items: committed ? [] : [card], dueCount: 0, newCount: committed ? 0 : 1, totalCount: committed ? 0 : 1 } } });
    if (url.pathname.endsWith("/srs/review")) {
      commands.push(route.request().postDataJSON());
      committed = true;
      if (rejectStale) return route.fulfill({status:409,json:{error:{code:"SRS_NOT_DUE",message:"Card reviewed in another tab"}}});
      if (commands.length === 1) return route.abort("failed");
      return route.fulfill({ json: { data: { ...card, reviewCount: 1, intervalDays: 3 } } });
    }
    return route.fulfill({ status: 404, json: { error: { code: "UNEXPECTED_FIXTURE_REQUEST" } } });
  });
  await page.goto(base);
  await page.locator(".srs-main-term").filter({ hasText: "SERVER-ONLY-WORD" }).waitFor();
  assert.equal(await page.getByText("LOCAL-LESSON-WORD", { exact: true }).count(), 0, "Never replace the persistent deck with local/filler cards");
  await page.locator(".srs-rate-easy").click();
  await page.getByTestId("srs-review-error").waitFor();
  assert.equal(commands.length, 1);
  assert.equal(await page.locator(".srs-complete-card").count(), 0, "Lost response must not advance the card");
  await page.getByTestId("srs-review-retry").click();
  await page.locator(".srs-complete-card").waitFor();
  assert.equal(commands.length, 2);
  assert.deepEqual(commands[1], commands[0], "Retry must preserve request ID and rating after a lost server response");
  assert.equal(commands[0].rating, "good");
  await page.reload();
  await page.getByTestId("srs-deck-empty").waitFor();
  assert.equal(await page.locator(".srs-main-term").count(), 0, "Reload respects server due state without filler");
  committed = false; rejectStale = true;
  await page.reload();
  await page.locator(".srs-main-term").waitFor();
  await page.locator(".srs-rate-easy").click();
  await page.getByTestId("srs-deck-empty").waitFor();
  assert.equal(await page.getByTestId("srs-review-retry").count(),0,"A definitive stale-card rejection refreshes the deck rather than trapping an impossible retry");
  rejectStale = false;
  const gateCases: object[] = [];
  for (const status of ["none", "placement-required", "course-access-required", "complete"]) {
    eligibility = status;
    const start = requested.length;
    await page.reload();
    await page.locator(".daily-plan time").waitFor();
    if (status === "complete") await page.getByTestId("srs-deck-empty").waitFor();
    else assert.equal(await page.getByTestId("quick-srs-warmup").count(), 0);
    const fresh = requested.slice(start);
    assert.equal(fresh.filter(path => path.includes("/lessons/")).length, 0, "No guessed lesson fetches are needed with the authoritative persistent deck");
    assert.equal(fresh.filter(path => path.endsWith("/srs/deck")).length, status === "complete" ? 1 : 0);
    gateCases.push({ status, requests: fresh, passed: true });
  }
  assert.deepEqual(errors, []);
  await mkdir("docs/v4-evidence/checks", { recursive: true });
  const receipt = { at: new Date().toISOString(), scope: "Native actual DailyStudyPlan, isolated protocol fixture; backend persistence separately tested", commands, staleCardRecovery:true, gateCases, errors, passed: true };
  await writeFile("docs/v4-evidence/checks/srs-persistence-native.json", JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify(receipt));
} finally { await browser.close(); await new Promise<void>((done, reject) => server.close(error => error ? reject(error) : done())); }
