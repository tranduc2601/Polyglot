import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { emit, readStdinJson, resolveRepoRoot } from "./hook-utils.mjs";

const STOP_TERMINATION_SKIP = new Set([
  "USER_CANCELED",
  "MAX_FORCED_INVOCATIONS",
  "MAX_INVOCATIONS",
  "MAX_TOKEN_BUDGET_EXCEEDED",
  "ERROR",
]);

const RELEVANT_FILE_RE = /\.(?:ts|tsx|mts|js|jsx|mjs|cjs|css|json|md|ya?ml|conf|sh)$/i;
const RELEVANT_NAME_RE = /(?:^|\/)(?:\.gitignore|package\.json|hooks\.json)$/i;

function hasRelevantChanges(repoRoot) {
  const res = spawnSync("git", ["--no-pager", "status", "--porcelain"], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 4000,
    windowsHide: true,
  });
  if (res.error || res.status !== 0 || !res.stdout) return false;
  const lines = res.stdout.split(/\r?\n/).filter((l) => l.length >= 4);
  for (const line of lines) {
    let raw = line.slice(3).trim();
    const arrowIdx = raw.indexOf(" -> ");
    if (arrowIdx !== -1) raw = raw.slice(arrowIdx + 4).trim();
    if (raw.startsWith("\"") && raw.endsWith("\"")) raw = raw.slice(1, -1);
    const norm = raw.replaceAll("\\", "/");
    if (RELEVANT_FILE_RE.test(norm) || RELEVANT_NAME_RE.test(norm)) {
      return true;
    }
  }
  return false;
}

function summarizeGuardrailFailure(stdout, stderr) {
  try {
    const parsed = JSON.parse(stdout);
    if (parsed && Array.isArray(parsed.errors) && parsed.errors.length > 0) {
      return parsed.errors.slice(0, 15).join("\n").slice(0, 1500);
    }
  } catch {
  }
  const combined = `${stdout ?? ""}\n${stderr ?? ""}`
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return combined.slice(0, 15).join("\n").slice(0, 1500) || "ci-guardrails.mjs exited non-zero";
}

function main() {
  const event = readStdinJson();
  if (!event) {
    emit({});
    return;
  }
  if (Number(event.executionNum ?? 0) >= 2) {
    emit({});
    return;
  }
  if (typeof event.terminationReason === "string" && STOP_TERMINATION_SKIP.has(event.terminationReason)) {
    emit({});
    return;
  }
  const repoRoot = resolveRepoRoot(event);
  if (!hasRelevantChanges(repoRoot)) {
    emit({});
    return;
  }
  const guardrailsPath = join(repoRoot, "scripts", "ci-guardrails.mjs");
  if (!existsSync(guardrailsPath)) {
    emit({});
    return;
  }
  const res = spawnSync(process.execPath, [guardrailsPath], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 18000,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (res.error || res.signal !== null || res.status === null) {
    emit({});
    return;
  }
  if (res.status === 0) {
    emit({});
    return;
  }
  const detail = summarizeGuardrailFailure(res.stdout, res.stderr);
  emit({
    decision: "continue",
    reason: `ci-guardrails.mjs failed:\n${detail}`,
  });
}

try {
  main();
} catch {
  emit({});
}
