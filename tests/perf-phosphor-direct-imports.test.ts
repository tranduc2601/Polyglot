import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import test from "node:test";

const ROOT = resolve(".");
const WEB_SRC = join(ROOT, "apps", "web", "src");
const SOURCE_EXT_RE = /\.(?:ts|tsx|mts|js|jsx|mjs)$/;
const ROOT_BARREL_RE = /\bfrom\s+["']@phosphor-icons\/react["']/;

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile() && SOURCE_EXT_RE.test(entry.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

test("PERF-PHOSPHOR-01: apps/web/src has zero root @phosphor-icons/react barrel imports", () => {
  const offenders: string[] = [];
  for (const file of walkFiles(WEB_SRC)) {
    const content = readFileSync(file, "utf8");
    if (ROOT_BARREL_RE.test(content)) {
      offenders.push(relative(ROOT, file).replaceAll(sep, "/"));
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `Found root @phosphor-icons/react barrel imports: ${offenders.join(", ")}`,
  );
});

test("PERF-PHOSPHOR-02: package.json test script unifies --no-wasm-code-gc and adaptive TEST_CONCURRENCY while keeping CI=2", async () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
    scripts?: Record<string, string>;
  };
  const testScript = pkg.scripts?.test ?? "";
  assert.ok(
    testScript.includes("scripts/run-ci-tests.mjs") ||
      testScript.includes("--no-wasm-code-gc"),
    `Expected package.json test script to use scripts/run-ci-tests.mjs or --no-wasm-code-gc, got: ${testScript}`,
  );

  const runnerPath = join(ROOT, "scripts", "run-ci-tests.mjs");
  const runnerSrc = readFileSync(runnerPath, "utf8");
  assert.ok(runnerSrc.includes("--no-wasm-code-gc"));
  assert.ok(runnerSrc.includes('"--import"'));
  assert.ok(runnerSrc.includes("TEST_CONCURRENCY"));

  const runnerMod = (await import(
    new URL("../scripts/run-ci-tests.mjs", import.meta.url).href
  )) as {
    resolveTestConcurrency?: (
      env?: Record<string, string | undefined>,
      cpuCount?: number,
    ) => number;
  };
  assert.equal(typeof runnerMod.resolveTestConcurrency, "function");
  assert.equal(runnerMod.resolveTestConcurrency!({ CI: "true" }, 16), 2);
  assert.equal(runnerMod.resolveTestConcurrency!({ CI: "1" }, 16), 2);
  assert.equal(runnerMod.resolveTestConcurrency!({ TEST_CONCURRENCY: "3" }, 16), 3);
  assert.equal(runnerMod.resolveTestConcurrency!({ CI: "true", TEST_CONCURRENCY: "3" }, 16), 3);
  assert.equal(runnerMod.resolveTestConcurrency!({}, 12), 4);
  assert.equal(runnerMod.resolveTestConcurrency!({}, 6), 3);
  assert.equal(runnerMod.resolveTestConcurrency!({}, 4), 2);
  assert.equal(runnerMod.resolveTestConcurrency!({}, 2), 2);
});
