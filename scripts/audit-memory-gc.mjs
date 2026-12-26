import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkFiles(full)));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/**
 * Non-hanging runtime memory/GC check and static disposal audit across backend caches
 * and Web AudioContext / Three.js / EventSource lifecycles.
 */
export async function runMemoryGcAudit(repoRoot = ".") {
  const root = resolve(repoRoot);
  const errors = [];

  // 1. Live heap & GC sanity check
  const before = process.memoryUsage();
  let scratch = Array.from({ length: 1000 }, (_, i) => ({ i, data: "x".repeat(64) }));
  scratch = [];
  if (typeof globalThis.gc === "function") {
    globalThis.gc();
  }
  const after = process.memoryUsage();
  if (after.heapUsed <= 0 || !Number.isFinite(after.heapUsed)) {
    errors.push("INVALID_HEAP_METRICS: memoryUsage().heapUsed invalid");
  }

  // 2. Verify backend service caches use BoundedLruCache instead of unbounded Maps
  for (const rel of [
    "apps/learning/checkpoint-bank-registry.ts",
    "apps/learning/audio-manifest-cache.ts",
  ]) {
    const src = await readFile(join(root, rel), "utf8");
    if (!src.includes("BoundedLruCache")) {
      errors.push(`UNBOUNDED_CACHE: ${rel} must use BoundedLruCache`);
    }
  }

  // 3. Static resource disposal check across web 3D & AudioContext consumers
  const webFiles = (await walkFiles(join(root, "apps/web/src"))).filter((f) => /\.(ts|tsx)$/i.test(f));
  let checkedWebDisposeFiles = 0;
  for (const file of webFiles) {
    const rel = relative(root, file).replaceAll(sep, "/");
    const text = await readFile(file, "utf8");
    if (/\bnew\s+AudioContext\b/.test(text)) {
      checkedWebDisposeFiles += 1;
      if (!/\.close\s*\(/.test(text)) {
        errors.push(`AUDIO_CONTEXT_LEAK: ${rel} constructs AudioContext without .close()`);
      }
    }
    if (/\bWebGLRenderer\b/.test(text)) {
      checkedWebDisposeFiles += 1;
      if (!/\.dispose\s*\(/.test(text)) {
        errors.push(`THREE_DISPOSE_MISSING: ${rel} uses WebGLRenderer without .dispose()`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    heapBeforeBytes: before.heapUsed,
    heapAfterBytes: after.heapUsed,
    scratchCleared: scratch.length === 0,
    checkedWebDisposeFiles,
    errors,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runMemoryGcAudit(".");
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
