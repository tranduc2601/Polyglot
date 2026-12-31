import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import * as guardrailsNs from "../scripts/ci-guardrails.mjs";

const guardrails = guardrailsNs as unknown as {
  runCiGuardrails: (repoRoot?: string) => Promise<{ ok: boolean; errors: string[] }>;
  scanBannedAmberHex: (source: string, relPath: string) => string[];
  checkBackdropFilterPrefixOrder: (cssText: string, relPath: string) => string[];
};

const REPO_ROOT = process.cwd();

test("ARCH-GUARD-01: banned amber hex check rejects synthetic amber tokens and passes current repo", async () => {
  assert.equal(typeof guardrails.scanBannedAmberHex, "function");
  const scan = guardrails.scanBannedAmberHex as (source: string, relPath: string) => string[];

  const bannedHexes = [
    "#F59E0B",
    "#D97706",
    "#B45309",
    "#FBBF24",
    "#FCD34D",
    "#FDE68A",
    "#FFFBEB",
  ];

  for (const hex of bannedHexes) {
    const cssErrors = scan(`.card { color: ${hex}; }`, "apps/web/src/synthetic.css");
    assert.ok(cssErrors.length > 0, `Expected rejection for ${hex} in apps/web/src`);
    const svgErrors = scan(
      `<svg><rect fill="${hex.toLowerCase()}" /></svg>`,
      "apps/web/public/images/synthetic.svg",
    );
    assert.ok(svgErrors.length > 0, `Expected rejection for ${hex} in apps/web/public/images`);
  }

  assert.deepEqual(
    scan(".card { color: #3B82F6; background: #0F172A; }", "apps/web/src/synthetic.css"),
    [],
  );

  const repoReport = await guardrails.runCiGuardrails(REPO_ROOT);
  assert.equal(repoReport.ok, true, `Expected clean repo guardrails, got: ${repoReport.errors.join("; ")}`);
});

test("ARCH-GUARD-02: CSS backdrop-filter check rejects missing or reversed -webkit-backdrop-filter and passes current repo", () => {
  assert.equal(typeof guardrails.checkBackdropFilterPrefixOrder, "function");
  const checkCss = guardrails.checkBackdropFilterPrefixOrder as (
    cssText: string,
    relPath: string,
  ) => string[];

  const missingPrefix = checkCss(
    ".glass {\n  backdrop-filter: blur(12px);\n}\n",
    "apps/web/src/missing.css",
  );
  assert.ok(missingPrefix.length > 0, "Expected error when -webkit-backdrop-filter is missing");

  const reversedOrder = checkCss(
    ".glass {\n  backdrop-filter: blur(12px);\n  -webkit-backdrop-filter: blur(12px);\n}\n",
    "apps/web/src/reversed.css",
  );
  assert.ok(reversedOrder.length > 0, "Expected error when backdrop-filter precedes -webkit-backdrop-filter");

  const validMultiLine = checkCss(
    ".glass {\n  -webkit-backdrop-filter: blur(12px);\n  backdrop-filter: blur(12px);\n}\n",
    "apps/web/src/valid-multi.css",
  );
  assert.deepEqual(validMultiLine, []);

  const validSingleLine = checkCss(
    ".glass { -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); }\n",
    "apps/web/src/valid-single.css",
  );
  assert.deepEqual(validSingleLine, []);

  const webSrc = path.join(REPO_ROOT, "apps", "web", "src");
  const cssFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".css")) cssFiles.push(full);
    }
  };
  walk(webSrc);
  assert.ok(cssFiles.length > 0, "Expected CSS files in apps/web/src");

  const repoErrors: string[] = [];
  for (const file of cssFiles) {
    const rel = path.relative(REPO_ROOT, file).split(path.sep).join("/");
    repoErrors.push(...checkCss(fs.readFileSync(file, "utf8"), rel));
  }
  assert.deepEqual(repoErrors, []);
});

test("ARCH-GUARD-03: AGENTS.md preserves mandatory hidden domain rules while remaining compact", () => {
  const agentsPath = path.join(REPO_ROOT, "AGENTS.md");
  const raw = fs.readFileSync(agentsPath);
  const content = raw.toString("utf8");

  assert.ok(
    raw.byteLength <= 2757,
    `AGENTS.md must achieve >= 40% reduction from 4596 B (<= 2757 B), got ${raw.byteLength} B`,
  );

  const requiredPatterns: ReadonlyArray<[string, RegExp]> = [
    ["Windows PowerShell 5.1 npm.cmd", /PowerShell\s+5\.1[\s\S]*npm\.cmd/i],
    ["GitHub CLI path", /D:\\GitHubCLI\\gh\.exe/],
    ["Dual PGlite + PostgreSQL 18", /PGlite[\s\S]*(?:PostgreSQL\s+18|PG18)/i],
    ["$0 budget", /\$0/],
    ["vi/en/zh locales", /\bvi\b[\s\S]*\ben\b[\s\S]*\bzh\b/],
    ["Light/Dark theme", /Light\/Dark/i],
    ["Basic/Cinematic3D parity", /Basic[\s/]*Cinematic3D/i],
    ["320px zero-overflow", /320px/],
    ["13+/16+ age-gate", /13\+[\s\S]*16\+/],
    ["localStorage privacy", /localStorage/],
    ["Zero comments rule", /zero comments/i],
    ["Zero amber rule", /zero amber/i],
    ["Forbidden paths", /locked-manifest\.txt/],
    ["Icon-First UI rule", /Icon-First, Zero-Text-Bloat UI Design/],
    ["Icon-First aria-label + title", /aria-label[\s\S]*title/],
    ["deslop-please pointer", /deslop-please/],
  ];

  for (const [label, re] of requiredPatterns) {
    assert.match(content, re, `AGENTS.md missing mandatory rule: ${label}`);
  }
});

test("ARCH-GUARD-04: package.json lint:arch and CI deslop-please gate are wired", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8")) as {
    scripts?: Record<string, string>;
  };
  const lintArch = pkg.scripts?.["lint:arch"] ?? "";
  assert.match(lintArch, /deslop-please/);
  assert.match(lintArch, /--lang\s+ts/);
  assert.match(lintArch, /--ignore\s+wide-directory,long-file/);
  assert.match(lintArch, /--allow\s+\.deslop-please\.allow/);

  const ciYml = fs.readFileSync(path.join(REPO_ROOT, ".github", "workflows", "ci.yml"), "utf8");
  assert.match(ciYml, /deslop-please/);
  assert.match(ciYml, /--lang\s+ts/);
  assert.match(ciYml, /--ignore\s+wide-directory,long-file/);
  assert.match(ciYml, /--allow\s+\.deslop-please\.allow/);

  const allowPath = path.join(REPO_ROOT, ".deslop-please.allow");
  assert.equal(fs.existsSync(allowPath), true, ".deslop-please.allow must exist");
  assert.ok(fs.statSync(allowPath).size > 0, ".deslop-please.allow must be non-empty");
});
