import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as THREE from "three";
import {
  detectWebGLSupport,
  resetWebGLSupportCache,
} from "../apps/web/src/presentation.js";
import { createSceneLoop } from "../apps/web/src/scene-loop.js";
import { disposeScene } from "../apps/web/src/dispose-scene.js";
import { spatialAudio } from "../apps/web/src/spatial-audio.js";
import { api } from "../apps/web/src/api.js";

function withGlobals(
  overrides: Record<string, unknown>,
  fn: () => Promise<void> | void,
) {
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    Object.defineProperty(globalThis, k, {
      configurable: true,
      writable: true,
      value: v,
    });
  }
  return Promise.resolve(fn()).finally(() => {
    for (const [k, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else Reflect.deleteProperty(globalThis, k);
    }
  });
}

test("3D-03: detectWebGLSupport memoizes, requires WebGL2, rejects SwiftShader, and loses probe context", async () => {
  resetWebGLSupportCache();
  assert.equal(detectWebGLSupport(), false);

  let getContextCalls = 0;
  let lostContextCalls = 0;
  let fakeRenderer = "ANGLE (NVIDIA GeForce RTX 4070)";
  let allowWebGL2 = false;

  const makeMockEnv = () => ({
    window: { WebGL2RenderingContext: function WebGL2() {} },
    document: {
      createElement: () => ({
        getContext: (kind: string) => {
          getContextCalls++;
          if (kind !== "webgl2" || !allowWebGL2) return null;
          return {
            getExtension: (name: string) => {
              if (name === "WEBGL_debug_renderer_info")
                return { UNMASKED_RENDERER_WEBGL: 0x9246 };
              if (name === "WEBGL_lose_context")
                return {
                  loseContext: () => {
                    lostContextCalls++;
                  },
                };
              return null;
            },
            getParameter: () => fakeRenderer,
          };
        },
      }),
    },
  });

  await withGlobals(makeMockEnv(), () => {
    resetWebGLSupportCache();
    assert.equal(detectWebGLSupport(), false, "Must reject WebGL1-only");

    allowWebGL2 = true;
    fakeRenderer = "Google SwiftShader";
    resetWebGLSupportCache();
    assert.equal(detectWebGLSupport(), false, "Must reject SwiftShader");
    assert.equal(lostContextCalls, 1, "Must release probe context on rejection");

    fakeRenderer = "ANGLE (NVIDIA GeForce RTX 4070)";
    resetWebGLSupportCache();
    assert.equal(detectWebGLSupport(), true);
    assert.equal(detectWebGLSupport(), true);
    assert.equal(getContextCalls, 3, "Memoized second call must not probe canvas again");
    assert.equal(lostContextCalls, 2);
  });
  resetWebGLSupportCache();
});

test("3D-05: createSceneLoop drops global input invalidators and honors paused/static/hidden controls", async () => {
  const winListeners = new Map<string, Set<unknown>>();
  const rafQueue: ((t: number) => void)[] = [];
  let hiddenFlag = false;
  let observerCb: ((entries: { isIntersecting: boolean }[]) => void) | null = null;

  await withGlobals(
    {
      window: {
        matchMedia: () => ({
          matches: false,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
        addEventListener: (ev: string, fn: unknown) => {
          const set = winListeners.get(ev) ?? new Set();
          set.add(fn);
          winListeners.set(ev, set);
        },
        removeEventListener: (ev: string, fn: unknown) => {
          winListeners.get(ev)?.delete(fn);
        },
      },
      document: {
        get hidden() {
          return hiddenFlag;
        },
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      IntersectionObserver: class {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
          observerCb = cb;
        }
        observe() {}
        disconnect() {}
      },
      requestAnimationFrame: (cb: (t: number) => void) => {
        rafQueue.push(cb);
        return rafQueue.length;
      },
      cancelAnimationFrame: () => {},
    },
    () => {
      let renders = 0;
      let lastReduced = false;
      const loop = createSceneLoop(
        {} as HTMLElement,
        (reduced) => {
          renders++;
          lastReduced = reduced;
        },
        { static: false, paused: false },
      );

      for (const forbidden of [
        "pointermove",
        "wheel",
        "touchmove",
        "click",
        "keydown",
        "scroll",
      ]) {
        assert.equal(
          winListeners.get(forbidden)?.size ?? 0,
          0,
          `Must not register global window listener for ${forbidden}`,
        );
      }

      // First queued frame renders
      rafQueue.shift()?.(16);
      assert.equal(renders, 1);
      assert.equal(lastReduced, false);

      // Pausing stops further RAF execution
      loop.setPaused(true);
      while (rafQueue.length) rafQueue.shift()?.(32);
      assert.equal(renders, 1);

      // Hidden tab stays silent
      loop.setPaused(false);
      hiddenFlag = true;
      observerCb?.([{ isIntersecting: true }]);
      while (rafQueue.length) rafQueue.shift()?.(48);
      assert.equal(renders, 1);

      // Static mode passes reducedMotion=true
      hiddenFlag = false;
      loop.setStatic(true);
      rafQueue.shift()?.(64);
      assert.equal(renders, 2);
      assert.equal(lastReduced, true);

      loop.dispose();
    },
  );
});

test("3D-14: disposeScene frees shadow maps and spatialAudio uses 0.18s cutoff for 'nang'", async () => {
  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xffffff, 1);
  let shadowDisposed = 0;
  const fakeMap = new THREE.WebGLRenderTarget(32, 32);
  const origDispose = fakeMap.dispose.bind(fakeMap);
  fakeMap.dispose = () => {
    shadowDisposed++;
    origDispose();
  };
  light.shadow.map = fakeMap;
  scene.add(light);
  disposeScene(scene);
  assert.equal(shadowDisposed, 1, "Shadow render target must be disposed");

  // AudioContext mock to verify 'nang' matches 'nặng' 0.18s duration
  const stopTimes: number[] = [];
  await withGlobals(
    {
      window: {
        AudioContext: class {
          currentTime = 10;
          state = "running";
          destination = {};
          resume() {
            return Promise.resolve();
          }
          close() {
            return Promise.resolve();
          }
          createOscillator() {
            return {
              type: "sine",
              frequency: {
                setValueAtTime: () => {},
                exponentialRampToValueAtTime: () => {},
              },
              connect: () => {},
              disconnect: () => {},
              start: () => {},
              stop: (t: number) => stopTimes.push(t),
              onended: null,
            };
          }
          createGain() {
            return {
              gain: {
                setValueAtTime: () => {},
                exponentialRampToValueAtTime: () => {},
              },
              connect: () => {},
              disconnect: () => {},
            };
          }
        },
      },
      document: {
        documentElement: {
          dataset: { presentationMode: "cinematic" },
          getAttribute: (name: string) =>
            name === "data-presentation-mode" ? "cinematic" : null,
        },
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      localStorage: { getItem: () => null },
    },
    () => {
      spatialAudio.activate();
      spatialAudio.playToneContour("nang");
      spatialAudio.playToneContour("nặng");
      assert.equal(stopTimes.length, 2);
      assert.ok(
        Math.abs(stopTimes[0]! - 10.18) < 1e-6,
        "Unaccented 'nang' must also stop at +0.18s",
      );
      assert.ok(Math.abs(stopTimes[1]! - 10.18) < 1e-6);
      spatialAudio.dispose();
    },
  );
});

test("UI-06 & UI-08: api() coalesces concurrent identical GETs and fires polyglot.auth-expired on 401", async () => {
  let fetchCalls = 0;
  const expiredPaths: string[] = [];
  let releaseCoalesceFetch!: () => void;
  const coalesceGate = new Promise<void>((r) => {
    releaseCoalesceFetch = r;
  });
  await withGlobals(
    {
      document: { documentElement: { lang: "en" } },
      window: {
        dispatchEvent: (ev: Event) => {
          if (ev.type === "polyglot.auth-expired") {
            expiredPaths.push((ev as CustomEvent<{ path: string }>).detail.path);
          }
          return true;
        },
      },
      CustomEvent: class extends Event {
        detail: unknown;
        constructor(type: string, init?: { detail?: unknown }) {
          super(type);
          this.detail = init?.detail;
        }
      },
      fetch: async (url: string) => {
        fetchCalls++;
        if (String(url).includes("/unauth") || String(url).includes("/me")) {
          return new Response(
            JSON.stringify({ error: { code: "UNAUTH", message: "Expired" } }),
            { status: 401, headers: { "content-type": "application/json" } },
          );
        }
        await coalesceGate;
        return new Response(JSON.stringify({ data: { ok: true, seq: fetchCalls } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
    async () => {
      const p1 = api<{ ok: boolean }>("/study-plan");
      const p2 = api<{ ok: boolean }>("/study-plan");
      const p3 = api<{ ok: boolean }>("/study-plan");
      releaseCoalesceFetch();
      const [a, b, c] = await Promise.all([p1, p2, p3]);
      assert.equal(fetchCalls, 1, "Simultaneous identical GETs must coalesce to 1 fetch");
      assert.deepEqual(a, b);
      assert.deepEqual(b, c);

      await assert.rejects(() => api("/me"), /Expired/);
      assert.equal(expiredPaths.length, 0, "401 on /me must not dispatch auth-expired");

      await assert.rejects(() => api("/unauth"), /Expired/);
      assert.deepEqual(expiredPaths, ["/unauth"]);
    },
  );
});

test("3D-12 & UI-11: orphaned cinematic-landing removed, external Google Fonts import stripped, main.tsx lazy-loads routes & cinematic runtime", () => {
  const root = join(process.cwd(), "apps/web/src");
  assert.equal(
    existsSync(join(root, "cinematic-landing.tsx")),
    false,
    "Dead cinematic-landing.tsx must remain removed",
  );
  const styleCss = readFileSync(join(root, "style.css"), "utf8");
  assert.equal(
    styleCss.includes("fonts.googleapis.com"),
    false,
    "Render-blocking Google Fonts @import must be removed from style.css",
  );
  const mainTsx = readFileSync(join(root, "main.tsx"), "utf8");
  assert.equal(
    mainTsx.includes('import "./cinematic.css"'),
    false,
    "cinematic.css must not be statically imported in main.tsx",
  );
  assert.ok(mainTsx.includes('import("./cinematic-runtime.js")'));
  assert.ok(mainTsx.includes("lazy("));
});
