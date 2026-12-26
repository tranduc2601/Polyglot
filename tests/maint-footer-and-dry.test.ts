import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { clamp } from "../packages/contracts/math.js";
import { readStored } from "../apps/web/src/storage.js";
import { readCursorTrailEnabled as trailRead } from "../apps/web/src/shell/StarCursorTrail.js";

const ROOT = process.cwd();
const AMBER_RE = /#(?:F59E0B|D97706|FBBF24|FCD34D)|245\s*,\s*158\s*,\s*11/i;

test("MAINT-01-A: shared clamp helper handles bounds and non-finite inputs and replaces all 7 local copies", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(42, 0, 10), 10);
  assert.equal(clamp(Number.NaN, 1, 10), 1);
  assert.equal(clamp(Number.POSITIVE_INFINITY, 2, 10), 2);
  assert.equal(clamp(Number.NEGATIVE_INFINITY, 2, 10), 2);

  const consolidated = [
    "packages/contracts/fsrs-engine.ts",
    "packages/contracts/fsrs-personalizer.ts",
    "packages/contracts/mastery-graph.ts",
    "packages/contracts/self-evolving-recommender.ts",
    "packages/contracts/vault-reader.ts",
    "apps/web/src/liquid-glass.ts",
    "apps/web/src/pet-3d-motion.ts",
  ];

  for (const rel of consolidated) {
    const src = readFileSync(join(ROOT, rel), "utf8");
    assert.equal(
      /\bfunction\s+clamp\s*\(/.test(src),
      false,
      `Local function clamp still present in ${rel}`,
    );
    assert.ok(
      src.includes("clamp") && src.includes("math.js"),
      `Expected math.js clamp import in ${rel}`,
    );
  }
});

test("MAINT-01-B: shared readStored helper handles storage safely and replaces duplicates in presentation.ts and theme.ts", () => {
  const backing = new Map<string, string>([["k1", "cinematic"]]);
  const fakeStorage = {
    getItem: (k: string) => backing.get(k) ?? null,
  };
  assert.equal(readStored(fakeStorage, "k1"), "cinematic");
  assert.equal(readStored(fakeStorage, "missing"), null);
  assert.equal(readStored(undefined, "k1"), null);
  assert.equal(
    readStored(
      {
        getItem: () => {
          throw new Error("storage blocked");
        },
      },
      "k1",
    ),
    null,
  );

  for (const rel of ["apps/web/src/presentation.ts", "apps/web/src/theme.ts"]) {
    const src = readFileSync(join(ROOT, rel), "utf8");
    assert.equal(
      /\bfunction\s+readStored\s*\(/.test(src),
      false,
      `Local function readStored still present in ${rel}`,
    );
    assert.ok(
      src.includes('from "./storage.js"'),
      `Expected ./storage.js import in ${rel}`,
    );
  }
});

test("MAINT-01-C: readCursorTrailEnabled has a single canonical definition imported by study.tsx", async () => {
  const studyModulePath: string = "../apps/web/src/study.js";
  const studyMod = (await import(studyModulePath)) as {
    readCursorTrailEnabled: typeof trailRead;
  };
  assert.equal(studyMod.readCursorTrailEnabled, trailRead);
  const studySrc = readFileSync(join(ROOT, "apps/web/src/study.tsx"), "utf8");
  const trailSrc = readFileSync(
    join(ROOT, "apps/web/src/shell/StarCursorTrail.tsx"),
    "utf8",
  );
  assert.equal(
    /\bfunction\s+readCursorTrailEnabled\s*\(/.test(studySrc),
    false,
    "study.tsx must not define a duplicate readCursorTrailEnabled function",
  );
  assert.ok(
    studySrc.includes('from "./shell/StarCursorTrail.js"'),
    "study.tsx must import readCursorTrailEnabled from ./shell/StarCursorTrail.js",
  );
  assert.equal(
    (trailSrc.match(/\bfunction\s+readCursorTrailEnabled\s*\(/g) ?? []).length,
    1,
    "StarCursorTrail.tsx must hold the single canonical readCursorTrailEnabled definition",
  );
});

test("MAINT-01-D: Cinematic 3D .app-footer renders as centered glass micro-pill with Light/Dark parity, vendor order, and zero amber", () => {
  const cinematicCss = readFileSync(
    join(ROOT, "apps/web/src/cinematic.css"),
    "utf8",
  );
  const polishCss = readFileSync(
    join(ROOT, "apps/web/src/impeccable-polish.css"),
    "utf8",
  );

  const footerBlockMatch = cinematicCss.match(
    /:root\[data-presentation-mode="cinematic"\]\s+\.app-footer\s*\{([^}]+)\}/,
  );
  assert.ok(footerBlockMatch && footerBlockMatch[1], "Missing Cinematic .app-footer block");
  const footerBlock = footerBlockMatch[1];

  assert.ok(footerBlock.includes("width: fit-content;"));
  assert.ok(footerBlock.includes("max-width: calc(100% - 24px);"));
  assert.ok(footerBlock.includes("margin: 16px auto 104px;"));
  assert.ok(footerBlock.includes("padding: 6px 16px;"));
  assert.ok(footerBlock.includes("border-radius: 999px;"));
  assert.ok(footerBlock.includes("gap: 10px 14px;"));
  assert.ok(footerBlock.includes("font-size: 0.78rem;"));

  const webkitIdx = footerBlock.indexOf("-webkit-backdrop-filter:");
  const stdIdx = footerBlock.indexOf("\n  backdrop-filter:");
  assert.ok(webkitIdx !== -1 && stdIdx !== -1 && webkitIdx < stdIdx);

  const lightFooterMatch = cinematicCss.match(
    /:root\[data-presentation-mode="cinematic"\]\[data-theme="light"\]\s+\.app-footer\s*\{([^}]+)\}/,
  );
  assert.ok(lightFooterMatch && lightFooterMatch[1], "Missing Light Cinematic .app-footer block");
  const lightWebkitIdx = lightFooterMatch[1].indexOf("-webkit-backdrop-filter:");
  const lightStdIdx = lightFooterMatch[1].indexOf("\n  backdrop-filter:");
  assert.ok(lightWebkitIdx !== -1 && lightStdIdx !== -1 && lightWebkitIdx < lightStdIdx);

  assert.equal(AMBER_RE.test(cinematicCss), false);
  assert.equal(AMBER_RE.test(polishCss), false);
  assert.equal(polishCss.includes(".cinematic-scene-container::after"), false);
  assert.equal(
    /\.app-footer\s*\{[^}]*border-top:[^;]*!important/.test(polishCss),
    false,
  );
});
