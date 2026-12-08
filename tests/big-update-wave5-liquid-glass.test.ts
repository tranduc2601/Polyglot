import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  LIQUID_GLASS_PRESETS,
  buildLiquidGlassFilterMarkup,
  computeLiquidGlassVectors,
  destroyLiquidGlass,
  initLiquidGlass,
} from "../apps/web/src/liquid-glass.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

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

test("LG-01: computeLiquidGlassVectors produces curved bezel displacement, neutral center (rippleAmp=0), and top Fresnel lip", () => {
  const res = computeLiquidGlassVectors(80, 60, 12, {
    ...LIQUID_GLASS_PRESETS.card,
    rippleAmp: 0,
  });
  assert.equal(res.width, 80);
  assert.equal(res.height, 60);

  const pxAt = (arr: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * res.width + x) * 4;
    return [arr[i]!, arr[i + 1]!, arr[i + 2]!, arr[i + 3]!] as const;
  };

  // Flat interior center stays optically neutral when rippleAmp=0
  const centerDisp = pxAt(res.dispRgba, 40, 30);
  assert.equal(centerDisp[0], 128);
  assert.equal(centerDisp[1], 128);
  const centerSpec = pxAt(res.specRgba, 40, 30);
  assert.equal(centerSpec[3], 0, "Flat center must have zero specular haze");

  // Top edge bends vertically (G != 128) and has crisp upper specular alpha
  const topDisp = pxAt(res.dispRgba, 40, 2);
  assert.ok(topDisp[1] > 170, `Expected strong inward top-bezel G channel, got ${topDisp[1]}`);
  const topSpec = pxAt(res.specRgba, 40, 2);
  assert.ok(topSpec[3] > 20, `Expected visible top-bezel Fresnel alpha, got ${topSpec[3]}`);

  // Left & Right edges bend horizontally cleanly
  const leftDisp = pxAt(res.dispRgba, 2, 30);
  const rightDisp = pxAt(res.dispRgba, 77, 30);
  assert.ok(leftDisp[0] > 170, `Left bezel R=${leftDisp[0]}`);
  assert.ok(rightDisp[0] < 86, `Right bezel R=${rightDisp[0]}`);

  // Top-left rounded corner blends diagonal (nx, ny)
  const cornerDisp = pxAt(res.dispRgba, 6, 6);
  assert.ok(cornerDisp[0] > 140 && cornerDisp[1] > 140);
});

test("LG-02: buildLiquidGlassFilterMarkup emits sRGB chromatic dispersion without feGaussianBlur", () => {
  const xml = buildLiquidGlassFilterMarkup(
    "polyglot-lg-1",
    360,
    240,
    "data:image/png;base64,DISP",
    "data:image/png;base64,SPEC",
    LIQUID_GLASS_PRESETS.slab,
  );

  assert.ok(xml.includes('id="polyglot-lg-1"'));
  assert.ok(xml.includes('color-interpolation-filters="sRGB"'));
  assert.equal(xml.includes("feGaussianBlur"), false);

  const scales = Array.from(
    xml.matchAll(/<feDisplacementMap[^>]*\bscale="(\d+)"/g),
    (m) => Number(m[1]),
  );
  assert.equal(scales.length, 3, "Expected R/G/B three-pass displacement");
  assert.ok(scales[0]! > scales[1]! && scales[1]! > scales[2]!);
  assert.ok(xml.includes("<feColorMatrix"));
  assert.ok(xml.includes('mode="screen"'));
  assert.ok(xml.includes('operator="in"'));
});

test("LG-03: initLiquidGlass skips nested & exam-focus cards, respects reduced-transparency, and cleans up on destroy", async () => {
  let reducedTransparency = false;
  let envCb: (() => void) | null = null;
  const createdNodes: FakeEl[] = [];

  class FakeStyle {
    props = new Map<string, string>();
    position = "";
    width = "";
    height = "";
    pointerEvents = "";
    overflow = "";
    opacity = "";
    setProperty(k: string, v: string) {
      this.props.set(k, v);
    }
    getPropertyValue(k: string) {
      return this.props.get(k) ?? "";
    }
    removeProperty(k: string) {
      this.props.delete(k);
    }
  }

  class FakeEl {
    tagName: string;
    id = "";
    attrs = new Map<string, string>();
    style = new FakeStyle();
    children: FakeEl[] = [];
    parentElement: FakeEl | null = null;
    isConnected = true;
    width = 320;
    height = 200;
    private _innerHTML = "";
    constructor(tag: string) {
      this.tagName = tag.toUpperCase();
      createdNodes.push(this);
    }
    get firstElementChild(): FakeEl | null {
      return this.children[0] ?? null;
    }
    set innerHTML(val: string) {
      this._innerHTML = val;
      if (val.includes("<filter")) {
        const f = new FakeEl("filter");
        const m = val.match(/id="([^"]+)"/);
        if (m) f.id = m[1]!;
        f.parentElement = this;
        this.children = [f];
      }
    }
    get innerHTML() {
      return this._innerHTML;
    }
    setAttribute(k: string, v: string) {
      this.attrs.set(k, v);
      if (k === "id") this.id = v;
    }
    getAttribute(k: string) {
      return this.attrs.get(k) ?? null;
    }
    hasAttribute(k: string) {
      return this.attrs.has(k);
    }
    removeAttribute(k: string) {
      this.attrs.delete(k);
    }
    appendChild(child: FakeEl) {
      child.parentElement = this;
      this.children.push(child);
      return child;
    }
    remove() {
      this.isConnected = false;
      if (this.parentElement) {
        this.parentElement.children = this.parentElement.children.filter(
          (c) => c !== this,
        );
      }
    }
    querySelector(sel: string) {
      if (sel === "defs") return this.children.find((c) => c.tagName === "DEFS") ?? null;
      return null;
    }
    getContext() {
      return {
        createImageData: (w: number, h: number) => ({
          data: new Uint8ClampedArray(w * h * 4),
        }),
        putImageData: () => {},
      };
    }
    toDataURL() {
      return "data:image/png;base64,MOCK";
    }
    getBoundingClientRect() {
      return { width: this.width, height: this.height, left: 0, top: 0 };
    }
    closest(sel: string): FakeEl | null {
      let cur: FakeEl | null = this;
      while (cur) {
        if (sel.startsWith(".exam-focus")) {
          if (
            cur.attrs.get("class")?.includes("exam-focus") ||
            cur.getAttribute("data-liquid-glass") === "off"
          ) {
            return cur;
          }
        } else if (cur.hasAttribute("data-liquid-glass")) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }
    classList = {
      contains: () => false,
    };
  }

  const rootEl = new FakeEl("html");
  const bodyEl = new FakeEl("body");
  rootEl.appendChild(bodyEl);
  const outerCard = new FakeEl("section");
  outerCard.setAttribute("data-liquid-glass", "slab");
  bodyEl.appendChild(outerCard);
  const nestedCard = new FakeEl("div");
  nestedCard.setAttribute("data-liquid-glass", "card");
  outerCard.appendChild(nestedCard);

  const examShell = new FakeEl("div");
  examShell.setAttribute("class", "exam-focus");
  bodyEl.appendChild(examShell);
  const examCard = new FakeEl("div");
  examCard.setAttribute("data-liquid-glass", "card");
  examShell.appendChild(examCard);

  const mockDoc = {
    documentElement: rootEl,
    body: bodyEl,
    getElementById: (id: string) =>
      createdNodes.find((n) => n.isConnected && n.id === id) ?? null,
    querySelectorAll: () => [rootEl, outerCard, nestedCard, examCard],
    createElement: (tag: string) => new FakeEl(tag),
    createElementNS: (_ns: string, tag: string) => new FakeEl(tag),
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  await withGlobals(
    {
      SVGElement: FakeEl,
      SVGSVGElement: FakeEl,
      HTMLElement: FakeEl,
      Element: FakeEl,
      Node: FakeEl,
      window: {
        matchMedia: (q: string) => ({
          get matches() {
            return q.includes("prefers-reduced-transparency")
              ? reducedTransparency
              : false;
          },
          addEventListener: (_ev: string, fn: () => void) => {
            if (q.includes("prefers-reduced-transparency")) envCb = fn;
          },
          removeEventListener: () => {},
        }),
      },
      navigator: {
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
      },
      CSS: { supports: () => true },
      getComputedStyle: () => ({ borderTopLeftRadius: "20px" }),
      document: mockDoc,
      requestAnimationFrame: (cb: () => void) => {
        cb();
        return 1;
      },
      cancelAnimationFrame: () => {},
    },
    () => {
      const cleanup = initLiquidGlass();
      assert.equal(rootEl.getAttribute("data-liquid-glass"), "refract");
      assert.equal(rootEl.getAttribute("data-liquid-glass-active"), null);
      assert.equal(outerCard.getAttribute("data-liquid-glass-active"), "true");
      assert.match(outerCard.style.getPropertyValue("--lg-filter"), /^url\(#polyglot-lg-/);
      assert.equal(nestedCard.getAttribute("data-liquid-glass-active"), null);
      assert.equal(examCard.getAttribute("data-liquid-glass-active"), null);

      reducedTransparency = true;
      envCb?.();
      assert.equal(rootEl.getAttribute("data-liquid-glass"), "reduced");
      assert.equal(outerCard.getAttribute("data-liquid-glass-active"), null);
      assert.equal(outerCard.style.getPropertyValue("--lg-filter"), "");

      cleanup();
      assert.equal(rootEl.getAttribute("data-liquid-glass"), null);
      assert.equal(mockDoc.getElementById("polyglot-liquid-glass-defs"), null);
    },
  );
  destroyLiquidGlass();
});

test("LG-04: Bundle isolation and optical CSS contrast rules remain intact", () => {
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.equal(mainTsx.includes("./liquid-glass"), false);
  assert.equal(mainTsx.includes("./cinematic.css"), false);

  const runtimeTs = readFileSync(join(WEB_SRC, "cinematic-runtime.ts"), "utf8");
  assert.ok(runtimeTs.includes("./liquid-glass.js"));

  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.ok(cinematicCss.includes('data-liquid-glass="refract"'));
  assert.ok(cinematicCss.includes("var(--lg-filter"));
  assert.equal(
    cinematicCss.includes("backdrop-filter: blur(28px) saturate(190%) !important"),
    false,
  );
  assert.ok(cinematicCss.includes('data-presentation-mode="cinematic"][data-theme="light"]'));
  assert.ok(cinematicCss.includes("color: var(--accent-text)"));
});
