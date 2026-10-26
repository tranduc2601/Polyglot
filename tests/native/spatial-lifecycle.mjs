import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
const out = 'docs/v2-evidence/spatial-direct';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce', deviceScaleFactor: 3 });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/v1/**', route => route.fulfill({ status: 401, json: { error: { code: 'unauthorized', message: 'Fixture' } } }));
  await page.addInitScript(() => {
    window.__draws = new WeakMap();
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function (...args) { window.__draws.set(this, (window.__draws.get(this) ?? 0) + 1); return original.apply(this, args); };
    }
  });
  await page.goto('http://127.0.0.1:5188/?view=basic#home', { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    const contextSource = await (await fetch('/src/context.tsx')).text();
    const mainSource = await (await fetch('/src/main.tsx')).text();
    const { default: React } = await import(contextSource.match(/from "([^"]*\/react\.js[^"]*)"/)[1]);
    const dom = await import(mainSource.match(/from "([^"]*react-dom_client\.js[^"]*)"/)[1]);
    const { AppContext } = await import('/src/context.tsx');
    const { CinematicScene } = await import('/src/cinematic-scene.tsx');
    const { SpatialWorld } = await import('/src/spatial-world.tsx');
    const { SpatialLanguageHub } = await import('/src/spatial-language-hub.tsx');
    const host = document.createElement('div'); host.id = 'v2-gpu'; document.body.append(host);
    document.documentElement.dataset.presentationMode = 'cinematic';
    window.__gpu = { React, createRoot: (dom.default ?? dom).createRoot, AppContext, CinematicScene, SpatialWorld, SpatialLanguageHub, host };
  });
  for (const component of ['CinematicScene', 'SpatialWorld', 'SpatialLanguageHub']) for (let cycle = 0; cycle < 3; cycle++) {
    await page.evaluate(({ component }) => {
      const b = window.__gpu, noop = () => {};
      b.root = b.createRoot(b.host);
      b.root.render(b.React.createElement(b.AppContext.Provider, { value: { locale: 'vi', presentationMode: 'cinematic' } }, b.React.createElement(b[component], { locale: 'vi', themeMode: 'dark', presentationMode: 'cinematic', changeLocale: noop, changeTheme: noop, changePresentationMode: noop, pendingPreferences: 0, onUser: noop })));
    }, { component });
    await page.locator('#v2-gpu canvas').waitFor();
    await page.waitForTimeout(800);
    const initial = await page.evaluate(() => {
      const b = window.__gpu; b.canvas = b.host.querySelector('canvas'); b.gl = b.canvas.getContext('webgl2');
      return { draws: window.__draws.get(b.gl) ?? 0, dpr: b.canvas.width / b.canvas.clientWidth };
    });
    assert.ok(initial.draws > 0, component + ' renders'); assert.ok(initial.dpr <= 2.01);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => window.__draws.get(window.__gpu.gl) ?? 0), initial.draws, 'reduced-motion has no idle render loop');
    await page.evaluate(() => window.__gpu.root.unmount());
    await page.waitForTimeout(80);
    assert.deepEqual(await page.evaluate(() => ({ lost: window.__gpu.gl.isContextLost(), canvases: window.__gpu.host.querySelectorAll('canvas').length })), { lost: true, canvases: 0 });
    results.push({ component, cycle, initial, cleanup: true });
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); writeFileSync(out + '/lifecycle.json', JSON.stringify(results, null, 2)); }
console.log(JSON.stringify({ passed: results.length, results }));
