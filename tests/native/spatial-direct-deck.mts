import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { courses, foundationLessons } from "../../apps/learning/content.js";

const out = resolve("docs/v2-evidence/spatial-direct");
mkdirSync(out, { recursive: true });
const lesson = foundationLessons.find((item) => item.id === "en-introductions")!;
const course = courses.find((item) => item.id === lesson.courseId)!;
const user = { id: "3d500000-0000-4000-8000-000000000002", name: "Spatial fixture", email: "spatial@example.invalid", role: "learner", uiLocale: "vi", timezone: "Asia/Saigon", ageAssurance: "unverified", themeMode: "dark", presentationMode: "cinematic" };
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results: object[] = [];
try {
  for (const width of [1366, 390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
    await context.addInitScript(() => {
      localStorage.setItem("polyglot.presentation.active", "cinematic");
      localStorage.setItem("polyglot.presentation.guest", "cinematic");
      localStorage.setItem("polyglot.locale", "vi");
    });
    await context.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
      const data = path === "/me" ? user : path === "/me/preferences" ? { ...user, ...route.request().postDataJSON() } : path === "/courses" ? [course] : path === "/study-plan" ? {
        serverTime: "2026-10-27T00:00:00Z", day: "2026-10-27", timezone: "Asia/Saigon", enrollmentLimit: 20,
        enrollments: [{ enrollmentId: "fixture", courseId: course.id, language: "en", title: course.title, placementLevel: 1, goals: [], weakSkills: [], status: "ready", suggestedCourse: null, next: { ...lesson, version: 1 }, review: [] }],
      } : path === '/dashboard' ? { enrollments: [], completed: 0, studySessions: 0, streak: 0, dueReview: 0, streakTimezone: 'Asia/Saigon', activeDays: [], serverTime: '2026-10-27T00:00:00Z' } : path === `/lessons/${lesson.id}` ? lesson : path === "/attempts/active" ? null : [];
      await route.fulfill({ json: { data } });
    });
    const page = await context.newPage();
    const media = await context.newCDPSession(page);
    await media.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }, { name: "prefers-reduced-motion", value: "reduce" }] });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
    await page.goto("http://127.0.0.1:5188/#home");
    const deck = page.locator(".spatial-direct-deck");
    try { await deck.waitFor({ timeout: 20000 }); }
    catch (error) { console.log(JSON.stringify({ width, errors, body: await page.locator('body').innerText() })); throw error; }
    await deck.getByRole("button", { name: "Học tiếp ngay", exact: true }).waitFor();
    assert.equal(await page.locator('.spatial-world-universe > canvas').evaluate(node => getComputedStyle(node).pointerEvents), 'none', 'decorative canvas does not capture clicks outside globe');
    const canvas = page.locator('.spatial-world-universe > canvas');
    const beforeDrag = await canvas.screenshot();
    await page.mouse.move(width * .4, 270); await page.mouse.down();
    await page.mouse.move(width * .4 + 30, 285, { steps: 5 }); await page.mouse.up();
    assert.equal(beforeDrag.equals(await canvas.screenshot()), false, 'dedicated globe region still rotates with reduced motion');
    assert.match(await deck.innerText(), new RegExp(lesson.title.vi));
    const box = await deck.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= 845);
    await page.screenshot({ path: resolve(out, `deck-${width}.png`) });
    const glass = await deck.evaluate((node) => ({ background: getComputedStyle(node).backgroundColor, filter: getComputedStyle(node).backdropFilter, border: getComputedStyle(node).borderTopColor }));
    assert.equal(glass.background, "rgba(15, 23, 42, 0.18)");
    assert.equal(glass.filter, "blur(28px) saturate(1.9)");
    assert.equal(glass.border, "rgba(255, 255, 255, 0.22)");
    const listen = deck.locator('.audio-controls button').first();
    await listen.getByText('Nghe mẫu', { exact: true }).waitFor();
    await listen.click();
    await page.waitForFunction(() => (document.querySelector('.spatial-direct-deck audio') as HTMLAudioElement | null)?.currentTime! > 0);
    const audio = await deck.locator('audio').evaluate((node) => ({ time: node.currentTime, source: node.currentSrc.startsWith('blob:') }));
    assert.equal(audio.source, true, 'playback uses SHA-verified local WAV blob');
    await page.locator('.spatial-control-pill .celestial-moon-button').click();
    assert.equal(await page.locator('.celestial-moon-button').getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.celestial-moon-button').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('.celestial-moon-button').evaluate((node) => document.activeElement === node), true);
    await deck.getByRole("button", { name: "Học tiếp ngay", exact: true }).click();
    await page.waitForURL(`**/#lesson/${lesson.id}`);
    await page.goto('http://127.0.0.1:5188/#home');
    await page.locator('.country-pill-btn').nth(1).click();
    assert.equal(await page.locator('.country-pill-btn').nth(1).getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('.capsule-country-title').innerText(), /中文/);
    assert.equal(await page.locator('.locale-picker select').inputValue(), 'vi', 'course selection does not change UI locale');
    await page.locator('.spatial-control-pill > button').nth(1).click();
    await page.waitForURL('**/#courses');
    await page.locator('.cinematic-scene-container canvas').waitFor();
    const backdrop = await page.locator('.cinematic-scene-container').evaluate(node => ({ position: getComputedStyle(node).position, zIndex: getComputedStyle(node).zIndex, pointerEvents: getComputedStyle(node).pointerEvents }));
    assert.deepEqual(backdrop, { position: 'fixed', zIndex: '0', pointerEvents: 'none' });
    const courseGlass = await page.locator('.course-card').first().evaluate(node => ({ background: getComputedStyle(node).backgroundColor, filter: getComputedStyle(node).backdropFilter, border: getComputedStyle(node).borderTopColor }));
    assert.deepEqual(courseGlass, glass, 'subpage cards use the same exact transparent glass');
    await page.screenshot({ path: resolve(out, `courses-${width}.png`) });
    const portal = page.locator('.spatial-portal-btn').first();
    await portal.click();
    const studio = page.getByRole('dialog', { name: '3D Spatial Language Hub' });
    await studio.waitFor();
    assert.equal(await studio.evaluate(node => node.contains(document.activeElement)), true);
    await studio.locator('.spatial-modal-close').focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await studio.evaluate(node => node.contains(document.activeElement)), true);
    await page.keyboard.press('Escape');
    await studio.waitFor({ state: 'hidden' });
    assert.equal(await portal.evaluate(node => node === document.activeElement), true);
    await media.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    await page.goto('http://127.0.0.1:5188/#home');
    const reduced = await page.locator('.spatial-direct-deck').evaluate(node => ({ background: getComputedStyle(node).backgroundColor, filter: getComputedStyle(node).backdropFilter }));
    assert.deepEqual(reduced, { background: 'rgb(15, 23, 42)', filter: 'none' });
    await page.locator('.presentation-picker select').selectOption('basic');
    await page.locator('.spatial-world-universe').waitFor({ state: 'detached' });
    assert.equal(await page.locator('html').getAttribute('data-presentation-mode'), 'basic');
    assert.deepEqual(errors, []);
    results.push({ width, directLesson: lesson.id, glass, audio, backdrop, reduced, passed: true });
    await context.close();
  }
} finally {
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results));
