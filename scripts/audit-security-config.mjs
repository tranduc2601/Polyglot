import { readdir, readFile } from "node:fs/promises";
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

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/.*$/gm, "$1 ");
}

function assertIncludes(errors, text, needle, label) {
  if (!text.includes(needle)) {
    errors.push(`MISSING_DIRECTIVE: ${label} (expected "${needle}")`);
  }
}

function extractLocationBlocks(nginxText, prefix) {
  const blocks = [];
  const lines = nginxText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.trim().startsWith("location") && line.includes(prefix)) {
      let depth = (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
      const chunk = [line];
      while (depth > 0 && i + 1 < lines.length) {
        i += 1;
        const nextLine = lines[i] ?? "";
        chunk.push(nextLine);
        depth += (nextLine.match(/\{/g) ?? []).length - (nextLine.match(/\}/g) ?? []).length;
      }
      blocks.push(chunk.join("\n"));
    }
  }
  return blocks;
}

const STATIC_SQL_INTERPOLATIONS = new Set([
  "savepoint",
  "candidates",
  "PUBLIC_USER_COLS",
  'PUBLIC_USER_COLS.replaceAll("u.", "")',
  'p.userId === m.user_a ? "ready_a" : "ready_b"',
  'requestId ? "AND request_id=$2" : ""',
  'lock ? " FOR UPDATE" : ""',
  'lock ? " FOR SHARE OF c,l" : ""',
  'lockHead ? " FOR SHARE OF h" : ""',
  'lessonId !== undefined ? " AND v.content->>\'id\'=$2" : ""',
  "MEDIA_LIMITS.signalPage",
]);

export function auditSqlTemplatesInSource(source, relPath) {
  const errors = [];
  const cleaned = stripComments(source);
  const templateRe = /`([^`]*)`/g;
  let match;
  while ((match = templateRe.exec(cleaned)) !== null) {
    const body = match[1] ?? "";
    if (!/\$\{/.test(body)) continue;
    if (!/\b(?:SELECT\b[\s\S]*\bFROM|INSERT\s+INTO|UPDATE\b[\s\S]*\bSET|DELETE\s+FROM|SAVEPOINT)\b/i.test(body)) {
      continue;
    }
    const exprRe = /\$\{([^}]+)\}/g;
    let exprMatch;
    while ((exprMatch = exprRe.exec(body)) !== null) {
      const expr = (exprMatch[1] ?? "").trim();
      if (!STATIC_SQL_INTERPOLATIONS.has(expr)) {
        errors.push(`UNSAFE_SQL_INTERPOLATION: ${expr} in ${relPath}`);
      }
    }
  }
  return errors;
}

export function scanTrackedSecretsInSource(source, relPath) {
  const errors = [];
  const rules = [
    { name: "openai_key", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/ },
    { name: "github_pat", re: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{30,}\b/ },
    { name: "aws_access_key", re: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: "stripe_live_key", re: /\bsk_live_[A-Za-z0-9]{20,}\b/ },
    { name: "slack_token", re: /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/ },
    { name: "private_key_block", re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  ];
  for (const rule of rules) {
    if (rule.re.test(source)) {
      errors.push(`HARDCODED_SECRET_FOUND: ${rule.name} in ${relPath}`);
    }
  }
  return errors;
}

export async function runSecurityConfigAudit(repoRoot = ".") {
  const root = resolve(repoRoot);
  const errors = [];
  const checks = [];

  // 1. Nginx security headers & /audio location header re-emission
  const nginxPath = join(root, "infra/nginx.conf");
  const nginxText = await readFile(nginxPath, "utf8");
  for (const [needle, desc] of [
    ["X-Content-Type-Options nosniff always", "nginx global nosniff"],
    ["X-Frame-Options DENY always", "nginx global X-Frame-Options DENY"],
    ["Referrer-Policy strict-origin-when-cross-origin always", "nginx global Referrer-Policy"],
    ["Permissions-Policy", "nginx global Permissions-Policy"],
    ["frame-ancestors 'none'", "nginx CSP frame-ancestors"],
    ["object-src 'none'", "nginx CSP object-src"],
    ["script-src 'self'", "nginx CSP script-src self"],
    ["base-uri 'none'", "nginx CSP base-uri none"],
    ["limit_conn_zone", "nginx limit_conn_zone"],
    ["limit_req_zone", "nginx limit_req_zone"],
    ['proxy_set_header X-Internal-Key ""', "nginx strips external X-Internal-Key"],
    ['proxy_set_header X-User-ID ""', "nginx strips external X-User-ID"],
    ['proxy_set_header X-User-Role ""', "nginx strips external X-User-Role"],
  ]) {
    assertIncludes(errors, nginxText, needle, desc);
  }
  const audioBlocks = extractLocationBlocks(nginxText, "/audio");
  if (audioBlocks.length === 0) {
    errors.push("MISSING_NGINX_AUDIO: No /audio location blocks found in infra/nginx.conf");
  }
  for (const block of audioBlocks) {
    if (block.includes("add_header") && !block.includes("X-Content-Type-Options nosniff always")) {
      errors.push("NGINX_HEADER_DROP: /audio location defines add_header without repeating X-Content-Type-Options nosniff always");
    }
    if (block.includes("add_header") && !block.includes("Content-Security-Policy")) {
      errors.push("NGINX_HEADER_DROP: /audio location defines add_header without repeating Content-Security-Policy");
    }
    if (block.includes("add_header") && !block.includes("Cross-Origin-Opener-Policy same-origin always")) {
      errors.push("NGINX_HEADER_DROP: /audio location defines add_header without repeating Cross-Origin-Opener-Policy");
    }
    if (block.includes("add_header") && !block.includes("Cross-Origin-Resource-Policy same-origin always")) {
      errors.push("NGINX_HEADER_DROP: /audio location defines add_header without repeating Cross-Origin-Resource-Policy");
    }
  }
  const assetBlocks = extractLocationBlocks(nginxText, "/assets");
  for (const block of assetBlocks) {
    if (block.includes("add_header") && !block.includes("Cross-Origin-Opener-Policy same-origin always")) {
      errors.push("NGINX_HEADER_DROP: /assets location defines add_header without repeating Cross-Origin-Opener-Policy");
    }
  }
  checks.push({ id: "nginx", audioLocations: audioBlocks.length });

  // 2. Dockerfile.web unprivileged + port 8080
  const dockerWeb = await readFile(join(root, "infra/Dockerfile.web"), "utf8");
  assertIncludes(errors, dockerWeb, "nginxinc/nginx-unprivileged", "Dockerfile.web uses unprivileged nginx");
  assertIncludes(errors, dockerWeb, "EXPOSE 8080", "Dockerfile.web exposes 8080");
  checks.push({ id: "dockerfile-web" });

  // 3. Dockerfile.service multi-stage compiled runtime without tsx
  const dockerService = await readFile(join(root, "infra/Dockerfile.service"), "utf8");
  assertIncludes(errors, dockerService, "AS build", "Dockerfile.service build stage");
  assertIncludes(errors, dockerService, "AS runtime", "Dockerfile.service runtime stage");
  assertIncludes(errors, dockerService, "--omit=dev", "Dockerfile.service omits devDependencies in runtime");
  assertIncludes(errors, dockerService, "USER node", "Dockerfile.service runs as non-root node user");
  if (dockerService.includes("tsx")) {
    errors.push("DOCKERFILE_SERVICE_TSX: infra/Dockerfile.service runtime still references tsx");
  }
  checks.push({ id: "dockerfile-service" });

  // 4. compose.app.yaml packaging & split DB passwords
  const composeApp = await readFile(join(root, "infra/compose.app.yaml"), "utf8");
  assertIncludes(errors, composeApp, "127.0.0.1:8088:8080", "compose.app.yaml loopback bind on 8088");
  assertIncludes(errors, composeApp, "NODE_ENV: production", "compose.app.yaml NODE_ENV production");
  for (const key of ["IDENTITY_DB_PASSWORD", "LEARNING_DB_PASSWORD", "COMMUNITY_DB_PASSWORD", "TUTOR_DB_PASSWORD"]) {
    assertIncludes(errors, composeApp, key, `compose.app.yaml split DB var ${key}`);
  }
  assertIncludes(errors, composeApp, "/usr/share/nginx/html/audio:ro", "compose.app.yaml mounts audio on web");
  assertIncludes(errors, composeApp, "/app/apps/web/public/audio:ro", "compose.app.yaml mounts audio on learning");
  assertIncludes(errors, composeApp, "http://127.0.0.1:8080/healthz", "compose.app.yaml web healthcheck");
  checks.push({ id: "compose-app" });

  // 5. Service Worker privacy invariants
  const swText = await readFile(join(root, "apps/web/public/sw.js"), "utf8");
  for (const [needle, desc] of [
    ['request.method !== "GET"', "sw skips non-GET"],
    ['"authorization"', "sw skips Authorization requests"],
    ["url.origin !== self.location.origin", "sw skips cross-origin"],
    ['url.pathname.startsWith("/api/")', "sw never caches /api/"],
    ['url.pathname.startsWith("/data/")', "sw never caches /data/"],
  ]) {
    assertIncludes(errors, swText, needle, desc);
  }
  checks.push({ id: "sw" });

  // 6. Frontend DOM XSS sink scan (comment-stripped; allows detached self-generated SVG <filter> builder)
  const webFiles = (await walkFiles(join(root, "apps/web/src"))).filter((f) => /\.(ts|tsx|js|jsx)$/i.test(f));
  const forbiddenPatterns = [
    { name: "dangerouslySetInnerHTML", re: /\bdangerouslySetInnerHTML\b/ },
    { name: "innerHTML assignment", re: /\.innerHTML\s*=/ },
    { name: "eval(", re: /\beval\s*\(/ },
    { name: "new Function(", re: /\bnew\s+Function\s*\(/ },
  ];
  let allowlistedSvgFilterAssignments = 0;
  for (const file of webFiles) {
    const rawContent = await readFile(file, "utf8");
    const content = stripComments(rawContent);
    const rel = relative(root, file).replaceAll(sep, "/");
    for (const pat of forbiddenPatterns) {
      if (!pat.re.test(content)) continue;
      if (
        rel === "apps/web/src/liquid-glass.ts" &&
        pat.name === "innerHTML assignment" &&
        (content.match(/\.innerHTML\s*=/g) ?? []).length === 1 &&
        content.includes("buildLiquidGlassFilterMarkup") &&
        content.includes("wrapper.innerHTML = markup;")
      ) {
        allowlistedSvgFilterAssignments += 1;
        continue;
      }
      errors.push(`FORBIDDEN_DOM_SINK: ${pat.name} in ${rel}`);
    }
  }
  checks.push({ id: "web-xss-scan", scannedFiles: webFiles.length, allowlistedSvgFilterAssignments });

  // 7. Production TLS template guard
  const tlsTemplate = await readFile(join(root, "infra/nginx.tls.conf.template"), "utf8");
  assertIncludes(errors, tlsTemplate, "TLSv1.2 TLSv1.3", "nginx.tls.conf.template enforces TLSv1.2/TLSv1.3");
  assertIncludes(errors, tlsTemplate, "Strict-Transport-Security", "nginx.tls.conf.template enables HSTS");
  checks.push({ id: "nginx-tls-template" });

  // 8. Static SQL template interpolation scan across services and packages
  const sqlRoots = ["apps/identity", "apps/learning", "apps/community", "apps/tutor", "packages"];
  const sqlFiles = (
    await Promise.all(sqlRoots.map((dir) => walkFiles(join(root, dir))))
  )
    .flat()
    .filter((f) => /\.(ts|mjs|js)$/i.test(f));
  for (const file of sqlFiles) {
    const rawContent = await readFile(file, "utf8");
    const rel = relative(root, file).replaceAll(sep, "/");
    errors.push(...auditSqlTemplatesInSource(rawContent, rel));
  }
  checks.push({ id: "sql-injection-scan", scannedFiles: sqlFiles.length });

  // 9. Tracked secrets scan & .gitignore safety rules
  const gitignoreText = await readFile(join(root, ".gitignore"), "utf8");
  for (const pattern of [".env", ".env.*", ".data/", "backups/", "*.pem", "*.key", "*.p12", "*.pfx", "*.dump"]) {
    assertIncludes(errors, gitignoreText, pattern, `.gitignore ignores ${pattern}`);
  }
  const secretScanRoots = ["apps", "packages", "infra", "scripts"];
  const secretScanFiles = (
    await Promise.all(secretScanRoots.map((dir) => walkFiles(join(root, dir))))
  )
    .flat()
    .filter((f) => /\.(ts|tsx|mts|js|mjs|cjs|json|ya?ml|conf|sh|sql)$/i.test(f));
  const scannerSelfAllowlist = new Set([
    "scripts/audit-security-config.mjs",
    "scripts/ci-guardrails.mjs",
  ]);
  for (const file of secretScanFiles) {
    const rel = relative(root, file).replaceAll(sep, "/");
    if (scannerSelfAllowlist.has(rel)) continue;
    const rawContent = await readFile(file, "utf8");
    errors.push(...scanTrackedSecretsInSource(rawContent, rel));
  }
  checks.push({ id: "secrets-and-gitignore", scannedFiles: secretScanFiles.length });

  // 10. Least-privilege PostgreSQL role blueprint
  const pgLpSql = await readFile(join(root, "infra/postgres-least-privilege.sql"), "utf8");
  assertIncludes(errors, pgLpSql, "NOSUPERUSER", "postgres-least-privilege.sql enforces NOSUPERUSER");
  assertIncludes(errors, pgLpSql, "REVOKE CREATE ON SCHEMA public", "postgres-least-privilege.sql locks public schema DDL");
  assertIncludes(errors, pgLpSql, "SELECT, INSERT, UPDATE, DELETE", "postgres-least-privilege.sql restricts runtime to DML");
  checks.push({ id: "postgres-least-privilege" });

  // 11. HA upstream failover & PostgreSQL 18 replication overlay
  assertIncludes(errors, nginxText, "max_fails=3", "nginx gateway_pool max_fails=3");
  assertIncludes(errors, nginxText, "proxy_next_upstream error timeout http_502 http_503 http_504", "nginx safe upstream failover");
  const nginxNoComments = nginxText.replace(/#.*$/gm, "");
  if (nginxNoComments.includes("non_idempotent")) {
    errors.push("UNSAFE_NGINX_RETRY: infra/nginx.conf must never set proxy_next_upstream non_idempotent");
  }
  const replCompose = await readFile(join(root, "infra/compose.replication.yaml"), "utf8");
  assertIncludes(errors, replCompose, "wal_level=replica", "compose.replication.yaml configures WAL replica streaming");
  assertIncludes(errors, replCompose, "127.0.0.1:5449:5432", "compose.replication.yaml binds replica to loopback 5449");
  checks.push({ id: "ha-failover-and-replication" });

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    checks,
    errors,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runSecurityConfigAudit(".");
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
