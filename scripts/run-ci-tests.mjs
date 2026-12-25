import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const CORPUS_DEPENDENT_TESTS = new Set([
  "tests/upgrade-content-dossiers.test.ts",
  "tests/vault-quality-tiers.test.ts",
]);

function walkTests(dir, root) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTests(full, root));
    else if (entry.isFile() && entry.name.endsWith(".test.ts")) {
      out.push(relative(root, full).replaceAll(sep, "/"));
    }
  }
  return out.sort();
}

const root = resolve(".");
const hasLocalCorpus = existsSync(resolve(root, "../../TaiLieu/graded-readers/README.md"));
const allTests = walkTests(join(root, "tests"), root);
const selected = hasLocalCorpus
  ? allTests
  : allTests.filter((t) => !CORPUS_DEPENDENT_TESTS.has(t));

if (!hasLocalCorpus) {
  console.log(
    `[test:ci] External ../../TaiLieu corpus absent; skipping ${CORPUS_DEPENDENT_TESTS.size} local-corpus suite(s): ${[...CORPUS_DEPENDENT_TESTS].join(", ")}`,
  );
}

const BATCH_SIZE = 40;

for (let i = 0; i < selected.length; i += BATCH_SIZE) {
  const batch = selected.slice(i, i + BATCH_SIZE);
  const result = spawnSync(
    process.execPath,
    [
      "--no-wasm-code-gc",
      "--import",
      "tsx",
      "--test",
      "--test-concurrency=2",
      ...batch,
    ],
    { stdio: "inherit", shell: false },
  );
  if ((result.status ?? 1) !== 0) {
    process.exit(result.status ?? 1);
  }
}

process.exit(0);
