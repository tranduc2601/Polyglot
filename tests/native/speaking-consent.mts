import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "@playwright/test";
import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";

const root = resolve(
  ".data/saved-speaking-production-20261024/browser-" +
    randomUUID().slice(0, 8),
);
mkdirSync(root, { recursive: true });
const repository = process.cwd().replaceAll("\\", "/");
writeFileSync(
  resolve(root, "index.html"),
  '<!doctype html><html><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>',
);
writeFileSync(
  resolve(root, "main.tsx"),
  `
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {AppContext} from "/@fs/${repository}/apps/web/src/context.tsx";
import {LocalSpeaking} from "/@fs/${repository}/apps/web/src/local-speaking.tsx";
import {RecordingFeedback} from "/@fs/${repository}/apps/web/src/speaking-feedback.tsx";
import {saveLocalRecording,listLocalRecordings} from "/@fs/${repository}/apps/web/src/local-recordings.ts";
const locale=new URLSearchParams(location.search).get("locale")||"en", direct=new URLSearchParams(location.search).has("direct");
document.documentElement.lang=locale;
const user={id:crypto.randomUUID(),role:"learner",uiLocale:locale};
const lesson={id:"fixture-speaking-en",version:1,audioLocale:"en-US",text:"I am a student.",title:{en:"Practice",vi:"Luyện nói",zh:"口语"},unit:{pronunciation:[],tasks:[{id:"speaking-task",kind:"speaking",model:"I am a student.",prompt:{en:"Introduce yourself",vi:"Giới thiệu",zh:"介绍"}}]}};
const context=new AudioContext(),destination=context.createMediaStreamDestination(),oscillator=context.createOscillator();
oscillator.connect(destination);oscillator.start();await context.resume();
const chunks=[],recorder=new MediaRecorder(destination.stream,{mimeType:"audio/webm;codecs=opus"});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
const done=new Promise(r=>recorder.onstop=r);recorder.start();await new Promise(r=>setTimeout(r,1000));recorder.stop();await done;oscillator.stop();destination.stream.getTracks().forEach(t=>t.stop());await context.close();
const clip={id:crypto.randomUUID(),owner:user.id,lessonId:lesson.id,version:1,taskId:"speaking-task",blob:new Blob(chunks,{type:recorder.mimeType}),durationSeconds:1,createdAt:new Date().toISOString()};await saveLocalRecording(clip);
window.fixtureStored=()=>listLocalRecordings({owner:user.id,lessonId:lesson.id,version:1,taskId:"speaking-task"}).then(r=>r.length);
function App(){const [processor,setProcessor]=useState("openai");window.fixtureProcessor=setProcessor;return <AppContext.Provider value={{locale,user,t:k=>k,updateUser:()=>{},go:()=>{},refresh:()=>{},revision:0}}>{direct?<RecordingFeedback clip={clip} lesson={lesson} taskId="speaking-task" processor={processor} onResult={()=>{}}/>:<LocalSpeaking lesson={lesson} taskId="speaking-task"/>}</AppContext.Provider>}
createRoot(document.getElementById("root")).render(<App/>);window.fixtureReady=true;
`,
);
const server = await createServer({
  configFile: false,
  root,
  plugins: [react()],
  server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd()] } },
});
await server.listen();
const address = server.httpServer!.address();
assert.ok(address && typeof address !== "string");
const origin = `http://127.0.0.1:${address.port}`;
const executable = [
  process.env.E2E_BROWSER_PATH,
  chromium.executablePath(),
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
assert.ok(executable, "Use an existing browser; no download");
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
const proof: any = {
  startedAt: new Date().toISOString(),
  scope:
    "Real consent components; synthetic oscillator recording and intercepted API; no microphone/provider/user data",
  cases: [],
};
try {
  browser = await chromium.launch({
    executablePath: executable,
    headless: true,
    args: ["--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
  });
  for (const locale of ["en", "vi", "zh"]) {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      (window as any).fixtureMicCalls = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        (window as any).fixtureMicCalls++;
        throw new Error("Device capture excluded from this fixture");
      };
    });
    const page = await context.newPage();
    let posts: any[] = [];
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/v1/**", async (route) => {
      const req = route.request();
      if (req.method() === "POST") {
        posts.push(req.postDataJSON());
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "SPEECH_UNAVAILABLE",
              message: "Fixture stops before inference",
            },
          }),
        });
        return;
      }
      const data = req.url().includes("/capabilities")
        ? {
            speech: {
              recognitionAvailable: true,
              recognitionProvider: "openai",
            },
          }
        : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data }),
      });
    });
    await page.goto(origin + "/?locale=" + locale);
    const box = page.locator(".recording-feedback input[type=checkbox]");
    await box.waitFor();
    assert.match(await box.locator("..").innerText(), /OpenAI/);
    assert.equal(await box.isChecked(), false);
    assert.equal(posts.length, 0);
    const button = page.locator(".recording-feedback button").first();
    assert.equal(await button.isDisabled(), true);
    await box.check();
    await button.click();
    await page.waitForFunction(
      () => document.querySelector('[role="alert"]') !== null,
    );
    assert.equal(posts.length, 1);
    assert.equal(posts[0].processor, "openai");
    assert.equal(posts[0].consent, true);
    const seconds = pcm16WavDuration(posts[0].wav, 30);
    assert.ok(seconds >= 0.5 && seconds <= 30);
    assert.equal(await page.evaluate(() => (window as any).fixtureMicCalls), 0);
    assert.equal(await page.evaluate(() => (window as any).fixtureStored()), 1);
    assert.deepEqual(errors, []);
    proof.cases.push({
      locale,
      realLocalRecorder: true,
      cloudConsentNamed: true,
      automaticUploads: 0,
      explicitUploads: 1,
      boundProcessor: true,
      originalClipKept: true,
    });
    await context.close();
  }
  const context = await browser.newContext(),
    page = await context.newPage();
  await page.goto(origin + "/?direct=1");
  const box = page.locator(".recording-feedback input[type=checkbox]");
  await box.waitFor();
  await box.check();
  assert.equal(await box.isChecked(), true);
  await page.evaluate(() => (window as any).fixtureProcessor("local"));
  await page.waitForFunction(
    () =>
      !document.querySelector<HTMLInputElement>(
        ".recording-feedback input[type=checkbox]",
      )!.checked,
  );
  assert.doesNotMatch(await box.locator("..").innerText(), /OpenAI/);
  assert.equal(
    await page.locator(".recording-feedback button").first().isDisabled(),
    true,
  );
  await page.evaluate(() => (window as any).fixtureProcessor("openai"));
  await page.waitForFunction(() =>
    document
      .querySelector(".recording-feedback label")!
      .textContent!.includes("OpenAI"),
  );
  assert.equal(await box.isChecked(), false);
  proof.processorChangeClearsConsent = true;
  await context.close();
  proof.status = "passed";
} finally {
  await browser?.close();
  await server.close();
  proof.finishedAt = new Date().toISOString();
  proof.artifactDirectory = root;
  writeFileSync(resolve(root, "result.json"), JSON.stringify(proof, null, 2));
  writeFileSync(
    ".data/saved-speaking-production-20261024/browser-latest.json",
    JSON.stringify(proof, null, 2),
  );
  console.log(JSON.stringify(proof));
}
