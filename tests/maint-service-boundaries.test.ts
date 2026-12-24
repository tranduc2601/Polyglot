import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const APPS_ROOT = path.join(REPO_ROOT, "apps");
const SERVICE_DIRS = [
  "gateway",
  "identity",
  "learning",
  "community",
  "tutor",
] as const;
const SERVICE_SET = new Set<string>(SERVICE_DIRS);

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  const walk = (current: string) => {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        walk(full);
      } else if (
        (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
        !entry.name.endsWith(".d.ts")
      ) {
        results.push(path.normalize(full));
      }
    }
  };
  walk(dir);
  return results.sort();
}

function extractImportSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const staticRe =
    /(?:^|[\r\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[\w$\s{},*]+\s+from\s+)?["']([^"']+)["']/g;
  const dynamicRe = /\b(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = staticRe.exec(source)) !== null) {
    specifiers.push(match[1]!);
  }
  while ((match = dynamicRe.exec(source)) !== null) {
    specifiers.push(match[1]!);
  }
  return specifiers;
}

test("backend services have zero cross-service relative imports", () => {
  const violations: string[] = [];
  for (const service of SERVICE_DIRS) {
    const serviceRoot = path.join(APPS_ROOT, service);
    const files = collectTsFiles(serviceRoot);
    assert.ok(files.length > 0, `expected .ts files in apps/${service}`);
    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      const relFile = path.relative(REPO_ROOT, file).split(path.sep).join("/");
      for (const specifier of extractImportSpecifiers(source)) {
        if (!specifier.startsWith(".")) continue;
        const resolved = path.resolve(path.dirname(file), specifier);
        const relToApps = path
          .relative(APPS_ROOT, resolved)
          .split(path.sep)
          .join("/");
        if (relToApps.startsWith("..")) continue;
        const targetService = relToApps.split("/")[0] ?? "";
        if (SERVICE_SET.has(targetService) && targetService !== service) {
          violations.push(`${relFile} -> ${specifier} (crosses ${service} -> ${targetService})`);
        }
      }
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Found ${violations.length} cross-service import violation(s):\n${violations.join("\n")}`,
  );
});
