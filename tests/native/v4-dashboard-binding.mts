import assert from "node:assert/strict";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const root = resolve("apps/web/src").replaceAll("\\", "/");
const source = `import React,{useState}from'react';import{createRoot}from'react-dom/client';import{AppContext}from'${root}/context.tsx';import{Dashboard}from'${root}/study.tsx';function Probe(){const[path,go]=useState('');return <AppContext.Provider value={{locale:'en',user:{id:'fixture',name:'Fixture'},go,revision:0,t:key=>key,activeCourseLanguage:'en'}}><output>{path}</output><Dashboard/></AppContext.Provider>};createRoot(document.getElementById('root')).render(<Probe/>);`;
const built = await build({ configFile: false, logLevel: "error", plugins: [react(), { name: "dashboard-probe", resolveId: id => id === "virtual:dashboard" ? "\0dashboard.tsx" : undefined, load: id => id === "\0dashboard.tsx" ? source : undefined }], build: { write: false, minify: true, rolldownOptions: { input: "virtual:dashboard" } } });
const result = Array.isArray(built) ? built[0]! : built;
if (!("output" in result)) throw Error("No bundle");
const entry = result.output.find(item => item.type === "chunk" && item.isEntry)!;
const server = createServer((req, res) => { if (req.url === "/") { res.setHeader("content-type", "text/html"); res.end(`<div id="root"></div><script type="module" src="/${entry.fileName}"></script>`); } else { const item = result.output.find(item => "/" + item.fileName === req.url); res.setHeader("content-type", "text/javascript"); if (item?.type === "chunk") res.end(item.code); else { res.statusCode = 404; res.end(); } } });
await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`, reports: object[] = [];
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  for (const kind of ["none", "placement-required", "ready"]) {
    const context = await browser.newContext(), page = await context.newPage(), requests: string[] = [];
    const title = { en: "Published fixture", vi: "Khóa thật", zh: "课程" };
    const enrollment = { id: "fixture", enrollmentId: "fixture", courseId: "published-course", language: "en", title, goals: [], completedLessons: [], status: kind, review: [], weakSkills: [], next: kind === "ready" ? { id: "published-current-lesson", title } : null };
    await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.route("**/api/v1/**", route => {
      const path = new URL(route.request().url()).pathname;
      requests.push(path);
      const data = path.endsWith("/dashboard") ? { enrollments: kind === "none" ? [] : [enrollment], completed: 0, studySessions: 0, streak: 0, activeDays: [], serverTime: new Date().toISOString() }
        : path.endsWith("/study-plan") ? { day: "2026-10-28", enrollments: kind === "none" ? [] : [enrollment] }
        : path.includes("/lessons/") ? { id: path.split("/").at(-1), title, text: "Published fixture text", vocabulary: [], unit: null }
        : path.endsWith("/srs/deck") ? { items: [], dueCount: 0, newCount: 0, totalCount: 0 } : [];
      return route.fulfill({ json: { data } });
    });
    try {
      await page.goto(base, { waitUntil: "networkidle" });
      await page.locator(".direct-action-deck").waitFor();
      const expected = kind === "ready" ? ["/api/v1/lessons/published-current-lesson"] : [];
      assert.deepEqual(requests.filter(path => path.includes("/lessons/")), expected, "Dashboard must never fetch a guessed or inaccessible lesson while waiting for authoritative plan data");
      reports.push({ kind, requests, passed: true });
    } catch (error) { reports.push({ kind, requests, passed: false, error: String(error) }); }
    await context.close();
  }
  await mkdir("docs/v4-evidence/checks", { recursive: true });
  await writeFile("docs/v4-evidence/checks/dashboard-binding.json", JSON.stringify({ at: new Date().toISOString(), reports }, null, 2) + "\n");
  console.log(JSON.stringify(reports));
  assert.ok(reports.every((report: any) => report.passed));
} finally { await browser.close(); await new Promise<void>((done, reject) => server.close(error => error ? reject(error) : done())); }
