import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
const IMAGE_RE = /!\[([^\]]*)\]\(([^)]+)\)/g;
const BACKTICK_RE = /`([^`\r\n]+)`/g;
const REPO_PATH_RE = /^(?:apps|packages|docs|scripts|tests|infra|config)\/[a-zA-Z0-9_./-]+$/;
const HARDCODED_WIN_PATH_RE = /(?<![A-Za-z])[A-Za-z]:[\\/]+(?:Desktop|Users|t-i-2|Program Files|NodeJS|Blender)/i;
const WINDOWS_NPM_CMD_RE = /\b(?:npm|npx)\.cmd\b/;

const RUNTIME_HEALTH_ROUTES = new Set(["GET /health/live", "GET /health/ready"]);

const IGNORED_SYSTEM_ENV_VARS = new Set([
  "CI",
  "HOME",
  "PATH",
  "PWD",
  "TEMP",
  "TMP",
  "TMPDIR",
  "USER",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "COMSPEC",
  "SHELL",
  "TERM",
  "TZ",
  "LANG",
  "LC_ALL",
  "NODE_OPTIONS",
  "NPM_CONFIG_USERCONFIG",
  "GITHUB_ACTIONS",
  "GITHUB_SHA",
  "GITHUB_REF",
  "GITHUB_RUN_ID",
]);

function walkFiles(dir, ext, list = []) {
  if (!existsSync(dir)) return list;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, ext, list);
    else if (entry.name.endsWith(ext)) list.push(full);
  }
  return list;
}

function getTrackedFiles(root) {
  try {
    const raw = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "buffer",
      maxBuffer: 16 * 1024 * 1024,
    });
    return new Set(
      raw
        .toString("utf8")
        .split("\0")
        .map((p) => p.replaceAll("\\", "/").trim())
        .filter(Boolean)
    );
  } catch {
    return new Set();
  }
}

function pathExistsInRepo(absPath, root, trackedFiles) {
  if (existsSync(absPath)) return true;
  const relPath = relative(root, absPath).replaceAll("\\", "/");
  return trackedFiles.has(relPath);
}

function isHistoricalDoc(relFile) {
  return (
    relFile.startsWith("docs/archive/") ||
    relFile.startsWith("docs/evidence/") ||
    relFile.startsWith(".history/")
  );
}

/**
 * Parses YAML frontmatter supporting both scalar `key: value` and multiline YAML lists:
 *   superseded_by:
 *     - docs/a.md
 *     - docs/b.md
 */
export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return null;
  const fields = {};
  let currentListKey = null;
  for (const rawLine of m[1].split(/\r?\n/)) {
    const listItem = rawLine.match(/^\s+-\s+(.+)$/);
    if (listItem && currentListKey) {
      if (!Array.isArray(fields[currentListKey])) fields[currentListKey] = [];
      fields[currentListKey].push(listItem[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const kv = rawLine.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      const key = kv[1];
      const val = kv[2].trim();
      if (val === "") {
        fields[key] = [];
        currentListKey = key;
      } else if (val.startsWith("[") && val.endsWith("]")) {
        fields[key] = val
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
        currentListKey = null;
      } else {
        fields[key] = val.replace(/^["']|["']$/g, "");
        currentListKey = null;
      }
    }
  }
  return fields;
}

function slugifyHeading(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractHeadingSlugs(absPath, cache) {
  if (cache.has(absPath)) return cache.get(absPath);
  const slugs = new Set();
  if (!existsSync(absPath)) {
    cache.set(absPath, slugs);
    return slugs;
  }
  const lines = readFileSync(absPath, "utf8").split(/\r?\n/);
  const counts = new Map();
  let inFence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const hm = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!hm) continue;
    let headingText = hm[1];
    const customId = headingText.match(/\s*\{#([a-zA-Z0-9_-]+)\}\s*$/);
    if (customId) {
      slugs.add(customId[1].toLowerCase());
      headingText = headingText.slice(0, customId.index);
    }
    const base = slugifyHeading(headingText);
    if (!base) continue;
    const count = counts.get(base) || 0;
    counts.set(base, count + 1);
    slugs.add(count === 0 ? base : `${base}-${count}`);
  }
  cache.set(absPath, slugs);
  return slugs;
}

/**
 * Extract Fastify route registrations handling nested TypeScript generics
 * (e.g. Record<string, never>) and multi-line calls between app.<method><...> and ("/path").
 */
export function extractFastifyRoutes(src) {
  const routes = [];
  const re = /\bapp\.(get|post|put|patch|delete)\b/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const method = m[1].toUpperCase();
    let i = re.lastIndex;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === "<") {
      let depth = 0;
      while (i < src.length) {
        const ch = src[i];
        if (ch === "<") depth++;
        else if (ch === ">") {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        i++;
      }
      while (i < src.length && /\s/.test(src[i])) i++;
    }
    if (src[i] !== "(") continue;
    i++;
    while (i < src.length && /\s/.test(src[i])) i++;
    const quote = src[i];
    if (quote === '"' || quote === "'" || quote === "`") {
      const start = i + 1;
      i++;
      while (i < src.length && src[i] !== quote) {
        if (src[i] === "\\") i++;
        i++;
      }
      const routePath = src.slice(start, i);
      if (routePath.startsWith("/")) {
        routes.push({ method, rawPath: routePath });
      }
    }
  }
  return routes;
}

function checkOpenApiParity(root, errors) {
  const openApiPath = join(root, "docs", "api", "openapi.yaml");
  if (!existsSync(openApiPath)) {
    errors.push("MISSING_OPENAPI: docs/api/openapi.yaml not found");
    return { checkedRoutes: 0 };
  }
  const yaml = readFileSync(openApiPath, "utf8");
  const specMethodPaths = new Set();
  let curPath = null;
  for (const line of yaml.split(/\r?\n/)) {
    const pm = line.match(/^  "([^"]+)":\s*$/);
    if (pm) {
      curPath = pm[1];
      continue;
    }
    const mm = line.match(/^    (get|post|put|patch|delete):\s*$/);
    if (mm && curPath) {
      specMethodPaths.add(`${mm[1].toUpperCase()} ${curPath}`);
    }
  }

  const services = [
    { name: "gateway", prefix: "" },
    { name: "identity", prefix: "/api" },
    { name: "learning", prefix: "/api" },
    { name: "community", prefix: "/api" },
    { name: "tutor", prefix: "/api" },
  ];

  const codeMethodPaths = new Set(RUNTIME_HEALTH_ROUTES);
  let checkedRoutes = 0;
  for (const svc of services) {
    const svcDir = join(root, "apps", svc.name);
    if (!existsSync(svcDir)) continue;
    for (const tsFile of walkFiles(svcDir, ".ts")) {
      const src = readFileSync(tsFile, "utf8");
      for (const route of extractFastifyRoutes(src)) {
        checkedRoutes += 1;
        const full = route.rawPath.startsWith("/api/") ? route.rawPath : svc.prefix + route.rawPath;
        const oaPath = full.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
        const key = `${route.method} ${oaPath}`;
        codeMethodPaths.add(key);
        if (!specMethodPaths.has(key)) {
          errors.push(`OPENAPI_MISSING_ROUTE (${svc.name}): ${key}`);
        }
      }
    }
  }

  // Reverse parity: detect ghost routes in openapi.yaml not present in code
  for (const specKey of [...specMethodPaths].sort()) {
    if (!codeMethodPaths.has(specKey)) {
      errors.push(`OPENAPI_GHOST_ROUTE: ${specKey} (documented in openapi.yaml but not registered in code)`);
    }
  }

  // Quality gates: ban hollow SuccessEnvelope refs, additionalProperties: true, and missing 5xx/examples
  const hollowRefs = (yaml.match(/#\/components\/schemas\/SuccessEnvelope/g) || []).length;
  if (hollowRefs > 0) {
    errors.push(`OPENAPI_HOLLOW_SCHEMA: ${hollowRefs} endpoints still reference untyped SuccessEnvelope`);
  }
  const looseProps = (yaml.match(/additionalProperties:\s*true/g) || []).length;
  if (looseProps > 0) {
    errors.push(`OPENAPI_LOOSE_SCHEMA: ${looseProps} occurrences of additionalProperties: true`);
  }
  const fiveXxCount = (yaml.match(/^\s+"5\d\d":/gm) || []).length;
  if (fiveXxCount === 0) {
    errors.push("OPENAPI_MISSING_5XX: docs/api/openapi.yaml has 0 5xx error responses");
  }
  const exampleCount = (yaml.match(/^\s+example:/gm) || []).length;
  if (exampleCount < 10) {
    errors.push(`OPENAPI_INSUFFICIENT_EXAMPLES: only ${exampleCount} example: entries in openapi.yaml`);
  }

  // Verify backticked HTTP routes in docs/api/*.md exist in openapi.yaml
  const apiDir = join(root, "docs", "api");
  if (existsSync(apiDir)) {
    for (const mdFile of walkFiles(apiDir, ".md")) {
      const relMd = relative(root, mdFile).replaceAll("\\", "/");
      const mdLines = readFileSync(mdFile, "utf8").split(/\r?\n/);
      let inFence = false;
      mdLines.forEach((line, idx) => {
        if (/^\s*```/.test(line)) { inFence = !inFence; return; }
        if (inFence) return;
        for (const rm of line.matchAll(/`(GET|POST|PUT|PATCH|DELETE)\s+(\/api\/v1\/[^`\s?]+)/g)) {
          const method = rm[1];
          const rawPath = rm[2].replace(/[.,;)]+$/, "");
          if (rawPath.includes("*") || rawPath.includes("<") || rawPath.includes("...")) continue;
          const normPath = rawPath.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
          const key = `${method} ${normPath}`;
          if (!specMethodPaths.has(key)) {
            errors.push(`API_DOC_UNKNOWN_ROUTE: ${relMd}:${idx + 1} -> ${method} ${rawPath} (not in docs/api/openapi.yaml)`);
          }
        }
      });
    }
  }

  return { checkedRoutes };
}

function hasBalancedParens(str) {
  let depth = 0;
  for (const ch of str) {
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function parseSchemaSection1(dictBlock) {
  const tables = new Map();
  const lines = dictBlock.split(/\r?\n/);
  let curTable = null;
  let buf = [];
  let columns = new Map();
  let constraintsLine = "";
  const flush = () => {
    if (!curTable) return;
    tables.set(curTable, { text: buf.join("\n"), columns, constraintsLine });
  };
  for (const line of lines) {
    const hm = line.match(/^###\s+`([a-zA-Z0-9_]+)`\s*$/);
    if (hm) {
      flush();
      curTable = hm[1];
      buf = [line];
      columns = new Map();
      constraintsLine = "";
      continue;
    }
    if (!curTable) continue;
    buf.push(line);
    const cm = line.match(/^\|\s*`([a-zA-Z0-9_]+)`\s*\|\s*`([^`]+)`\s*\|\s*(NOT NULL|NULL)\s*\|/);
    if (cm) {
      columns.set(cm[1], { type: cm[2].trim(), notNull: cm[3] === "NOT NULL" });
    } else if (line.startsWith("- **Ràng buộc:**")) {
      constraintsLine = line;
    }
  }
  flush();
  return tables;
}

function checkDbTableParity(root, errors) {
  const schemaDir = join(root, "docs", "architecture", "data", "schema");
  if (!existsSync(schemaDir)) {
    errors.push("MISSING_DATA_SCHEMA_DIR: docs/architecture/data/schema/ not found");
    return { checkedTables: 0, checkedJsonbCols: 0, checkedIndexes: 0, dictByTable: new Map(), schemaTableMeta: new Map() };
  }

  const domains = [
    { name: "identity", dir: join(root, "apps", "identity") },
    { name: "learning", dir: join(root, "apps", "learning") },
    { name: "community", dir: join(root, "apps", "community") },
    { name: "tutor", dir: join(root, "apps", "tutor") },
    { name: "runtime", dir: join(root, "packages", "runtime") },
  ];

  let checkedTables = 0;
  let checkedIndexes = 0;
  const dictByTable = new Map();
  const schemaTableMeta = new Map();
  const schemaJsonbCols = new Set();

  for (const dom of domains) {
    if (!existsSync(dom.dir)) continue;
    const codeTables = new Set();
    const alterCols = [];
    const codeIndexes = new Set();
    const droppedIndexes = new Set();

    for (const tsFile of walkFiles(dom.dir, ".ts")) {
      const src = readFileSync(tsFile, "utf8");
      for (const m of src.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_."]+)/gi)) {
        const tbl = m[1].replaceAll('"', "");
        if (/^(?:IF|NOT|EXISTS)$/i.test(tbl)) continue;
        codeTables.add(tbl);
      }
      // Multi-column ALTER TABLE aware parser
      for (const stmt of src.matchAll(/ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_."]+)([\s\S]*?)(?:;|`)/gi)) {
        const tbl = stmt[1].replaceAll('"', "");
        if (/^(?:IF|NOT|EXISTS)$/i.test(tbl)) continue;
        for (const cm of stmt[2].matchAll(/ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_"]+)/gi)) {
          const col = cm[1].replaceAll('"', "");
          if (!/^(?:IF|NOT|EXISTS)$/i.test(col)) alterCols.push({ tbl, col });
        }
      }
      for (const im of src.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:CONCURRENTLY\s+)?(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_"]+)\s+ON\s+/gi)) {
        const idx = im[1].replaceAll('"', "");
        if (!/^(?:IF|NOT|EXISTS|CONCURRENTLY)$/i.test(idx)) codeIndexes.add(idx);
      }
      for (const dm of src.matchAll(/DROP\s+INDEX\s+(?:CONCURRENTLY\s+)?(?:IF\s+EXISTS\s+)?([a-zA-Z0-9_"]+)/gi)) {
        const idx = dm[1].replaceAll('"', "");
        if (!/^(?:IF|EXISTS|CONCURRENTLY)$/i.test(idx)) droppedIndexes.add(idx);
      }
    }
    for (const idx of droppedIndexes) codeIndexes.delete(idx);

    const schemaFile = join(schemaDir, `${dom.name}.md`);
    if (!existsSync(schemaFile)) {
      errors.push(`DATA_MODEL_MISSING_SCHEMA_FILE: docs/architecture/data/schema/${dom.name}.md not found`);
      continue;
    }
    const schemaText = readFileSync(schemaFile, "utf8");
    const sec1Start = schemaText.indexOf("## 1.");
    const sec2Start = schemaText.indexOf("## 2.");
    const sec3Start = schemaText.indexOf("## 3.");
    const dictBlock = sec1Start !== -1 ? schemaText.slice(sec1Start, sec2Start !== -1 ? sec2Start : undefined) : "";
    const idxBlock = sec2Start !== -1 ? schemaText.slice(sec2Start, sec3Start !== -1 ? sec3Start : undefined) : "";

    // Parse tables documented in Section 1 Data Dictionary (### `table_name` subsections)
    const parsedTables = parseSchemaSection1(dictBlock);
    const docTableRows = new Map();
    for (const [tblName, meta] of parsedTables.entries()) {
      docTableRows.set(tblName, meta.text);
      dictByTable.set(tblName, meta.text);
      schemaTableMeta.set(tblName, meta);
      for (const [colName, colMeta] of meta.columns.entries()) {
        if (/^JSONB\b/i.test(colMeta.type)) {
          schemaJsonbCols.add(`${dom.name}.${tblName}.${colName}`);
        }
      }
    }

    // Forward check: code -> schema/<domain>.md
    for (const tbl of [...codeTables].sort()) {
      checkedTables += 1;
      if (!docTableRows.has(tbl)) {
        errors.push(`DATA_MODEL_MISSING_TABLE (${dom.name}): ${tbl} not documented in docs/architecture/data/schema/${dom.name}.md`);
      }
    }

    // Reverse check: schema/<domain>.md -> code (no ghost tables)
    for (const tbl of [...docTableRows.keys()].sort()) {
      if (!codeTables.has(tbl)) {
        errors.push(`DATA_MODEL_GHOST_TABLE (${dom.name}): ${tbl} documented in schema/${dom.name}.md but not in ${dom.name} code`);
      }
    }

    // Per-table-row ALTER TABLE column check (verifies column is on THAT table's row, not anywhere in file)
    for (const { tbl, col } of alterCols) {
      if (!codeTables.has(tbl)) continue;
      const rowLine = docTableRows.get(tbl);
      if (!rowLine) continue;
      const colRe = new RegExp(`\`${col.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\``);
      if (!colRe.test(rowLine)) {
        errors.push(`DATA_MODEL_MISSING_ALTER_COLUMN (${dom.name}): ${tbl}.${col} missing on table row in schema/${dom.name}.md`);
      }
    }

    // Index parity & expression integrity check (no parser truncation)
    const docIndexes = new Set();
    for (const line of idxBlock.split(/\r?\n/)) {
      const im = line.match(/^\|\s*`([a-zA-Z0-9_]+)`\s*\|\s*`([a-zA-Z0-9_]+)`\s*\|\s*[^|]+\|\s*`([^`]*)`\s*\|\s*([^|]+)\|$/);
      if (!im) continue;
      const [, tbl, idxName, expr, whereCol] = im;
      docIndexes.add(idxName);
      checkedIndexes += 1;
      if (!hasBalancedParens(expr)) {
        errors.push(`DATA_MODEL_TRUNCATED_INDEX_EXPR (${dom.name}): ${tbl}.${idxName} has unbalanced parentheses in expression: ${expr}`);
      }
      const cleanWhere = whereCol.trim().replace(/^`|`$/g, "");
      if (cleanWhere !== "—" && !hasBalancedParens(cleanWhere)) {
        errors.push(`DATA_MODEL_TRUNCATED_INDEX_WHERE (${dom.name}): ${tbl}.${idxName} has unbalanced parentheses in WHERE: ${cleanWhere}`);
      }
    }
    for (const idx of [...codeIndexes].sort()) {
      if (!docIndexes.has(idx)) {
        errors.push(`DATA_MODEL_MISSING_INDEX (${dom.name}): ${idx} not documented in schema/${dom.name}.md`);
      }
    }
    for (const idx of [...docIndexes].sort()) {
      if (!codeIndexes.has(idx)) {
        errors.push(`DATA_MODEL_GHOST_INDEX (${dom.name}): ${idx} documented in schema/${dom.name}.md but not active in ${dom.name} code`);
      }
    }
  }

  // Bidirectional JSONB contract parity check against docs/architecture/data/jsonb-contracts.md
  const jsonbDocPath = join(root, "docs", "architecture", "data", "jsonb-contracts.md");
  if (!existsSync(jsonbDocPath)) {
    errors.push("MISSING_JSONB_CONTRACTS: docs/architecture/data/jsonb-contracts.md not found");
  } else {
    const jsonbDocText = readFileSync(jsonbDocPath, "utf8");
    const docJsonbCols = new Set();
    const srcCache = new Map();
    const contractsText = walkFiles(join(root, "packages", "contracts"), ".ts")
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");
    for (const line of jsonbDocText.split(/\r?\n/)) {
      const jm = line.match(/^\|\s*`([a-z]+)`\s*\|\s*`([a-z0-9_]+)`\s*\|\s*`([a-z0-9_]+)`\s*\|\s*`([^`]+)`\s*\|\s*([^|]+)\|$/);
      if (!jm) continue;
      const [, jDom, jTbl, jCol, jSrc, jDesc] = jm;
      docJsonbCols.add(`${jDom}.${jTbl}.${jCol}`);
      const absSrc = join(root, jSrc);
      if (!existsSync(absSrc)) {
        errors.push(`JSONB_CONTRACT_MISSING_SOURCE: ${jDom}.${jTbl}.${jCol} references missing file ${jSrc}`);
        continue;
      }
      if (!srcCache.has(absSrc)) srcCache.set(absSrc, readFileSync(absSrc, "utf8"));
      const srcText = srcCache.get(absSrc);
      const descBody = jDesc.includes("—") ? jDesc.split("—").slice(1).join("—") : jDesc;
      for (const tm of descBody.matchAll(/`([A-Z][a-zA-Z0-9_]+)(?:\.[a-zA-Z0-9_]+)?`/g)) {
        const sym = tm[1];
        if (["JSONB", "Record", "UUID", "HTTP", "PII", "ICE", "SDP", "ALTER"].includes(sym)) continue;
        const symRe = new RegExp(`\\b${sym}\\b`);
        if (!symRe.test(srcText) && !symRe.test(contractsText)) {
          errors.push(`JSONB_CONTRACT_UNKNOWN_TYPE: ${jDom}.${jTbl}.${jCol} references unknown symbol ${sym} (not found in ${jSrc} or packages/contracts/)`);
        }
      }
    }
    for (const key of [...schemaJsonbCols].sort()) {
      if (!docJsonbCols.has(key)) {
        errors.push(`JSONB_CONTRACT_MISSING: ${key} (present in physical schema but missing in jsonb-contracts.md)`);
      }
    }
    for (const key of [...docJsonbCols].sort()) {
      if (!schemaJsonbCols.has(key)) {
        errors.push(`JSONB_CONTRACT_GHOST: ${key} (documented in jsonb-contracts.md but not a JSONB column in physical schema)`);
      }
    }
  }

  return { checkedTables, checkedJsonbCols: schemaJsonbCols.size, checkedIndexes, dictByTable, schemaTableMeta };
}

function checkErrorCodeParity(root, errors) {
  const errDocPath = join(root, "docs", "api", "error-codes.md");
  if (!existsSync(errDocPath)) {
    errors.push("MISSING_ERROR_CODES_DOC: docs/api/error-codes.md not found");
    return { checkedErrorCodes: 0 };
  }
  const errDocText = readFileSync(errDocPath, "utf8");
  const tsFiles = [...walkFiles(join(root, "apps"), ".ts"), ...walkFiles(join(root, "packages"), ".ts")];
  const codeSet = new Set();
  for (const tsFile of tsFiles) {
    const src = readFileSync(tsFile, "utf8");
    for (const m of src.matchAll(/new\s+AppError\s*\(\s*[^,\n]+,\s*["']([A-Z][A-Z0-9_]+)["']/g)) {
      codeSet.add(m[1]);
    }
  }

  // Forward check: code -> error-codes.md
  for (const code of [...codeSet].sort()) {
    const re = new RegExp(`\`${code}\``);
    if (!re.test(errDocText)) {
      errors.push(`ERROR_CODES_MISSING: ${code} (thrown in code but missing in docs/api/error-codes.md)`);
    }
  }

  // Reverse check: table rows in error-codes.md -> code
  for (const m of errDocText.matchAll(/^\|\s*`[0-9/]+`\s*\|\s*`([A-Z][A-Z0-9_]+)`\s*\|/gm)) {
    const docCode = m[1];
    if (!codeSet.has(docCode)) {
      errors.push(`ERROR_CODES_GHOST: ${docCode} (listed in docs/api/error-codes.md but not thrown via AppError)`);
    }
  }

  return { checkedErrorCodes: codeSet.size };
}

function checkEnvVarParity(root, errors) {
  const envDocPath = join(root, "docs", "getting-started", "env-variables.md");
  if (!existsSync(envDocPath)) {
    errors.push("MISSING_ENV_DOC: docs/getting-started/env-variables.md not found");
    return { checkedEnvVars: 0 };
  }
  const envDocText = readFileSync(envDocPath, "utf8");
  const tsFiles = [
    ...walkFiles(join(root, "apps"), ".ts"),
    ...walkFiles(join(root, "apps"), ".tsx"),
    ...walkFiles(join(root, "packages"), ".ts"),
    ...walkFiles(join(root, "scripts"), ".mjs"),
    ...walkFiles(join(root, "scripts"), ".ts"),
  ];
  const envVars = new Set([
    "IDENTITY_READ_DATABASE_URL",
    "LEARNING_READ_DATABASE_URL",
    "COMMUNITY_READ_DATABASE_URL",
    "TUTOR_READ_DATABASE_URL",
  ]);
  const patterns = [
    /process\.env\.([A-Z][A-Z0-9_]{2,})/g,
    /process\.env\[["']([A-Z][A-Z0-9_]{2,})["']\]/g,
    /readSecretEnv\(\s*["']([A-Z][A-Z0-9_]{2,})["']/g,
    /import\.meta\.env\.(VITE_[A-Z0-9_]+)/g,
  ];
  for (const tsFile of tsFiles) {
    const src = readFileSync(tsFile, "utf8");
    for (const re of patterns) {
      for (const m of src.matchAll(re)) {
        if (!IGNORED_SYSTEM_ENV_VARS.has(m[1])) envVars.add(m[1]);
      }
    }
  }
  for (const name of [...envVars].sort()) {
    const nameRe = new RegExp(`\\b${name}\\b`);
    if (!nameRe.test(envDocText)) {
      errors.push(`ENV_DOC_MISSING_VAR: ${name} (not documented in docs/getting-started/env-variables.md)`);
    }
  }
  // Reverse check: detect ghost env vars listed in env-variables.md tables not referenced anywhere in code/scripts/infra
  const infraAndScripts = [
    ...tsFiles,
    ...walkFiles(join(root, "scripts"), ".mjs"),
    ...walkFiles(join(root, "scripts"), ".ts"),
    ...walkFiles(join(root, "infra"), ".yaml"),
    ...walkFiles(join(root, "infra"), ".yml"),
    ...walkFiles(join(root, "infra"), ".sh"),
  ];
  const allSourceText = infraAndScripts.map((f) => readFileSync(f, "utf8")).join("\n");
  for (const line of envDocText.split(/\r?\n/)) {
    const em = line.match(/^\|\s*`([A-Z][A-Z0-9_]{2,})`\s*\|/);
    if (!em) continue;
    const varName = em[1];
    if (!new RegExp(`\\b${varName}\\b`).test(allSourceText)) {
      errors.push(`ENV_DOC_GHOST_VAR: ${varName} (listed in docs/getting-started/env-variables.md but not found in apps/, packages/, scripts/, or infra/)`);
    }
  }
  return { checkedEnvVars: envVars.size };
}

export async function runDocsCheck(repoRoot = ".") {
  const root = resolve(repoRoot);
  const docsRoot = join(root, "docs");
  const errors = [];

  if (!existsSync(docsRoot)) {
    return {
      ok: true,
      skipped: true,
      checkedDocs: 0,
      checkedRoutes: 0,
      checkedTables: 0,
      checkedErrorCodes: 0,
      checkedEnvVars: 0,
      errors,
    };
  }

  const trackedFiles = getTrackedFiles(root);
  const allMdFiles = [
    ...(existsSync(join(root, "README.md")) ? [join(root, "README.md")] : []),
    ...walkFiles(docsRoot, ".md"),
  ];
  const headingCache = new Map();
  const pkgPath = join(root, "package.json");
  const validNpmScripts = existsSync(pkgPath)
    ? new Set(Object.keys(JSON.parse(readFileSync(pkgPath, "utf8")).scripts || {}))
    : null;

  let checkedDocs = 0;

  for (const file of allMdFiles) {
    const relFile = relative(root, file).replaceAll("\\", "/");
    if (isHistoricalDoc(relFile)) continue;
    checkedDocs += 1;

    const text = readFileSync(file, "utf8");
    const lines = text.split(/\r?\n/);

    // 1. Metadata frontmatter check (all active docs in docs/ except README.md)
    if (relFile.startsWith("docs/") && relFile !== "docs/README.md") {
      const fm = parseFrontmatter(text);
      if (!fm) {
        errors.push(`MISSING_FRONTMATTER: ${relFile}`);
      } else {
        if (fm.status !== "active") {
          errors.push(`NON_ACTIVE_IN_ACTIVE_DIR (${fm.status || "empty"}): ${relFile} (move deprecated/historical-snapshot docs to .history/archive/)`);
        }
        if (!fm.owner) errors.push(`MISSING_FRONTMATTER_OWNER: ${relFile}`);
        if (fm.status === "active" && !fm.last_verified) {
          errors.push(`MISSING_FRONTMATTER_LAST_VERIFIED: ${relFile}`);
        }
      }
    }

    // 2. Hardcoded local Windows path, Windows-only npm.cmd, invalid npm scripts & active core->archive links
    const isActiveCoreDoc =
      relFile.startsWith("docs/operations/") ||
      relFile.startsWith("docs/runbooks/") ||
      relFile.startsWith("docs/getting-started/") ||
      relFile.startsWith("docs/architecture/") ||
      relFile.startsWith("docs/api/") ||
      relFile.startsWith("docs/design/");
    lines.forEach((line, idx) => {
      if (HARDCODED_WIN_PATH_RE.test(line)) {
        errors.push(`HARDCODED_LOCAL_PATH: ${relFile}:${idx + 1}`);
      }
      if (relFile.startsWith("docs/") && WINDOWS_NPM_CMD_RE.test(line)) {
        errors.push(`WINDOWS_NPM_CMD: ${relFile}:${idx + 1} (use cross-platform "npm" / "npx")`);
      }
      if (validNpmScripts && relFile.startsWith("docs/")) {
        for (const sm of line.matchAll(/\bnpm\s+run\s+([a-zA-Z0-9:_-]+)/g)) {
          if (!validNpmScripts.has(sm[1])) {
            errors.push(`INVALID_NPM_SCRIPT: ${relFile}:${idx + 1} -> npm run ${sm[1]} (not defined in package.json)`);
          }
        }
      }
      if (isActiveCoreDoc && line.includes(".history/archive/")) {
        errors.push(`ACTIVE_CORE_DEPENDS_ON_ARCHIVE: ${relFile}:${idx + 1} (active core docs must not depend on .history/archive/)`);
      }
    });

    // 3. Relative Markdown links, #anchors, image links & backticked repo paths (outside fenced code blocks)
    let inFence = false;
    lines.forEach((line, idx) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;

      let m;
      LINK_RE.lastIndex = 0;
      while ((m = LINK_RE.exec(line)) !== null) {
        const rawTarget = m[2].trim();
        if (/^(https?:|mailto:|tel:|javascript:)/i.test(rawTarget)) continue;
        const [pathPart, hashPart] = rawTarget.split("#");
        const cleanPath = (pathPart || "").split("?")[0].trim();

        let targetFile = file;
        if (cleanPath) {
          targetFile = resolve(dirname(file), cleanPath);
          if (!pathExistsInRepo(targetFile, root, trackedFiles)) {
            errors.push(`BROKEN_LINK: ${relFile}:${idx + 1} -> ${rawTarget}`);
            continue;
          }
        }
        if (hashPart && targetFile.endsWith(".md") && existsSync(targetFile)) {
          const decodedHash = decodeURIComponent(hashPart).toLowerCase();
          const slugs = extractHeadingSlugs(targetFile, headingCache);
          if (!slugs.has(decodedHash)) {
            errors.push(`BROKEN_ANCHOR: ${relFile}:${idx + 1} -> ${rawTarget}`);
          }
        }
      }

      IMAGE_RE.lastIndex = 0;
      while ((m = IMAGE_RE.exec(line)) !== null) {
        const rawTarget = m[2].trim();
        if (/^(https?:|data:)/i.test(rawTarget)) continue;
        const cleanPath = rawTarget.split("#")[0].split("?")[0].trim();
        if (!cleanPath) continue;
        const resolved = resolve(dirname(file), cleanPath);
        if (!pathExistsInRepo(resolved, root, trackedFiles)) {
          errors.push(`BROKEN_IMAGE: ${relFile}:${idx + 1} -> ${rawTarget}`);
        }
      }

      // Ban backticked existing repo .md paths outside link text (must be clickable Markdown links)
      const withoutLinks = line.replace(LINK_RE, "");
      BACKTICK_RE.lastIndex = 0;
      while ((m = BACKTICK_RE.exec(withoutLinks)) !== null) {
        const candidate = m[1].trim();
        if (candidate.endsWith(".md") && !candidate.startsWith("..") && !candidate.includes("*") && !candidate.includes("<") && !candidate.includes("{")) {
          const fromRoot = join(root, candidate);
          const fromDir = resolve(dirname(file), candidate);
          if (
            (candidate.includes("/") && pathExistsInRepo(fromRoot, root, trackedFiles)) ||
            (candidate !== ".md" && existsSync(fromDir) && relative(root, fromDir).startsWith("docs"))
          ) {
            errors.push(`BACKTICK_MD_PATH: ${relFile}:${idx + 1} -> \`${candidate}\` (use clickable Markdown link)`);
          }
        }
        if (!REPO_PATH_RE.test(candidate)) continue;
        if (candidate.includes("*") || candidate.includes("<") || candidate.includes("{") || candidate.includes("...")) {
          continue;
        }
        const resolved = join(root, candidate);
        if (!pathExistsInRepo(resolved, root, trackedFiles)) {
          errors.push(`BROKEN_PATH_REF: ${relFile}:${idx + 1} -> ${candidate}`);
        }
      }
    });
  }

  // 4. Orphan active docs, license files & orphan JSON files check
  const docsReadmePath = join(docsRoot, "README.md");
  if (existsSync(docsReadmePath)) {
    const readmeText = readFileSync(docsReadmePath, "utf8");
    const linkedFromIndex = new Set();
    let lm;
    LINK_RE.lastIndex = 0;
    while ((lm = LINK_RE.exec(readmeText)) !== null) {
      const target = lm[2].trim().split("#")[0].split("?")[0];
      if (!target || /^(https?:|mailto:|#)/i.test(target)) continue;
      const resolved = resolve(docsRoot, target);
      linkedFromIndex.add(relative(root, resolved).replaceAll("\\", "/"));
    }

    for (const file of walkFiles(docsRoot, ".md")) {
      const relFile = relative(root, file).replaceAll("\\", "/");
      if (relFile === "docs/README.md") continue;
      if (isHistoricalDoc(relFile)) continue;
      if (!linkedFromIndex.has(relFile)) {
        errors.push(`ORPHAN_DOC: ${relFile} (not linked in docs/README.md)`);
      }
    }

    for (const jsonFile of walkFiles(docsRoot, ".json")) {
      const relFile = relative(root, jsonFile).replaceAll("\\", "/");
      if (isHistoricalDoc(relFile)) continue;
      errors.push(`ORPHAN_JSON_IN_DOCS: ${relFile} (move test fixtures to tests/fixtures/ or historical JSON to .history/evidence/)`);
    }

    const licensesDir = join(docsRoot, "licenses");
    for (const licFile of walkFiles(licensesDir, ".txt")) {
      const relFile = relative(root, licFile).replaceAll("\\", "/");
      if (!linkedFromIndex.has(relFile)) {
        errors.push(`ORPHAN_LICENSE: ${relFile} (not linked in docs/README.md)`);
      }
    }
  }

  // 5. Bidirectional OpenAPI 3.1 METHOD + PATH & schema quality check
  const { checkedRoutes } = checkOpenApiParity(root, errors);

  // 6. Bidirectional Database table, per-row ALTER TABLE, JSONB contracts & index integrity check
  const { checkedTables, checkedJsonbCols, checkedIndexes, dictByTable, schemaTableMeta } = checkDbTableParity(root, errors);

  // 6b. Ban ephemeral .data/*.{json,log,mts} evidence paths in active docs
  for (const file of allMdFiles) {
    const relFile = relative(root, file).replaceAll("\\", "/");
    if (isHistoricalDoc(relFile)) continue;
    const fLines = readFileSync(file, "utf8").split(/\r?\n/);
    fLines.forEach((line, idx) => {
      const m = line.match(/\.data\/[A-Za-z0-9_.*\/-]+\.(?:json|log|mts)\b/i);
      if (m) {
        errors.push(`EPHEMERAL_DATA_REF: ${relFile}:${idx + 1} -> ${m[0]} (do not reference ephemeral .data/ logs/evidence in active docs)`);
      }
    });
  }

  // 7. Bidirectional AppError code parity check against docs/api/error-codes.md
  const { checkedErrorCodes } = checkErrorCodeParity(root, errors);

  // 8. Environment variable parity check against docs/getting-started/env-variables.md
  const { checkedEnvVars } = checkEnvVarParity(root, errors);

  // 9. Data-model deep integrity check (no parser corruption, no boilerplate JSONB, ERD columns vs Data Dictionary, bidirectional prune parity)
  const dataDocFiles = [
    join(docsRoot, "architecture", "data-model.md"),
    ...walkFiles(join(docsRoot, "architecture", "data"), ".md"),
  ].filter((p) => existsSync(p));

  for (const dataDoc of dataDocFiles) {
    const relDataDoc = relative(root, dataDoc).replaceAll("\\", "/");
    const dmText = readFileSync(dataDoc, "utf8");
    const dmLines = dmText.split(/\r?\n/);

    // 9a. Ban parser corruption & lazy JSONB boilerplate
    dmLines.forEach((line, idx) => {
      if (line.includes("apps/../")) {
        errors.push(`DATA_MODEL_BROKEN_PATH: ${relDataDoc}:${idx + 1} -> apps/../`);
      }
      if (/payload có định kiểu TypeScript tại `apps\//.test(line)) {
        errors.push(`DATA_MODEL_BOILERPLATE_JSONB: ${relDataDoc}:${idx + 1}`);
      }
      if (line.startsWith("| `") && (/,ADD COLUMN\b/.test(line) || /DEF now\(\)\)`\)/.test(line))) {
        errors.push(`DATA_MODEL_PARSER_CORRUPTION: ${relDataDoc}:${idx + 1}`);
      }
    });

    // 9b. Verify every column in Mermaid erDiagram blocks exists in the table's Physical Schema row
    const erdRe = /```mermaid\r?\nerDiagram([\s\S]*?)```/g;
    let erdMatch;
    while ((erdMatch = erdRe.exec(dmText)) !== null) {
      const entityRe = /^[ \t]+([a-z0-9_]+)\s*\{([\s\S]*?)^[ \t]+\}/gm;
      let em;
      while ((em = entityRe.exec(erdMatch[1])) !== null) {
        const tbl = em[1];
        const dictLine = dictByTable.get(tbl);
        if (!dictLine) {
          errors.push(`DATA_MODEL_ERD_UNKNOWN_TABLE: ${tbl} in ${relDataDoc}`);
          continue;
        }
        const colRe = /^[ \t]+\S+[ \t]+([a-z0-9_]+)/gm;
        let cm;
        while ((cm = colRe.exec(em[2])) !== null) {
          const col = cm[1];
          if (!dictLine.includes("`" + col + "`")) {
            errors.push(`DATA_MODEL_ERD_COLUMN_MISMATCH: ${tbl}.${col} (in ${relDataDoc} but not found in Physical Schema)`);
          }
        }
      }
    }
  }

  // 9c. Verify bidirectional automated prune tables match scripts/prune-expired-records.mjs
  const pruneFile = join(root, "scripts", "prune-expired-records.mjs");
  const lifecycleFile = join(docsRoot, "architecture", "data", "lifecycle-pii-retention.md");
  if (existsSync(pruneFile) && existsSync(lifecycleFile)) {
    const pruneText = readFileSync(pruneFile, "utf8");
    const prunedTables = new Set([...pruneText.matchAll(/DELETE\s+FROM\s+([a-z0-9_]+)/gi)].map((m) => m[1].toLowerCase()));
    const lcText = readFileSync(lifecycleFile, "utf8");
    const s11 = lcText.indexOf("### 1.1.");
    const s12 = lcText.indexOf("### 1.2.");
    if (s11 !== -1 && s12 !== -1) {
      const block = lcText.slice(s11, s12);
      const docPrunedTables = new Set();
      for (const line of block.split(/\r?\n/)) {
        const tm = line.match(/^\|\s*`[^`]+`\s*\|\s*`([a-z0-9_]+)`\s*\|/);
        if (tm) {
          const tbl = tm[1].toLowerCase();
          docPrunedTables.add(tbl);
          if (!prunedTables.has(tbl)) {
            errors.push(`DATA_MODEL_PRUNE_MISMATCH: ${tm[1]} listed in lifecycle-pii-retention.md Section 1.1 but not deleted in scripts/prune-expired-records.mjs`);
          }
        }
      }
      for (const tbl of [...prunedTables].sort()) {
        if (!docPrunedTables.has(tbl)) {
          errors.push(`DATA_MODEL_PRUNE_MISSING: ${tbl} deleted in scripts/prune-expired-records.mjs but missing in lifecycle-pii-retention.md Section 1.1`);
        }
      }
    }
  }

  // 9d. Verify BEFORE DELETE trigger-protected tables are never marked plain DELETE in lifecycle-pii-retention.md §3.1,
  //     and every user-identity table in schema/*.md is accounted for in §3.1
  if (existsSync(lifecycleFile)) {
    const lcText = readFileSync(lifecycleFile, "utf8");
    const s31 = lcText.indexOf("### 3.1.");
    const s32 = lcText.indexOf("### 3.2.");
    if (s31 !== -1 && s32 !== -1) {
      const s31Block = lcText.slice(s31, s32);
      const schemaDir = join(root, "docs", "architecture", "data", "schema");
      const beforeDeleteTables = new Set();
      const userScopedTables = new Set();
      const USER_COL_NAMES = new Set([
        "user_id", "user_a", "user_b", "actor", "actor_id",
        "retained_by", "reviewed_by", "sender_id", "recipient_id",
        "reporter", "target", "target_id", "requester_id", "user_low", "user_high",
      ]);

      for (const sf of walkFiles(schemaDir, ".md")) {
        const sText = readFileSync(sf, "utf8");
        const s1 = sText.indexOf("## 1.");
        const s2 = sText.indexOf("## 2.");
        const s3 = sText.indexOf("## 3.");
        const s4 = sText.indexOf("## 4.");
        if (s1 !== -1) {
          const dictSec = sText.slice(s1, s2 !== -1 ? s2 : undefined);
          for (const [tblName, meta] of parseSchemaSection1(dictSec).entries()) {
            for (const [colName, colMeta] of meta.columns.entries()) {
              if (USER_COL_NAMES.has(colName) && /^(?:UUID|TEXT)\b/i.test(colMeta.type)) {
                userScopedTables.add(tblName);
              }
            }
          }
        }
        if (s3 !== -1) {
          const trgSec = sText.slice(s3, s4 !== -1 ? s4 : undefined);
          for (const line of trgSec.split(/\r?\n/)) {
            const trm = line.match(/^\|\s*`([a-z0-9_]+)`\s*\|[^|]+\|\s*`CREATE TRIGGER [^`]*BEFORE\s+(?:INSERT\s+OR\s+)?DELETE\b/i);
            if (trm) beforeDeleteTables.add(trm[1]);
          }
        }
      }

      for (const tbl of [...userScopedTables].sort()) {
        if (!s31Block.includes("`" + tbl + "`")) {
          errors.push(`DATA_MODEL_ERASURE_MISSING_TABLE: ${tbl} has user-identity columns but is missing in lifecycle-pii-retention.md Section 3.1`);
        }
      }

      for (const line of s31Block.split(/\r?\n/)) {
        const row = line.match(/^\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|$/);
        if (!row) continue;
        const actionCell = row[3].trim();
        if (!actionCell.startsWith("**DELETE**")) continue;
        for (const tbl of beforeDeleteTables) {
          if (row[2].includes("`" + tbl + "`")) {
            errors.push(`DATA_MODEL_ERASURE_TRIGGER_CONFLICT: ${tbl} has a BEFORE DELETE trigger but is marked **DELETE** in lifecycle-pii-retention.md Section 3.1`);
          }
        }
      }
    }
  }

  // 9e. Verify JSONB NOT NULL and CHECK(jsonb_typeof(...)) parity between jsonb-contracts.md and Physical Schema
  const jsonbContractsFile = join(docsRoot, "architecture", "data", "jsonb-contracts.md");
  if (existsSync(jsonbContractsFile)) {
    const jcText = readFileSync(jsonbContractsFile, "utf8");
    for (const line of jcText.split(/\r?\n/)) {
      const jm = line.match(/^\|\s*`(identity|learning|community|tutor|runtime)`\s*\|\s*`([a-z0-9_]+)`\s*\|\s*`([a-z0-9_]+)`\s*\|\s*`([^`]+)`\s*\|\s*([^|]+)\|$/);
      if (!jm) continue;
      const [, jDom, jTbl, jCol, , jDesc] = jm;
      const meta = schemaTableMeta.get(jTbl);
      if (!meta) continue;
      const colMeta = meta.columns.get(jCol);
      if (!colMeta) continue;
      const schemaNN = colMeta.notNull;
      const docNN = /\bJSONB\s+NOT\s+NULL\b/i.test(jDesc);
      if (schemaNN !== docNN) {
        errors.push(`JSONB_NULLABILITY_MISMATCH: ${jDom}.${jTbl}.${jCol} (schema NOT NULL=${schemaNN}, jsonb-contracts.md NOT NULL=${docNN})`);
      }
      const colEsc = jCol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const schemaHasJsonbCheck = new RegExp(`CHECK \\([^)]*jsonb_typeof\\([^)]*\\b${colEsc}\\b`, "i").test(meta.constraintsLine);
      const docHasJsonbCheck = /CHECK\s*\([^)]*jsonb_typeof/i.test(jDesc);
      if (schemaHasJsonbCheck !== docHasJsonbCheck) {
        errors.push(`JSONB_CHECK_MISMATCH: ${jDom}.${jTbl}.${jCol} (schema jsonb_typeof CHECK=${schemaHasJsonbCheck}, jsonb-contracts.md CHECK=${docHasJsonbCheck})`);
      }
    }
  }

  // 9f. Verify SQL reconciliation queries in consistency-and-governance.md only reference real columns from Physical Schema
  const consistencyFile = join(docsRoot, "architecture", "data", "consistency-and-governance.md");
  if (existsSync(consistencyFile)) {
    const cgText = readFileSync(consistencyFile, "utf8");
    for (const sqlMatch of cgText.matchAll(/```sql\r?\n([\s\S]*?)```/g)) {
      const sql = sqlMatch[1].replace(/--[^\r\n]*/g, "");
      const aliasToTable = new Map();
      for (const fm of sql.matchAll(/\b(?:FROM|JOIN)\s+([a-z0-9_]+)\s+(?:AS\s+)?([a-z][a-z0-9_]*)\b/gi)) {
        const tbl = fm[1].toLowerCase();
        const alias = fm[2].toLowerCase();
        if (dictByTable.has(tbl)) aliasToTable.set(alias, tbl);
      }
      for (const cm of sql.matchAll(/\b([a-z][a-z0-9_]*)\.([a-z][a-z0-9_]*)\b/gi)) {
        const alias = cm[1].toLowerCase();
        const col = cm[2].toLowerCase();
        const tbl = aliasToTable.get(alias);
        if (!tbl) continue;
        const dictRow = dictByTable.get(tbl);
        if (dictRow && !dictRow.includes("`" + col + "`")) {
          errors.push(`DATA_MODEL_SQL_UNKNOWN_COLUMN: ${tbl}.${col} (referenced via ${alias}.${col} in consistency-and-governance.md but not in Physical Schema)`);
        }
      }
    }
  }

  // 9f2. Verify all backticked `domain.table(.col)` references across active docs exist in Physical Schema
  const domainTablesMap = new Map();
  const schemaRootDir = join(root, "docs", "architecture", "data", "schema");
  if (existsSync(schemaRootDir)) {
    for (const sf of walkFiles(schemaRootDir, ".md")) {
      const domName = relative(schemaRootDir, sf).replace(/\.md$/, "");
      const sText = readFileSync(sf, "utf8");
      const s1 = sText.indexOf("## 1.");
      const s2 = sText.indexOf("## 2.");
      if (s1 === -1) continue;
      for (const [tblName, meta] of parseSchemaSection1(sText.slice(s1, s2 !== -1 ? s2 : undefined)).entries()) {
        domainTablesMap.set(`${domName}.${tblName}`, meta.text);
      }
    }
    const NON_TABLE_SUFFIXES = new Set(["ts", "tsx", "mts", "js", "mjs", "md", "json", "yaml", "yml", "sql"]);
    const OUTBOX_EVENT_RE = /^(?:learning|community|identity|tutor)\.[a-z]+\.(?:graded|passed|settled|applied|erasure_requested)$/;
    for (const file of allMdFiles) {
      const relFile = relative(root, file).replaceAll("\\", "/");
      if (isHistoricalDoc(relFile)) continue;
      const fLines = readFileSync(file, "utf8").split(/\r?\n/);
      let inCode = false;
      fLines.forEach((line, idx) => {
        if (/^\s*```/.test(line)) { inCode = !inCode; return; }
        if (inCode) return;
        for (const m of line.matchAll(/`(identity|learning|community|tutor|runtime)\.([a-z][a-z0-9_]+)(?:\.([a-z][a-z0-9_]+))?`/g)) {
          const [raw, dom, tbl, col] = m;
          if (NON_TABLE_SUFFIXES.has(tbl) || (col && NON_TABLE_SUFFIXES.has(col))) continue;
          const fullExpr = col ? `${dom}.${tbl}.${col}` : `${dom}.${tbl}`;
          if (OUTBOX_EVENT_RE.test(fullExpr)) continue;
          const rowLine = domainTablesMap.get(`${dom}.${tbl}`);
          if (!rowLine) {
            errors.push(`UNKNOWN_DB_TABLE_REF: ${relFile}:${idx + 1} -> ${raw} (not in Physical Schema)`);
          } else if (col && !rowLine.includes("`" + col + "`")) {
            errors.push(`UNKNOWN_DB_COLUMN_REF: ${relFile}:${idx + 1} -> ${raw} (column not in ${dom}.${tbl})`);
          }
        }
      });
    }
  }

  // 9f3. Verify orphan reconciliation SQL in lifecycle-pii-retention.md §4 covers all user-identity UUID columns
  if (existsSync(lifecycleFile)) {
    const lcText = readFileSync(lifecycleFile, "utf8");
    const s4 = lcText.indexOf("## 4.");
    if (s4 !== -1) {
      const s4Text = lcText.slice(s4);
      for (const reqCol of [
        "user_id", "user_a", "user_b", "actor", "actor_id",
        "target", "target_id", "reporter", "sender_id",
        "recipient_id", "requester_id", "user_low", "user_high",
        "retained_by", "reviewed_by",
      ]) {
        if (!s4Text.includes(`'${reqCol}'`)) {
          errors.push(`ORPHAN_SQL_MISSING_USER_COL: '${reqCol}' missing in lifecycle-pii-retention.md Section 4`);
        }
      }
      for (const reqJsonKey of ["'userA'", "'userB'", "'sessions'", "'signalReceipts'"]) {
        if (!s4Text.includes(reqJsonKey)) {
          errors.push(`ORPHAN_SQL_MISSING_SAFETY_JSONB_KEY: ${reqJsonKey} missing in lifecycle-pii-retention.md Section 4 (must match apps/community/safety.ts camelCase schema)`);
        }
      }
      if (/snapshot->'match'->>'user_[ab]'/.test(s4Text)) {
        errors.push(`ORPHAN_SQL_STALE_SAFETY_KEY: lifecycle-pii-retention.md Section 4 uses snake_case user_a/user_b inside snapshot->'match' instead of camelCase userA/userB`);
      }
    }
  }

  // 9g. Verify static file-based data stores in repo are documented in docs/architecture/data/overview.md
  const overviewFile = join(docsRoot, "architecture", "data", "overview.md");
  if (existsSync(overviewFile)) {
    const ovText = readFileSync(overviewFile, "utf8");
    const dataDir = join(root, "data");
    if (existsSync(dataDir)) {
      for (const entry of readdirSync(dataDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const relStore = `data/${entry.name}/`;
        if (!ovText.includes(relStore)) {
          errors.push(`DATA_MODEL_MISSING_STATIC_STORE: ${relStore} exists in repo but is not documented in docs/architecture/data/overview.md`);
        }
      }
    }
    for (const reqStatic of ["apps/learning/checkpoint-banks/", "config/assets-manifest.json"]) {
      if (existsSync(join(root, reqStatic)) && !ovText.includes(reqStatic)) {
        errors.push(`DATA_MODEL_MISSING_STATIC_STORE: ${reqStatic} exists in repo but is not documented in docs/architecture/data/overview.md`);
      }
    }
  }

  // 9h. Verify Idempotency-Key & x-idempotent-replay parity between apps/ and docs/api/openapi.yaml
  let checkedIdempotentRoutes = 0;
  const openapiPath = join(docsRoot, "api", "openapi.yaml");
  if (existsSync(openapiPath)) {
    const codeIdemRoutes = new Set();
    for (const appFile of walkFiles(join(root, "apps"), ".ts")) {
      const src = readFileSync(appFile, "utf8");
      for (const sm of src.matchAll(/\bscope:\s*"(POST|PUT|PATCH|DELETE):(\/v1\/[^"]+)"/g)) {
        const normPath = "/api" + sm[2].replace(/:([a-zA-Z0-9_]+)/g, "{$1}");
        codeIdemRoutes.add(`${sm[1]} ${normPath}`);
      }
      for (const rm of src.matchAll(/handleIdempotentRequest\s*\([\s\S]{0,200}?scope:\s*"(POST|PUT|PATCH|DELETE):(\/v1\/[^"]+)"/g)) {
        const normPath = "/api" + rm[2].replace(/:([a-zA-Z0-9_]+)/g, "{$1}");
        codeIdemRoutes.add(`${rm[1]} ${normPath}`);
      }
    }
    const oaLines = readFileSync(openapiPath, "utf8").split(/\r?\n/);
    const oaOpBlocks = new Map();
    let inOaPaths = false;
    let curOaPath = null;
    let curOaKey = null;
    let curOaBuf = [];
    const flushOa = () => {
      if (curOaKey) oaOpBlocks.set(curOaKey, curOaBuf.join("\n"));
    };
    for (const l of oaLines) {
      if (/^paths:\s*$/.test(l)) { inOaPaths = true; continue; }
      if (inOaPaths && /^[a-zA-Z]/.test(l)) { flushOa(); inOaPaths = false; break; }
      if (!inOaPaths) continue;
      const pm = l.match(/^  ("?\/[^":]+"?):\s*$/);
      if (pm) { flushOa(); curOaPath = pm[1].replace(/^"|"$/g, ""); curOaKey = null; curOaBuf = []; continue; }
      const mm = l.match(/^    (get|post|put|patch|delete):\s*$/i);
      if (mm && curOaPath) { flushOa(); curOaKey = `${mm[1].toUpperCase()} ${curOaPath}`; curOaBuf = [l]; continue; }
      if (curOaKey) curOaBuf.push(l);
    }
    flushOa();
    for (const routeKey of [...codeIdemRoutes].sort()) {
      checkedIdempotentRoutes += 1;
      const opText = oaOpBlocks.get(routeKey);
      if (!opText) {
        errors.push(`OPENAPI_IDEMPOTENCY_MISSING_ROUTE: ${routeKey} uses Idempotency-Key in apps/ but is missing in docs/api/openapi.yaml`);
        continue;
      }
      if (!/name:\s*idempotency-key/i.test(opText)) {
        errors.push(`OPENAPI_IDEMPOTENCY_MISSING_PARAM: ${routeKey} uses Idempotency-Key in apps/ but lacks idempotency-key header parameter in docs/api/openapi.yaml`);
      }
      if (!opText.includes("x-idempotent-replay")) {
        errors.push(`OPENAPI_IDEMPOTENCY_MISSING_REPLAY_HEADER: ${routeKey} lacks x-idempotent-replay response header in docs/api/openapi.yaml`);
      }
    }
  }

  // 9i. Verify bidirectional CREATE TRIGGER parity between apps/ + packages/runtime/ and docs/architecture/data/schema/*.md
  let checkedTriggers = 0;
  const codeTriggers = new Set();
  for (const dir of [join(root, "apps"), join(root, "packages", "runtime")]) {
    if (!existsSync(dir)) continue;
    for (const tsFile of walkFiles(dir, ".ts")) {
      const src = readFileSync(tsFile, "utf8");
      for (const tm of src.matchAll(/CREATE\s+TRIGGER\s+([a-z0-9_]+)\b/gi)) {
        codeTriggers.add(tm[1].toLowerCase());
      }
    }
  }
  const docTriggers = new Set();
  const schemaDirTrig = join(docsRoot, "architecture", "data", "schema");
  if (existsSync(schemaDirTrig)) {
    for (const sf of walkFiles(schemaDirTrig, ".md")) {
      const sText = readFileSync(sf, "utf8");
      const s3 = sText.indexOf("## 3.");
      const s4 = sText.indexOf("## 4.");
      if (s3 === -1) continue;
      const trgSec = sText.slice(s3, s4 !== -1 ? s4 : undefined);
      for (const tm of trgSec.matchAll(/CREATE\s+TRIGGER\s+([a-z0-9_]+)\b/gi)) {
        docTriggers.add(tm[1].toLowerCase());
      }
    }
  }
  for (const trg of [...codeTriggers].sort()) {
    checkedTriggers += 1;
    if (!docTriggers.has(trg)) {
      errors.push(`DATA_MODEL_TRIGGER_MISSING_IN_DOCS: ${trg} defined in code but missing in docs/architecture/data/schema/*.md`);
    }
  }
  for (const trg of [...docTriggers].sort()) {
    if (!codeTriggers.has(trg)) {
      errors.push(`DATA_MODEL_TRIGGER_PHANTOM_IN_DOCS: ${trg} documented in schema/*.md but not found in apps/ or packages/runtime/`);
    }
  }

  // 9j. Verify all 6 service docs link into docs/architecture/data/
  const servicesDir = join(docsRoot, "architecture", "services");
  if (existsSync(servicesDir)) {
    const requiredServiceDataLinks = [
      { file: "gateway.md", pattern: /\.\.\/data\/(?:overview|consistency-and-governance|schema\/runtime)\.md/ },
      { file: "identity.md", pattern: /\.\.\/data\/schema\/identity\.md/ },
      { file: "learning.md", pattern: /\.\.\/data\/schema\/learning\.md/ },
      { file: "community.md", pattern: /\.\.\/data\/schema\/community\.md/ },
      { file: "tutor.md", pattern: /\.\.\/data\/schema\/tutor\.md/ },
      { file: "web.md", pattern: /\.\.\/data\/client-storage\.md/ },
    ];
    for (const req of requiredServiceDataLinks) {
      const svcPath = join(servicesDir, req.file);
      if (!existsSync(svcPath)) continue;
      const svcText = readFileSync(svcPath, "utf8");
      if (!req.pattern.test(svcText)) {
        errors.push(`SERVICE_DOC_MISSING_DATA_LINK: docs/architecture/services/${req.file} must link to its corresponding docs/architecture/data/ contract`);
      }
    }
  }

  // 9k. Dynamically scan SQL/CHECK-locked JSONB keys in apps/ and packages/runtime/ against jsonb-contracts.md §2
  if (existsSync(jsonbContractsFile)) {
    const jcText = readFileSync(jsonbContractsFile, "utf8");
    const s2 = jcText.indexOf("## 2.");
    const s3 = jcText.indexOf("## 3.");
    if (s2 !== -1) {
      const s2Text = jcText.slice(s2, s3 !== -1 ? s3 : undefined);
      const scannedJsonbOps = new Set();
      const opRegex = /\b([a-z_][a-z0-9_]*)\s*(->>|->|#>>|#>|\?)\s*'([^']+)'/gi;
      for (const base of [join(root, "apps"), join(root, "packages", "runtime")]) {
        if (!existsSync(base)) continue;
        for (const tf of walkFiles(base, ".ts")) {
          const tsrc = readFileSync(tf, "utf8");
          for (const m of tsrc.matchAll(opRegex)) {
            const col = m[1];
            const op = m[2];
            const key = m[3];
            if (["HTTP", "HTTPS", "SELECT", "WHERE", "AND", "OR"].includes(col.toUpperCase())) continue;
            if (op === "?" && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) continue;
            scannedJsonbOps.add(`${col} ${op} '${key}'`);
          }
        }
      }
      for (const expr of [...scannedJsonbOps].sort()) {
        if (!s2Text.includes(expr)) {
          errors.push(`JSONB_LOCKED_KEY_UNDOCUMENTED: '${expr}' used in SQL/CHECK but missing in docs/architecture/data/jsonb-contracts.md Section 2`);
        }
      }
    }
  }

  // 9l. Dynamically scan client-side storage key families (polyglot.* and polyglot_*) in apps/web/ against client-storage.md
  const clientStorageFile = join(docsRoot, "architecture", "data", "client-storage.md");
  if (existsSync(clientStorageFile)) {
    const csText = readFileSync(clientStorageFile, "utf8");
    const webDir = join(root, "apps", "web");
    const nonStorageEvents = new Set([
      "polyglot.account-leaving",
      "polyglot.assessment-change",
      "polyglot.auth-expired",
      "polyglot.clear-assistant",
      "polyglot.course-language-changed",
      "polyglot.modal-pause",
      "polyglot.modal-resume",
      "polyglot.open-assistant",
      "polyglot.sw-update-available",
    ]);
    if (existsSync(webDir)) {
      const storagePrefixes = new Set();
      const webFiles = [
        ...walkFiles(join(webDir, "src"), ".ts"),
        ...walkFiles(join(webDir, "src"), ".tsx"),
        ...walkFiles(join(webDir, "public"), ".js"),
      ];
      for (const wf of webFiles) {
        const wsrc = readFileSync(wf, "utf8");
        for (const m of wsrc.matchAll(/["'`](polyglot_[a-z0-9_]+:)/g)) {
          storagePrefixes.add(m[1]);
        }
        for (const m of wsrc.matchAll(/["'`](polyglot\.[a-zA-Z0-9._-]+[:.]?)/g)) {
          const k = m[1];
          if (/^polyglot\.(local-speaking|shell-v\d)/.test(k)) continue;
          if (nonStorageEvents.has(k)) continue;
          storagePrefixes.add(k);
        }
      }
      for (const prefix of [...storagePrefixes].sort()) {
        if (!csText.includes(prefix)) {
          errors.push(`CLIENT_STORAGE_UNDOCUMENTED_PREFIX: '${prefix}' used in apps/web/ but missing in docs/architecture/data/client-storage.md`);
        }
      }
    }
  }

  // 9m. Validate §N section references inside debt-and-readiness.md resolve to real headings in target docs
  const debtFile = join(docsRoot, "architecture", "data", "debt-and-readiness.md");
  if (existsSync(debtFile)) {
    const debtText = readFileSync(debtFile, "utf8");
    const sectionLinkRe = /\[([^\]]*?§(\d+)(?:\.\d+)?[^\]]*)\]\(([^)#]+)(?:#[^)]+)?\)/g;
    for (const m of debtText.matchAll(sectionLinkRe)) {
      const label = m[1];
      const secNum = m[2];
      const relTarget = m[3];
      if (/^https?:/i.test(relTarget)) continue;
      const targetPath = resolve(join(docsRoot, "architecture", "data"), relTarget);
      if (!existsSync(targetPath)) {
        errors.push(`DEBT_LINK_MISSING_TARGET: '${label}' -> '${relTarget}' not found`);
        continue;
      }
      const targetText = readFileSync(targetPath, "utf8");
      if (!new RegExp(`^#{2,3}\\s+${secNum}\\.`, "m").test(targetText)) {
        errors.push(`DEBT_LINK_MISSING_SECTION: '${label}' points to missing §${secNum} in '${relTarget}'`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    checkedDocs,
    checkedRoutes,
    checkedIdempotentRoutes,
    checkedTables,
    checkedJsonbCols,
    checkedIndexes,
    checkedTriggers,
    checkedErrorCodes,
    checkedEnvVars,
    errors,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runDocsCheck(".");
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
