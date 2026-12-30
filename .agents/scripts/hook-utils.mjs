import { readFileSync } from "node:fs";
import { dirname, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = resolve(SCRIPT_DIR, "..", "..");

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "throw",
  "case",
  "in",
  "of",
  "typeof",
  "void",
  "delete",
  "await",
  "yield",
  "new",
  "else",
  "do",
  "instanceof",
]);

const URL_SCHEME_RE = /(?:^|[^A-Za-z0-9+.-])(?:https?|file|wss?|ftp):$/i;

export function readStdinJson() {
  try {
    const raw = readFileSync(0, "utf8").trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function emit(payload) {
  process.stdout.write(JSON.stringify(payload));
}

export function getArg(args, ...names) {
  if (!args || typeof args !== "object") return undefined;
  for (const name of names) {
    if (Object.prototype.hasOwnProperty.call(args, name)) return args[name];
  }
  const lowerEntries = Object.entries(args).map(([k, v]) => [k.toLowerCase(), v]);
  for (const name of names) {
    const target = name.toLowerCase();
    const hit = lowerEntries.find(([k]) => k === target);
    if (hit) return hit[1];
  }
  return undefined;
}

export function normPath(raw) {
  if (typeof raw !== "string") return "";
  let s = raw.trim().replaceAll("\\", "/");
  if (s.startsWith("//?/")) s = s.slice(4);
  if (/^[A-Za-z]:\//.test(s)) {
    const drive = s[0].toLowerCase();
    const rest = posix.normalize(s.slice(2)).replace(/\/+$/, "");
    return `${drive}:${rest === "/" ? "/" : rest.startsWith("/") ? rest : `/${rest}`}`;
  }
  if (s.startsWith("/")) {
    const n = posix.normalize(s);
    return n.length > 1 ? n.replace(/\/+$/, "") : n;
  }
  const n = posix.normalize(s).replace(/^\.\//, "");
  return n.length > 1 ? n.replace(/\/+$/, "") : n;
}

export function isAbsNormalized(p) {
  return /^[a-z]:\//.test(p) || p.startsWith("/");
}

export function resolveRepoRoot(event) {
  if (event && typeof event.cwd === "string" && event.cwd.trim()) {
    return resolve(event.cwd);
  }
  if (event && Array.isArray(event.workspacePaths) && typeof event.workspacePaths[0] === "string" && event.workspacePaths[0].trim()) {
    return resolve(event.workspacePaths[0]);
  }
  return DEFAULT_REPO_ROOT;
}

export function toRepoRelative(rawPath, repoRoot) {
  const norm = normPath(rawPath);
  const rootNorm = normPath(repoRoot);
  if (!norm) return { norm: "", rel: "", insideRepo: false };
  if (!isAbsNormalized(norm)) {
    const escapes = norm === ".." || norm.startsWith("../");
    return { norm, rel: norm, insideRepo: !escapes };
  }
  const isWin = /^[a-z]:\//.test(norm) && /^[a-z]:\//.test(rootNorm);
  const cmpNorm = isWin ? norm.toLowerCase() : norm;
  const cmpRoot = isWin ? rootNorm.toLowerCase() : rootNorm;
  if (cmpNorm === cmpRoot) return { norm, rel: ".", insideRepo: true };
  if (cmpNorm.startsWith(`${cmpRoot}/`)) {
    return { norm, rel: norm.slice(rootNorm.length + 1), insideRepo: true };
  }
  return { norm, rel: norm, insideRepo: false };
}

export function scanJs(text) {
  const comments = [];
  let code = "";
  let line = 1;
  let i = 0;
  let canRegex = true;
  let prevNonWs = "";
  let word = "";
  const templateStack = [];
  const len = text.length;

  function flushWord() {
    if (word) {
      if (REGEX_PRECEDING_KEYWORDS.has(word)) canRegex = true;
      else canRegex = false;
      word = "";
    }
  }

  while (i < len) {
    const ch = text[i];
    const next = i + 1 < len ? text[i + 1] : "";

    if (templateStack.length > 0 && templateStack[templateStack.length - 1] === 0 && ch === "}") {
      flushWord();
      templateStack.pop();
      code += "}";
      i += 1;
      while (i < len) {
        const tc = text[i];
        if (tc === "\\") {
          if (i + 1 < len) {
            if (text[i + 1] === "\n") line += 1;
            i += 2;
          } else {
            i += 1;
          }
          continue;
        }
        if (tc === "`") {
          code += " ";
          i += 1;
          canRegex = false;
          prevNonWs = "`";
          break;
        }
        if (tc === "$" && i + 1 < len && text[i + 1] === "{") {
          templateStack.push(0);
          code += "${";
          i += 2;
          canRegex = true;
          prevNonWs = "{";
          break;
        }
        if (tc === "\n") {
          line += 1;
          code += "\n";
        }
        i += 1;
      }
      continue;
    }

    if (ch === "'" || ch === "\"") {
      flushWord();
      const quote = ch;
      code += " ";
      i += 1;
      while (i < len) {
        const sc = text[i];
        if (sc === "\\") {
          if (i + 1 < len) {
            if (text[i + 1] === "\n") {
              line += 1;
              code += "\n";
            }
            i += 2;
          } else {
            i += 1;
          }
          continue;
        }
        if (sc === "\n") {
          line += 1;
          code += "\n";
          i += 1;
          break;
        }
        if (sc === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      canRegex = false;
      prevNonWs = quote;
      continue;
    }

    if (ch === "`") {
      flushWord();
      code += " ";
      i += 1;
      while (i < len) {
        const tc = text[i];
        if (tc === "\\") {
          if (i + 1 < len) {
            if (text[i + 1] === "\n") {
              line += 1;
              code += "\n";
            }
            i += 2;
          } else {
            i += 1;
          }
          continue;
        }
        if (tc === "`") {
          i += 1;
          canRegex = false;
          prevNonWs = "`";
          break;
        }
        if (tc === "$" && i + 1 < len && text[i + 1] === "{") {
          templateStack.push(0);
          code += "${";
          i += 2;
          canRegex = true;
          prevNonWs = "{";
          break;
        }
        if (tc === "\n") {
          line += 1;
          code += "\n";
        }
        i += 1;
      }
      continue;
    }

    if (ch === "/" && next === "/") {
      flushWord();
      const before = text.slice(Math.max(0, i - 10), i);
      if (URL_SCHEME_RE.test(before)) {
        code += ch + next;
        i += 2;
        continue;
      }
      comments.push({ line, kind: "line comment" });
      i += 2;
      while (i < len && text[i] !== "\n") i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      flushWord();
      const isJsx = prevNonWs === "{";
      comments.push({ line, kind: isJsx ? "JSX block comment" : "block comment" });
      i += 2;
      while (i < len) {
        if (text[i] === "\n") {
          line += 1;
          code += "\n";
        }
        if (text[i] === "*" && i + 1 < len && text[i + 1] === "/") {
          i += 2;
          break;
        }
        i += 1;
      }
      continue;
    }

    if (ch === "/" && canRegex) {
      flushWord();
      let inClass = false;
      let j = i + 1;
      let closed = false;
      while (j < len) {
        const rc = text[j];
        if (rc === "\n") break;
        if (rc === "\\") {
          j += 2;
          continue;
        }
        if (rc === "[") inClass = true;
        else if (rc === "]") inClass = false;
        else if (rc === "/" && !inClass) {
          closed = true;
          j += 1;
          while (j < len && /[a-z]/i.test(text[j])) j += 1;
          break;
        }
        j += 1;
      }
      if (closed) {
        code += " ";
        i = j;
        canRegex = false;
        prevNonWs = "/";
        continue;
      }
    }

    if (/[A-Za-z0-9_$]/.test(ch)) {
      word += ch;
      code += ch;
      prevNonWs = ch;
      i += 1;
      continue;
    }

    flushWord();
    if (ch === "{") {
      if (templateStack.length > 0) templateStack[templateStack.length - 1] += 1;
      canRegex = true;
    } else if (ch === "}") {
      if (templateStack.length > 0) templateStack[templateStack.length - 1] -= 1;
      canRegex = true;
    } else if (ch === "(" || ch === "[" || ch === "," || ch === ";" || ch === ":" || ch === "?" || ch === "!" || ch === "=" || ch === "&" || ch === "|" || ch === "+" || ch === "-" || ch === "*" || ch === "%" || ch === "^" || ch === "~" || ch === "<" || ch === ">") {
      canRegex = true;
    } else if (ch === ")" || ch === "]") {
      canRegex = false;
    }

    if (ch === "\n") line += 1;
    if (!/\s/.test(ch)) prevNonWs = ch;
    code += ch;
    i += 1;
  }

  flushWord();
  return { comments, code };
}
