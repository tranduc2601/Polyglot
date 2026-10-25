import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] ?? ".data/scene-gpu-lifecycle");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({
  viewport: { width: 640, height: 480 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
const results: unknown[] = [];
await context.addInitScript({
  content: `
window.__gpuObservers=[];
const NativeObserver=window.IntersectionObserver;
window.IntersectionObserver=class extends NativeObserver{
 constructor(callback,options){super(callback,options);this.targets=new Set();window.__gpuObservers.push(this);}
 observe(target){this.targets.add(target);super.observe(target);}
 unobserve(target){this.targets.delete(target);super.unobserve(target);}
 disconnect(){this.targets.clear();super.disconnect();}
};
`,
});
await context.addInitScript(() => {
  localStorage.setItem("polyglot.presentation.active", "cinematic");
  localStorage.setItem("polyglot.presentation.guest", "cinematic");
  localStorage.setItem("polyglot.locale", "en");
  const records: any[] = [];
  (window as any).__sceneGpu = records;
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (
    type: string,
    ...args: any[]
  ) {
    const gl = (original as any).call(this, type, ...args);
    if (
      !type.startsWith("webgl") ||
      !gl ||
      records.some((record) => record.gl === gl)
    )
      return gl;
    const record = {
      gl,
      canvas: this,
      draws: 0,
      live: {} as Record<string, Set<any>>,
    };
    records.push(record);
    for (const kind of [
      "Buffer",
      "Texture",
      "Framebuffer",
      "Renderbuffer",
      "Program",
      "Shader",
      "VertexArray",
    ]) {
      const create = gl["create" + kind],
        drop = gl["delete" + kind];
      if (!create || !drop) continue;
      const live = new Set();
      record.live[kind] = live;
      gl["create" + kind] = (...values: any[]) => {
        const value = create.apply(gl, values);
        if (value) live.add(value);
        return value;
      };
      gl["delete" + kind] = (value: any) => {
        live.delete(value);
        return drop.call(gl, value);
      };
    }
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      const draw = gl[name];
      if (draw)
        gl[name] = (...values: any[]) => {
          record.draws++;
          return draw.apply(gl, values);
        };
    }
    return gl;
  } as typeof original;
});
await context.route("**/api/v1/**", async (route) =>
  route.fulfill({
    status: 401,
    json: { error: { code: "UNAUTHENTICATED", message: "Sign in" } },
  }),
);
const page = await context.newPage();
try {
  await page.goto(
    (process.env.DEFERRED_BASE_URL ?? "http://localhost:5173") + "/#home",
    { waitUntil: "domcontentloaded" },
  );
  const cycles = Number(process.env.SCENE_CYCLES ?? 1);
  assert.ok(
    Number.isInteger(cycles) && cycles >= 1 && cycles <= 20,
    "Run between1and20bounded cycles",
  );
  for (let cycle = 0; cycle < cycles; cycle++) {
    if (cycle)
      await page
        .locator("[data-presentation-picker]")
        .first()
        .selectOption("cinematic");
    await page.waitForFunction(
      () =>
        (window as any).__sceneGpu.some(
          (record: any) =>
            record.canvas.closest(".spatial-world-universe") &&
            record.draws > 0,
        ),
      undefined,
      { timeout: 30000 },
    );
    const tracked = await page.evaluate(() => {
      const records = (window as any).__sceneGpu as any[];
      return records.findIndex(
        (record) =>
          record.canvas.closest(".spatial-world-universe") && record.draws > 0,
      );
    });
    assert.ok(
      await page.evaluate(() =>
        (window as any).__gpuObservers.some((observer: any) =>
          [...observer.targets].some(
            (target: any) => target.tagName === "CANVAS",
          ),
        ),
      ),
      "Rendered scene must register its visibility observer",
    );
    const allocated = await page.evaluate((index) => {
      const record = (window as any).__sceneGpu[index];
      return Object.fromEntries(
        Object.entries(record.live).map(([name, values]) => [
          name,
          (values as Set<any>).size,
        ]),
      );
    }, tracked);
    await page
      .locator("[data-presentation-picker]")
      .first()
      .selectOption("basic");
    await page
      .locator(".spatial-world-universe")
      .waitFor({ state: "detached" });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const snapshot = await page.evaluate((index) => {
      const record = (window as any).__sceneGpu[index];
      return {
        draws: record.draws,
        observedCanvases: (window as any).__gpuObservers.reduce(
          (count: number, observer: any) =>
            count +
            [...observer.targets].filter(
              (target: any) => target.tagName === "CANVAS",
            ).length,
          0,
        ),
        contextLost: record.gl.isContextLost(),
        live: Object.fromEntries(
          Object.entries(record.live).map(([name, values]) => [
            name,
            (values as Set<any>).size,
          ]),
        ),
        valid: Object.fromEntries(
          Object.entries(record.live).map(([name, values]) => [
            name,
            [...(values as Set<any>)].filter((value) =>
              record.gl["is" + name](value),
            ).length,
          ]),
        ),
      };
    }, tracked);
    results.push({ cycle: cycle + 1, allocated, ...snapshot });
    assert.equal(
      snapshot.observedCanvases,
      0,
      "Unmount must disconnect scene visibility observers",
    );
    assert.equal(
      snapshot.live.Buffer,
      0,
      "Geometry buffers need explicit deletion before context release",
    );
    assert.equal(
      snapshot.live.Program,
      0,
      "Material programs need explicit deletion before context release",
    );
    assert.ok(
      allocated.Texture > snapshot.live.Texture,
      "Scene texture deletion must be observed independently of context loss",
    );
    assert.ok(
      Object.values(snapshot.valid).every((value) => value === 0),
      "Unmount must deterministically invalidate every WebGL allocation",
    );
  }
} catch (error) {
  results.push({ error: String(error) });
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
  writeFileSync(resolve(out, "results.json"), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify(results, null, 2));
