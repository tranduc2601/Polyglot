import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CORPUS_DEPENDENT_TESTS = new Set([
  "tests/upgrade-content-dossiers.test.ts",
  "tests/vault-quality-tiers.test.ts",
]);

export function resolveTestConcurrency(
  env = process.env,
  cpuCount = availableParallelism(),
) {
  const rawOverride = env.TEST_CONCURRENCY?.trim();
  if (rawOverride) {
    const parsed = Number.parseInt(rawOverride, 10);
    if (Number.isInteger(parsed) && parsed >= 1) {
      return Math.min(8, parsed);
    }
  }
  const ci = env.CI?.trim().toLowerCase();
  if (ci && ci !== "false" && ci !== "0") {
    return 2;
  }
  const safeCpu = Number.isFinite(cpuCount) && cpuCount > 0 ? cpuCount : 4;
  return Math.max(2, Math.min(4, Math.floor(safeCpu / 2)));
}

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

function runSuite() {
  const root = resolve(".");
  const cliTargets = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
  let selected;
  if (cliTargets.length > 0) {
    selected = cliTargets;
  } else {
    const hasLocalCorpus = existsSync(resolve(root, "../../TaiLieu/graded-readers/README.md"));
    const allTests = walkTests(join(root, "tests"), root);
    selected = hasLocalCorpus
      ? allTests
      : allTests.filter((t) => !CORPUS_DEPENDENT_TESTS.has(t));

    if (!hasLocalCorpus) {
      console.log(
        `[test:ci] External ../../TaiLieu corpus absent; skipping ${CORPUS_DEPENDENT_TESTS.size} local-corpus suite(s): ${[...CORPUS_DEPENDENT_TESTS].join(", ")}`,
      );
    }
  }

  const concurrency = resolveTestConcurrency();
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
        `--test-concurrency=${concurrency}`,
        ...batch,
      ],
      { stdio: "inherit", shell: false },
    );
    if ((result.status ?? 1) !== 0) {
      process.exit(result.status ?? 1);
    }
  }

  process.exit(0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSuite();
}
