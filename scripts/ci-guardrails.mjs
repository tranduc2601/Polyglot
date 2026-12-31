import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { runDocsCheck } from "./docs-check.mjs";

const FORBIDDEN_TRACKED_PREFIXES = [
  ".data/",
  "backups/",
  "polyglot-workspace/",
  ".worktrees/",
  ".superpowers/",
  "playwright-report/",
  "playwright-stroke-results/",
  "test-results/",
  "dist/",
  "dist-server/",
  "data/vault/",
  "data/testbank/",
  "data/testbank-errata/",
];

const FORBIDDEN_TRACKED_EXT_RE = /\.(log|tar\.zst|age|sql\.gz|dump|bak|pem|key|p12|pfx)$/i;
const ENV_FILE_RE = /(^|\/)\.env(\.|$)/;

const SECRET_RULES = [
  { name: "openai_key", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/ },
  { name: "github_pat", re: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{30,}\b/ },
  { name: "aws_access_key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "private_key_block", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
];

const TEXT_SCAN_EXT_RE = /\.(ts|tsx|mts|js|mjs|cjs|json|ya?ml|conf|sh|md)$/i;
const AMBER_SCAN_EXT_RE = /\.(ts|tsx|js|jsx|css|svg|html)$/i;
const BANNED_AMBER_HEX_RE = /#(?:F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB)\b/gi;
const LEGACY_AMBER_HEX_ALLOWLIST = new Map([
  ["apps/web/src/app-icons.tsx", 1],
  ["apps/web/src/living-flame-effect.tsx", 1],
]);
const LARGE_SOURCE_ALLOWLIST = new Set(["apps/learning/content.ts"]);
const MAX_SOURCE_BYTES = 6 * 1024 * 1024;

export function scanBannedAmberHex(source, relPath) {
  const normalized = relPath.replaceAll("\\", "/");
  const inScope =
    normalized.startsWith("apps/web/src/") ||
    normalized.startsWith("apps/web/public/images/");
  if (!inScope) return [];
  if (
    normalized.startsWith("apps/web/src/tests/") ||
    /\.(?:test|spec)\.[mc]?[jt]sx?$/i.test(normalized)
  ) {
    return [];
  }
  const matches = source.match(BANNED_AMBER_HEX_RE) ?? [];
  const allowed = LEGACY_AMBER_HEX_ALLOWLIST.get(normalized) ?? 0;
  if (matches.length <= allowed) return [];
  return [`BANNED_AMBER_HEX: ${normalized} (${matches.join(", ")})`];
}

export function checkBackdropFilterPrefixOrder(cssText, relPath) {
  const normalized = relPath.replaceAll("\\", "/");
  const cleaned = cssText.replace(/\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\r\n]/g, " "),
  );
  const errors = [];
  const tokens = cleaned.split(/([{};])/);
  let lineNum = 1;
  let prevProp = "";
  for (const token of tokens) {
    if (token === "{" || token === "}") {
      prevProp = "";
      continue;
    }
    if (token === ";") {
      continue;
    }
    const leadingMatch = token.match(/^[\s\r\n]*/);
    const leadingLines = leadingMatch
      ? (leadingMatch[0].match(/\n/g) ?? []).length
      : 0;
    const declLine = lineNum + leadingLines;
    const trimmed = token.trim();
    const propMatch = trimmed.match(/^([a-zA-Z-]+)\s*:/);
    if (propMatch) {
      const prop = propMatch[1].toLowerCase();
      if (prop === "backdrop-filter" && prevProp !== "-webkit-backdrop-filter") {
        errors.push(
          `CSS_BACKDROP_FILTER_ORDER: ${normalized}:${declLine} (require -webkit-backdrop-filter immediately before backdrop-filter)`,
        );
      }
      prevProp = prop;
    } else if (trimmed.length > 0) {
      prevProp = "";
    }
    lineNum += (token.match(/\n/g) ?? []).length;
  }
  return errors;
}

function listTrackedFiles(root) {
  const raw = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "buffer",
    maxBuffer: 16 * 1024 * 1024,
  });
  return raw
    .toString("utf8")
    .split("\0")
    .map((p) => p.replaceAll("\\", "/").trim())
    .filter(Boolean);
}

export async function runCiGuardrails(repoRoot = ".") {
  const root = resolve(repoRoot);
  const tracked = listTrackedFiles(root);
  const errors = [];
  const warnings = [];

  let scannedSources = 0;
  let scannedTests = 0;

  for (const rel of tracked) {
    const abs = join(root, rel);

    // 1. Forbidden tracked artifact / secret / runtime directories & files
    if (FORBIDDEN_TRACKED_PREFIXES.some((prefix) => rel.startsWith(prefix))) {
      errors.push(`FORBIDDEN_TRACKED_PATH: ${rel}`);
      continue;
    }
    if (FORBIDDEN_TRACKED_EXT_RE.test(rel)) {
      errors.push(`FORBIDDEN_TRACKED_EXT: ${rel}`);
      continue;
    }
    if (ENV_FILE_RE.test(rel) && !rel.endsWith(".example")) {
      errors.push(`FORBIDDEN_ENV_FILE: ${rel}`);
      continue;
    }

    let size = 0;
    try {
      size = statSync(abs).size;
    } catch {
      continue;
    }

    // 2. Large-file source guard
    if (
      (rel.startsWith("apps/") || rel.startsWith("packages/")) &&
      size > MAX_SOURCE_BYTES &&
      !LARGE_SOURCE_ALLOWLIST.has(rel)
    ) {
      errors.push(`OVERSIZED_SOURCE_FILE: ${rel} (${(size / (1024 * 1024)).toFixed(2)} MiB > 6 MiB)`);
    }

    const needsAmberOrCssScan =
      (rel.startsWith("apps/web/src/") || rel.startsWith("apps/web/public/images/")) &&
      AMBER_SCAN_EXT_RE.test(rel) &&
      size <= MAX_SOURCE_BYTES;
    const needsTextScan = TEXT_SCAN_EXT_RE.test(rel) && size <= MAX_SOURCE_BYTES;
    if (!needsTextScan && !needsAmberOrCssScan) continue;
    const text = readFileSync(abs, "utf8");

    if (needsAmberOrCssScan) {
      errors.push(...scanBannedAmberHex(text, rel));
      if (rel.startsWith("apps/web/src/") && rel.endsWith(".css")) {
        errors.push(...checkBackdropFilterPrefixOrder(text, rel));
      }
    }

    if (!needsTextScan) continue;
    scannedSources += 1;

    // 3. Secret scan (skip fixtures and self)
    if (!rel.startsWith("tests/fixtures/") && rel !== "scripts/ci-guardrails.mjs") {
      for (const rule of SECRET_RULES) {
        if (rule.re.test(text)) {
          errors.push(`POTENTIAL_SECRET (${rule.name}): ${rel}`);
        }
      }
    }

    // 4. Module architectural boundary checks (value imports only; type-only imports erase at compile time)
    if (
      (rel.startsWith("apps/community/") || rel.startsWith("apps/tutor/")) &&
      /^(?!\s*import\s+type\b).*?\bfrom\s+["'][^"']*learning\/content(?:\.js|\.ts)?["']/m.test(text)
    ) {
      errors.push(`BOUNDARY_VIOLATION: ${rel} imports heavy learning/content module directly`);
    }
    if (
      rel.startsWith("apps/web/src/") &&
      /^(?!\s*import\s+type\b).*?\bfrom\s+["'](?:\.\.\/){2,}(?:apps\/(?:learning|identity|community|tutor|gateway)|packages\/runtime)\//m.test(text)
    ) {
      errors.push(`BOUNDARY_VIOLATION: browser file ${rel} imports server-only module`);
    }
    if (
      rel.startsWith("packages/contracts/") &&
      /^(?!\s*import\s+type\b).*?\bfrom\s+["'][^"']*(?:apps\/|packages\/runtime\/)/m.test(text)
    ) {
      errors.push(`BOUNDARY_VIOLATION: shared contract ${rel} depends on app or runtime`);
    }

    // 5. Anti-weakening checks on tests/ (ban .only, unconditional .skip("..."), and passWithNoTests)
    if (rel.startsWith("tests/") && /\.(?:test|spec)\.[mc]?[jt]sx?$/i.test(rel)) {
      scannedTests += 1;
      if (/\b(?:test|it|describe)\.only\s*\(/.test(text)) {
        errors.push(`FOCUSED_TEST_FORBIDDEN (.only): ${rel}`);
      }
      if (/\b(?:test|it|describe)\.skip\s*\(\s*["'`]/.test(text)) {
        errors.push(`STATIC_SKIP_FORBIDDEN (.skip): ${rel}`);
      }
      if (/\bpassWithNoTests\b/.test(text)) {
        errors.push(`PASS_WITH_NO_TESTS_FORBIDDEN: ${rel}`);
      }
    }
  }

  // 6. Documentation integrity check (broken links, paths, orphans, lifecycle metadata, OpenAPI parity)
  const docsReport = await runDocsCheck(root);
  if (!docsReport.ok) {
    errors.push(...docsReport.errors);
  }

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    trackedFiles: tracked.length,
    scannedSources,
    scannedTests,
    checkedDocs: docsReport.checkedDocs,
    checkedOpenApiRoutes: docsReport.checkedRoutes,
    warnings,
    errors,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runCiGuardrails(".");
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
