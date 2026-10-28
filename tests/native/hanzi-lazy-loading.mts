import assert from "node:assert/strict";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";

const src = resolve("apps/web/src").replaceAll("\\", "/");
const source = `import React,{useState} from 'react';import{createRoot}from'react-dom/client';
import{useHanziDictionary}from'${src}/use-hanzi-dictionary.ts';
import{lookupHanziOrWord}from'${src}/sino-vietnamese-dictionary.ts';
import{MorphemeInspectorModal}from'${src}/morpheme-inspector-modal.tsx';
 function Probe(){const[mode,setMode]=useState('auth'),[open,setOpen]=useState(false),[term,setTerm]=useState('头发');const{status}=useHanziDictionary(mode==='zh');return <><button onClick={()=>setMode('en')}>English</button><button onClick={()=>setMode('zh')}>Chinese</button><button onClick={()=>{setTerm('头发');setOpen(true)}}>Inspect</button><button onClick={()=>{setTerm('你');setOpen(true)}}>Inspect you</button><output>{mode}:{status}</output>{open&&<MorphemeInspectorModal term={term} locale="en" onClose={()=>setOpen(false)}/>}</>};createRoot(document.getElementById('root')).render(<Probe/>);`;
const built = await build({ configFile: false, logLevel: "error", plugins: [react(), {
  name: "hanzi-fixture", resolveId: id => id === "virtual:hanzi" ? "\0hanzi.tsx" : undefined,
  load: id => id === "\0hanzi.tsx" ? source : undefined,
}], build: { write: false, minify: true, rolldownOptions: { input: "virtual:hanzi" } } });
const result = Array.isArray(built) ? built[0]! : built;
if (!("output" in result)) throw Error("No build output");
const chunks = result.output.filter(item => item.type === "chunk");
const entry = chunks.find(item => item.isEntry)!;
const data = chunks.find(item => item.moduleIds.some(id => id.endsWith("/full-curriculum-hanzi-data.ts")))!;
const metadata = chunks.find(item => item.moduleIds.some(id => id.endsWith("/hanzi-structure-data.ts")))!;
assert.ok(metadata);
assert.ok(data, "Full data must remain available as an emitted chunk");
assert.notEqual(data.fileName, entry.fileName, "Full data cannot be in the initial chunk");
const reachable = new Set<string>();
function visit(file: string) { if (reachable.has(file)) return; reachable.add(file); chunks.find(chunk => chunk.fileName === file)?.imports.forEach(visit); }
visit(entry.fileName);
assert.ok(!reachable.has(data.fileName), "No static import path may reach the full dataset");
assert.ok(!reachable.has(metadata.fileName), "Verified structural metadata stays behind the same Chinese-only boundary");
const server = createServer((req, res) => {
  const path = new URL(req.url!, "http://127.0.0.1").pathname.slice(1);
  if (!path) { res.setHeader("content-type", "text/html"); res.end(`<div id="root"></div><script type="module" src="/${entry.fileName}"></script>`); return; }
  const item = result.output.find(item => item.fileName === path);
  if (!item) { res.statusCode = 404; res.end(); return; }
  res.setHeader("content-type", "text/javascript");
  res.end(item.type === "chunk" ? item.code : item.source);
});
await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
const port = (server.address() as { port: number }).port;
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
try {
  const context = await browser.newContext();
  await context.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  const page = await context.newPage(), requests: string[] = [], errors: string[] = [];
  page.on("request", request => requests.push(new URL(request.url()).pathname));
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(`http://127.0.0.1:${port}`);
  await page.locator("output").filter({ hasText: "auth:idle" }).waitFor();
  assert.equal(requests.filter(path => path.endsWith(data.fileName)).length, 0);
  assert.equal(requests.filter(path => path.endsWith(metadata.fileName)).length, 0);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.locator("output").filter({ hasText: "en:idle" }).waitFor();
  assert.equal(requests.filter(path => path.endsWith(data.fileName)).length, 0);
  assert.equal(requests.filter(path => path.endsWith(metadata.fileName)).length, 0);
  await page.getByRole("button", { name: "Chinese", exact: true }).click();
  await page.locator("output").filter({ hasText: "zh:ready" }).waitFor();
  assert.equal(requests.filter(path => path.endsWith(data.fileName)).length, 1);
  assert.equal(requests.filter(path => path.endsWith(metadata.fileName)).length, 1);
  await page.getByRole("button", { name: "Inspect", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByText("頭髮", { exact: true }).waitFor();
  assert.equal(requests.filter(path => path.endsWith(data.fileName)).length, 1);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Inspect you", exact: true }).click();
  await dialog.locator("strong").filter({ hasText: /^人$/u }).waitFor();
  await dialog.getByText(/Etymology and decomposition are not verified/u).first().waitFor();
  assert.equal(requests.filter(path => path.endsWith(metadata.fileName)).length, 1);
  assert.deepEqual(errors, []);
  const receipt = { at: new Date().toISOString(), scope: "Actual Vite graph and native Chrome; isolated real Hanzi hook and inspector, dummy auth/English labels; full app acceptance remains T4", initialBytes: chunks.filter(chunk => reachable.has(chunk.fileName)).reduce((sum, chunk) => sum + Buffer.byteLength(chunk.code), 0), dataBytes: Buffer.byteLength(data.code), dataChunk: data.fileName, metadataBytes: Buffer.byteLength(metadata.code), metadataChunk: metadata.fileName, authDataRequests: 0, englishDataRequests: 0, chineseDataRequests: 1, metadataAuthEnglishRequests: 0, metadataChineseRequests: 1, actualPersonRadical: "人", unverifiedEtymologyDisclosed: true, errors };
  await mkdir("docs/v4-evidence/checks", { recursive: true });
  await writeFile("docs/v4-evidence/checks/hanzi-lazy-native.json", JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify(receipt));
  await context.close();
} finally {
  await browser.close();
  await new Promise<void>((done, reject) => server.close(error => error ? reject(error) : done()));
}
