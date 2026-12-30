import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, isAbsolute, resolve } from "node:path";
import { emit, getArg, readStdinJson, resolveRepoRoot, scanJs, toRepoRelative } from "./hook-utils.mjs";

const ALLOWED_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"]);
const MAX_SCAN_BYTES = 2 * 1024 * 1024;
const FORBIDDEN_COLOR_TOKEN = "am" + "ber";
const FORBIDDEN_COLOR_RE = new RegExp(`\\b${FORBIDDEN_COLOR_TOKEN}\\b`, "i");

function findCssComments(text) {
  const comments = [];
  let line = 1;
  let i = 0;
  const len = text.length;
  while (i < len) {
    const ch = text[i];
    if (ch === "'" || ch === "\"") {
      const q = ch;
      i += 1;
      while (i < len) {
        if (text[i] === "\\") {
          if (i + 1 < len && text[i + 1] === "\n") line += 1;
          i += 2;
          continue;
        }
        if (text[i] === "\n") line += 1;
        if (text[i] === q) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === "/" && i + 1 < len && text[i + 1] === "*") {
      comments.push({ line, kind: "block comment" });
      i += 2;
      while (i < len) {
        if (text[i] === "\n") line += 1;
        if (text[i] === "*" && i + 1 < len && text[i + 1] === "/") {
          i += 2;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === "\n") line += 1;
    i += 1;
  }
  return comments;
}

function findUnprefixedBackdropFilter(text) {
  const hits = [];
  const lines = text.split(/\r?\n/);
  let prevNonEmpty = "";
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const trimmed = line.trim();
    if (/(?:^|[;{\s])backdrop-filter\s*:/i.test(line)) {
      const inlineMatch = line.match(/-webkit-backdrop-filter\s*:[^;]*;\s*backdrop-filter\s*:/i);
      const prevHasPrefix = /-webkit-backdrop-filter\s*:/i.test(prevNonEmpty);
      if (!inlineMatch && !prevHasPrefix) {
        hits.push(idx + 1);
      }
    }
    if (trimmed.length > 0) prevNonEmpty = trimmed;
  }
  return hits;
}

function main() {
  const event = readStdinJson();
  if (!event) {
    emit({});
    return;
  }
  const rawPath = getArg(event.toolCall?.args, "Path", "TargetFile", "filePath");
  if (typeof rawPath !== "string" || !rawPath.trim()) {
    emit({});
    return;
  }
  const ext = extname(rawPath).toLowerCase();
  if (!ALLOWED_EXTS.has(ext)) {
    emit({});
    return;
  }
  const repoRoot = resolveRepoRoot(event);
  const absPath = isAbsolute(rawPath) ? resolve(rawPath) : resolve(repoRoot, rawPath);
  const { rel, insideRepo } = toRepoRelative(absPath, repoRoot);
  if (!insideRepo || !existsSync(absPath)) {
    emit({});
    return;
  }
  const stat = statSync(absPath);
  if (!stat.isFile() || stat.size > MAX_SCAN_BYTES) {
    emit({});
    return;
  }
  const text = readFileSync(absPath, "utf8");
  const violations = [];

  if (ext === ".css") {
    for (const c of findCssComments(text)) {
      violations.push(`${rel}:${c.line}: forbidden ${c.kind}`);
    }
    for (const lineNum of findUnprefixedBackdropFilter(text)) {
      violations.push(`${rel}:${lineNum}: backdrop-filter missing preceding -webkit-backdrop-filter`);
    }
  } else {
    for (const c of scanJs(text).comments) {
      violations.push(`${rel}:${c.line}: forbidden ${c.kind}`);
    }
  }

  const lines = text.split(/\r?\n/);
  for (let idx = 0; idx < lines.length; idx += 1) {
    if (FORBIDDEN_COLOR_RE.test(lines[idx])) {
      violations.push(`${rel}:${idx + 1}: forbidden ${FORBIDDEN_COLOR_TOKEN} token`);
    }
  }

  if (violations.length === 0) {
    emit({});
    return;
  }

  const original = typeof event.result === "string" ? event.result : "";
  const prefix = original.length > 0 ? `${original}\n\n` : "";
  emit({
    overwriteResult: `${prefix}[POLYGLOT HOOK POST-EDIT VIOLATION]\n${violations.join("\n")} — Fix immediately before continuing.`,
  });
}

try {
  main();
} catch {
  emit({});
}
