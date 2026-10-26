import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { openDatabase } from '../../packages/runtime/database.js';
import { createLearningApp } from '../../apps/learning/app.js';
import { lessons } from '../../apps/learning/content.js';
import { publishFixtureCurriculum } from '../fixtures/curriculum-head.js';
import { signAssertion } from '../../packages/runtime/security.js';

const db = await openDatabase({ name: `placement-spatial-${randomUUID()}` });
const secret = 'fixture-placement-spatial-key';
const owner = { userId: randomUUID(), sessionId: randomUUID(), role: 'learner' as const };
const headers = { authorization: `Bearer ${signAssertion(owner, secret)}` };
const user = { id: owner.userId, name: 'Integrated fixture', email: 'fixture@example.invalid', role: 'learner', uiLocale: 'vi', timezone: 'Asia/Saigon', ageAssurance: 'unverified', themeMode: 'dark', presentationMode: 'cinematic' };
const app = await createLearningApp({ db, secret, authorize: async p => p, examObservations: { enabled: true } });
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
const recordFixture = process.argv.includes('--record-fixture');
const commands: { action: string }[] = [], errors: string[] = [];
try {
  await publishFixtureCurriculum(db, 'en-everyday', lessons.filter(item => item.courseId === 'en-everyday'));
  await app.inject({ method: 'POST', url: '/v1/enrollments', headers, payload: { courseId: 'en-everyday', goals: [] } });
  const start = await app.inject({ method: 'POST', url: '/v1/placement', headers, payload: { courseId: 'en-everyday' } });
  assert.equal(start.statusCode, 201);
  const attempt = start.json().data;
  const wav = resolve('apps/web/public', '.' + attempt.placement.sections[3].modelAudio.src);
  browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(recordFixture ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`] : [])] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 844 }, reducedMotion: 'no-preference' });
  await context.addInitScript(`
    localStorage.setItem('polyglot.presentation.active', 'cinematic');
    localStorage.setItem('polyglot.locale', 'vi');
    ${recordFixture ? '' : `const denied = async () => { throw new DOMException('Fixture permission denied', 'NotAllowedError'); };
    if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: denied });
    else Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: denied } });`}
    const counts = new WeakMap(); window.__glCounts = counts;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const proto = WebGL2RenderingContext.prototype, original = proto[name];
      proto[name] = function (...args) { counts.set(this, (counts.get(this) ?? 0) + 1); return original.apply(this, args); };
    }
  `);
  await context.route('**/api/v1/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname.replace('/api', '');
    if (path === '/v1/me') return route.fulfill({ json: { data: user } });
    if (path === '/v1/time') return route.fulfill({ json: { data: { serverTime: new Date().toISOString() } } });
    const body = req.method() === 'GET' ? undefined : req.postDataJSON();
    if (/\/placement\/speaking$/.test(path) && body) commands.push(body);
    const response = await app.inject({ method: req.method() as any, url: path + new URL(req.url()).search, headers, ...(body ? { payload: body } : {}) });
    await route.fulfill({ status: response.statusCode, contentType: 'application/json', body: response.body });
  });
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.stack ?? error.message));
  await page.goto('http://127.0.0.1:5188/#placement/en-everyday');
  await page.locator('.exam-focus').waitFor();
  const canvas = page.locator('.cinematic-scene-container[data-static="true"] canvas');
  await canvas.waitFor(); await page.waitForTimeout(1000);
  const initial = await canvas.evaluate(node => (window as any).__glCounts.get(node.getContext('webgl2')) ?? 0);
  assert.ok(initial > 0, 'actual exam-focus backdrop rendered');
  await page.waitForTimeout(200);
  assert.equal(await canvas.evaluate(node => (window as any).__glCounts.get(node.getContext('webgl2')) ?? 0), initial, 'exam backdrop stays static even without reduced motion');
  await page.screenshot({ path: 'docs/v2-evidence/spatial-direct/placement-background.png' });
  await page.locator('.exam-fullscreen-notice button').waitFor();
  await page.locator('.exam-fullscreen-notice button').click();
  await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
  await page.locator('.skill-step-pill').nth(3).click();
  const recorder = page.locator('.speaking-placement-block');
  await recorder.waitFor({ timeout: 10000 });
  const consent = recorder.locator('input[type=checkbox]');
  assert.equal(await consent.isChecked(), false, 'recording requires fresh explicit consent');
  try { await consent.check({ timeout: 12000 }); }
  catch (error) { console.log(JSON.stringify({ errors, body: await page.locator('body').innerText() })); throw error; }
  await recorder.locator('.start-record-btn').click();
  if (recordFixture) {
    await recorder.locator('.stop-record-btn').waitFor();
    await page.waitForTimeout(1200);
    const recorded = page.waitForResponse(response => response.url().endsWith('/placement/speaking') && response.request().method() === 'PUT');
    await recorder.locator('.stop-record-btn').click();
    const response = await recorded;
    assert.equal(response.status(), 200);
    const receipt = (await response.json()).data;
    assert.ok(receipt.recording.durationSeconds >= .5 && receipt.recording.durationSeconds <= 30);
    assert.equal(receipt.score, null, 'fixture capture is not a pronunciation grade');
  } else {
    await page.waitForTimeout(300);
    assert.equal(commands.some(command => command.action === 'record'), false, 'permission failure cannot upload a synthetic WAV');
  }
  const skippedResponse = page.waitForResponse(response => response.url().endsWith('/placement/speaking') && response.request().method() === 'PUT');
  await recorder.locator('.skip-speaking-btn').click();
  assert.equal((await skippedResponse).status(), 200);
  const evidence = (await app.inject({ url: `/v1/attempts/${attempt.id}/placement/evidence`, headers })).json().data;
  assert.equal(evidence.speaking.status, 'skipped'); assert.equal(evidence.speaking.score, null);
  const saved = await db.query<{ answers: unknown }>('SELECT saved_answers AS answers FROM learning_attempts WHERE id=$1', [attempt.id]);
  assert.ok(!JSON.stringify(saved.rows).includes('SKIPPED'), 'evidence cannot corrupt objective answers');
  assert.deepEqual(errors, []);
  writeFileSync(`docs/v2-evidence/spatial-direct/placement-${recordFixture ? 'fixture-capture' : 'integration'}.json`, JSON.stringify({ backdrop: { initialDraws: initial, static: true }, consent: true, microphone: recordFixture ? 'Chrome synthetic device using existing lesson WAV; not physical acceptance' : 'permission denial', recordCommands: commands.filter(command => command.action === 'record').length, skip: evidence.speaking, errors }, null, 2));
  console.log(`actual Learning placement + static exam backdrop + ${recordFixture ? 'browser fixture WAV encoding' : 'honest no-mic'} + skip passed`);
} finally { await browser?.close(); await app.close(); await db.close(); }
