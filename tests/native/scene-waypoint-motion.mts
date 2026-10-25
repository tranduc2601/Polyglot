import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/scene-waypoint-motion");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
await context.addInitScript(() => {
  localStorage.setItem("polyglot.presentation.active", "cinematic");
  localStorage.setItem("polyglot.presentation.guest", "cinematic");
  (window as any).__waypointDraws = 0;
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type: string, ...args: any[]) {
    const gl = (original as any).call(this, type, ...args);
    if (type.startsWith("webgl") && gl && !gl.__waypointInstrumented) {
      gl.__waypointInstrumented = true;
      for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
        const draw = gl[name];
        if (draw) gl[name] = (...values: any[]) => {
          (window as any).__waypointDraws++;
          return draw.apply(gl, values);
        };
      }
    }
    return gl;
  } as typeof original;
});
await context.route("**/api/v1/**", route => route.fulfill({
  status: 401, json: { error: { code: "UNAUTHENTICATED", message: "Fixture" } },
}));
const page = await context.newPage(), results: any[] = [], errors: string[] = [];
page.on("pageerror", error => errors.push(String(error)));
const draws = () => page.evaluate(() => (window as any).__waypointDraws);
const camera = () => page.locator(".spatial-world-universe > div").evaluateAll(elements => {
  for (const el of elements) for (const child of el.querySelectorAll("div")) {
    const transform = child.style.transform;
    if (transform.includes("translateZ(") && transform.includes("matrix3d(")) return transform;
  }
  return "";
});
async function settle() {
  await expect.poll(async () => {
    const before = await draws();
    await page.waitForTimeout(300);
    return (await draws()) === before;
  }).toBe(true);
}
try {
  await page.goto((process.env.DEFERRED_BASE_URL ?? "http://127.0.0.1:5190") + "/#home");
  await expect.poll(draws).toBeGreaterThan(0);
  await expect.poll(camera).not.toBe("");
  const top = page.locator(".spatial-waypoint-dock button").nth(1);
  const bottom = page.locator(".spatial-dock-brand");
  for (const [name, button] of [["header-waypoint", top], ["bottom-home", bottom]] as const) {
    if (name === "bottom-home") {
      await top.click();
      await page.keyboard.press("Shift");
      await settle();
    }
    const box = await button.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await settle();
    const before = await camera(), beforeDraws = await draws();
    await page.mouse.down();
    await page.mouse.up();
    let failure = "";
    try {
      await expect.poll(camera, { timeout: 2000 }).not.toBe(before);
      await expect.poll(draws).toBeGreaterThan(beforeDraws);
      await settle();
      const idleDraws = await draws();
      await page.waitForTimeout(400);
      assert.equal(await draws(), idleDraws);
    } catch (error) { failure = String(error); }
    results.push({ name, passed: !failure, failure, cameraChanged: (await camera()) !== before, beforeDraws, afterDraws: await draws() });
  }
  assert.deepEqual(errors, []);
} catch (error) { results.push({ name: "unexpected-error", passed: false, error: String(error), errors }); }
finally {
  await context.close();
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
assert.ok(results.length === 2 && results.every(row => row.passed));
