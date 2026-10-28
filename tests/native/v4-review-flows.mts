import assert from "node:assert/strict";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { evaluateMockSubjective } from "../../apps/learning/mock-subjective-rubric.js";
import type { CompiledTestbankForm } from "../../apps/learning/testbank-store.js";

const root = resolve("apps/web/src").replaceAll("\\", "/"), id = "b".repeat(32);
const feedback = evaluateMockSubjective({ language: "en", subjectiveTasks: [{ id: "t", kind: "writing", prompt: "At least 3 words.", assessed: false }], solutionMarkdown: "Key points: **quantum correction**.", questions: [] } as unknown as CompiledTestbankForm, { t: "Quantum correction works." });
const source = `import React,{useState}from'react';import{createRoot}from'react-dom/client';import{AppContext}from'${root}/context.tsx';import{SpatialReviewActions}from'${root}/spatial-review-actions.tsx';import{MistakeClinicPage}from'${root}/mistake-clinic.tsx';import{MockSubjectiveFeedback}from'${root}/mock-subjective-feedback.tsx';function Probe(){const[path,go]=useState('');return <AppContext.Provider value={{locale:'en',user:{id:'fixture'},go,revision:0,t:key=>key}}><SpatialReviewActions userId="fixture" locale="en" go={go}/><output>{path}</output>{path.startsWith('clinic')?<MistakeClinicPage key={path} id={path.split('/')[1]}/>:<MockSubjectiveFeedback feedback={${JSON.stringify(feedback)}}/>}</AppContext.Provider>};createRoot(document.getElementById('root')).render(<Probe/>);`;
const built = await build({ configFile: false, logLevel: "error", plugins: [react(), { name: "review-probe", resolveId: id => id === "virtual:review" ? "\0review.tsx" : undefined, load: id => id === "\0review.tsx" ? source : undefined }], build: { write: false, minify: true, rolldownOptions: { input: "virtual:review" } } });
const result = Array.isArray(built) ? built[0]! : built;
if (!("output" in result)) throw Error("No bundle");
const entry = result.output.find(item => item.type === "chunk" && item.isEntry)!;
const server = createServer((req, res) => { if (req.url === "/") { res.setHeader("content-type", "text/html"); res.end(`<meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/${entry.fileName}"></script>`); } else { const item = result.output.find(item => "/" + item.fileName === req.url); res.setHeader("content-type", "text/javascript"); if (item?.type === "chunk") res.end(item.code); else { res.statusCode = 404; res.end(); } } });
await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 } }), page = await context.newPage(), errors: string[] = [], requests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await context.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const item = { id, sourceType: "lesson", sourceId: "dummy-attempt", sourceItemId: "q1", language: "en", skill: "typing", prompt: "Complete the sentence: I ___ a student.", context:{text:"Pinned original passage for this exercise."},options:["I are a student.","I am a student."], learnerAnswer: "I are a student.", answerKnown: true, expectedAnswer: "I am a student.", rationale: "Use am with I.", retryRoute: `clinic/${id}`, sourceRoute: "lesson/real-lesson", occurredAt: new Date().toISOString() };
  let resolved = false;
  await context.route("**/api/v1/**", route => {
    const path = new URL(route.request().url()).pathname;
    requests.push(path);
    const data = path.endsWith("/srs/deck") ? { dueCount: 7, newCount: 0, totalCount: 7, items: [], serverTime: new Date().toISOString() }
      : path.endsWith("/resolve") ? (resolved = true, { id, resolvedAt: new Date().toISOString() })
      : path.endsWith("/" + id) ? item : { totalCount: resolved ? 2 : 3, items: resolved ? [] : [item] };
    return route.fulfill({ json: { data } });
  });
  await page.goto(base);
  await page.getByTestId("spatial-srs-count").filter({ hasText: "7" }).waitFor();
  await page.getByTestId("spatial-clinic-count").filter({ hasText: "3" }).waitFor();
  assert.equal(await page.locator('.mock-rubric-feedback input[type="checkbox"]').count(), 4);
  await page.getByTestId("spatial-clinic-count").click();
  await page.getByRole("button", { name: "Practise this now", exact: true }).click();
  await page.getByTestId("clinic-retry-exercise").waitFor();
  await page.waitForFunction(() => document.activeElement?.tagName === "TEXTAREA");
  await page.getByTestId("clinic-pinned-context").filter({hasText:"Pinned original passage"}).waitFor();
  await page.getByTestId("clinic-retry-exercise").getByRole("button",{name:"I am a student.",exact:true}).click();
  assert.equal(await page.locator("textarea").inputValue(),"I am a student.");
  await page.getByRole("button", { name: "Compare wording", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "wording matches" }).waitFor();
  await page.getByRole("button", { name: "Mark resolved", exact: true }).click();
  await page.getByTestId("clinic-empty").waitFor();
  await page.getByTestId("spatial-clinic-count").filter({ hasText: "2" }).waitFor();
  assert.ok(requests.includes(`/api/v1/clinic/mistakes/${id}`));
  assert.deepEqual(errors, []);
  await mkdir("docs/v4-evidence/checks", { recursive: true });
  const receipt = { at: new Date().toISOString(), scope: "Actual HUD, clinic and rubric React components in native Chrome; isolated protocol, not full main acceptance", due: 7, mistakesBefore: 3, mistakesAfter: 2, criteria: 4, focusedRetry: true, requests, errors };
  await writeFile("docs/v4-evidence/checks/review-flows-native.json", JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify(receipt));
} finally { await browser.close(); await new Promise<void>((done, reject) => server.close(error => error ? reject(error) : done())); }
