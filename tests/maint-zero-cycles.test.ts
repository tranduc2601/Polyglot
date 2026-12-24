import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function collectSourceFiles(roots: readonly string[]): string[] {
  const results: string[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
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
  for (const r of roots) {
    walk(path.join(REPO_ROOT, r));
  }
  return results.sort();
}

function resolveRelativeImport(
  fromFile: string,
  specifier: string,
  fileSet: ReadonlySet<string>,
): string | null {
  if (!specifier.startsWith(".")) return null;
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [
    base,
    base.replace(/\.js$/, ".ts"),
    base.replace(/\.js$/, ".tsx"),
    base.replace(/\.jsx$/, ".tsx"),
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
  for (const candidate of candidates) {
    const normalized = path.normalize(candidate);
    if (fileSet.has(normalized)) return normalized;
  }
  return null;
}

function detectImportCycles(files: readonly string[]): string[] {
  const fileSet = new Set(files);
  const graph = new Map<string, string[]>();
  const importRe =
    /(?:^|[\r\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g;

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    const deps = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = importRe.exec(source)) !== null) {
      const target = resolveRelativeImport(file, match[1]!, fileSet);
      if (target && target !== file) deps.add(target);
    }
    graph.set(file, [...deps].sort());
  }

  const visited = new Set<string>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const seen = new Set<string>();
  const cycles: string[] = [];

  const dfs = (node: string) => {
    visited.add(node);
    onStack.add(node);
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (!visited.has(next)) {
        dfs(next);
      } else if (onStack.has(next)) {
        const start = stack.indexOf(next);
        const rel = stack
          .slice(start)
          .map((item) =>
            path.relative(REPO_ROOT, item).split(path.sep).join("/"),
          );
        const min = rel.reduce((a, b) => (a < b ? a : b));
        const rot = rel.indexOf(min);
        const canonical = [...rel.slice(rot), ...rel.slice(0, rot)].join(
          " -> ",
        );
        if (!seen.has(canonical)) {
          seen.add(canonical);
          cycles.push(canonical);
        }
      }
    }
    stack.pop();
    onStack.delete(node);
  };

  for (const file of files) {
    if (!visited.has(file)) dfs(file);
  }
  return cycles.sort();
}

test("packages and apps have zero circular ES import cycles", () => {
  const files = collectSourceFiles(["packages", "apps"]);
  assert.ok(files.length > 0, "expected TypeScript source files");
  const cycles = detectImportCycles(files);
  assert.deepEqual(
    cycles,
    [],
    `Found ${cycles.length} circular import cycle(s):\n${cycles.join("\n")}`,
  );
});
