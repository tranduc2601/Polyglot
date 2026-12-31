import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { isIP } from "node:net";
import { AppError, constantTimeEqual } from "./security.js";

export const ALLOWED_HTTP_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

export const EXTERNAL_STRIPPED_HEADERS = [
  "x-internal-key",
  "x-service-name",
  "x-user-id",
  "x-user-role",
  "x-client-ip",
] as const;

const POLLUTION_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const SAFE_CONTENT_QUERY_KEYS = new Set([
  "q",
  "query",
  "search",
  "text",
  "prompt",
  "content",
  "message",
  "question",
  "title",
  "hint",
  "note",
  "transcript",
  "caption",
  "after",
  "before",
  "cursor",
]);

const EDGE_PROBE_RE =
  /(?:\bunion\b\s+\bselect\b|;\s*(?:drop|alter|truncate)\s+table\b|<\s*script\b|javascript\s*:|\bon(?:error|load|click)\s*=)/i;

/** Append a Vary header token without overwriting prior values. */
export function appendVaryHeader(reply: FastifyReply, field: string): void {
  const existing = String(reply.getHeader("vary") ?? "");
  const parts = existing
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.some((p) => p.toLowerCase() === field.toLowerCase())) {
    reply.header("vary", [...parts, field].join(", "));
  }
}

/**
 * Parses explicit internal proxy IP/CIDR allowlists and rejects wildcards (`*`,
 * `0.0.0.0/0`, `::/0`, `true`) to prevent X-Forwarded-For spoofing.
 */
export function parseTrustedProxyCidrs(
  raw: string | undefined,
): string[] | undefined {
  if (!raw?.trim()) return undefined;
  const parsed: string[] = [];
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!token) continue;
    if (
      token === "*" ||
      token.toLowerCase() === "true" ||
      token === "0.0.0.0/0" ||
      token === "::/0"
    ) {
      throw new Error(`Unsafe TRUST_PROXY_CIDRS entry rejected: ${token}`);
    }
    const [ipPart, prefixPart] = token.split("/");
    if (!ipPart || isIP(ipPart) === 0) {
      throw new Error(`Invalid TRUST_PROXY_CIDRS IP: ${token}`);
    }
    if (prefixPart !== undefined) {
      const prefix = Number(prefixPart);
      const maxPrefix = isIP(ipPart) === 6 ? 128 : 32;
      if (!Number.isInteger(prefix) || prefix < 8 || prefix > maxPrefix) {
        throw new Error(`Unsafe or invalid CIDR prefix in TRUST_PROXY_CIDRS: ${token}`);
      }
    }
    parsed.push(token);
  }
  return parsed.length ? parsed : undefined;
}

/** Builds a strict exact-origin CORS allowlist (never `*`, never `null`). */
export function createCorsOriginAllowlist(options: {
  primaryOrigin: string;
  extraOrigins?: readonly string[];
  allowLocalhostSiblings?: boolean;
}): Set<string> {
  const out = new Set<string>();
  const addChecked = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === "*" || trimmed.toLowerCase() === "null") {
      throw new Error(`Unsafe CORS origin rejected: ${raw}`);
    }
    const u = new URL(trimmed);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      throw new Error(`Unsupported CORS origin protocol: ${u.protocol}`);
    }
    if (u.username || u.password) {
      throw new Error("CORS origin must not embed credentials.");
    }
    out.add(u.origin);
    return u;
  };

  const primary = addChecked(options.primaryOrigin);
  if (
    options.allowLocalhostSiblings &&
    (primary.hostname === "localhost" || primary.hostname === "127.0.0.1")
  ) {
    const sibling = new URL(primary.origin);
    sibling.hostname = primary.hostname === "localhost" ? "127.0.0.1" : "localhost";
    out.add(sibling.origin);
  }
  for (const extra of options.extraOrigins ?? []) {
    if (extra.trim()) addChecked(extra);
  }
  return out;
}

/** Rejects path traversal, null bytes, backslashes, and double-encoded dots/slashes. */
export function hasUnsafeRequestPath(url: string): boolean {
  const rawPath = url.split("?")[0] ?? "/";
  if (
    rawPath.includes("\\") ||
    rawPath.includes("//") ||
    rawPath.includes("\0") ||
    /%(?:25(?:2e|2f|5c|00)|2e|2f|5c|00)/i.test(rawPath) ||
    rawPath.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(rawPath);
    if (
      decoded.includes("\\") ||
      decoded.includes("//") ||
      decoded.includes("\0") ||
      decoded.split("/").some((segment) => segment === "." || segment === "..")
    ) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

/** Rejects prototype pollution keys and excessively deep/wide JSON objects. */
export function inspectJsonPayload(
  value: unknown,
  limits: { maxDepth?: number; maxKeys?: number } = {},
): string | null {
  const maxDepth = limits.maxDepth ?? 20;
  const maxKeys = limits.maxKeys ?? 16_384;
  let seenKeys = 0;

  const stack: Array<{ node: unknown; depth: number }> = [{ node: value, depth: 0 }];
  while (stack.length > 0) {
    const { node, depth } = stack.pop()!;
    if (depth > maxDepth) return "JSON nesting exceeds maximum allowed depth";
    if (!node || typeof node !== "object") continue;

    if (Array.isArray(node)) {
      if (node.length > maxKeys) return "JSON array exceeds maximum allowed size";
      seenKeys += node.length;
      if (seenKeys > maxKeys) return "JSON payload exceeds maximum allowed elements";
      for (let i = 0; i < node.length; i++) {
        if (node[i] && typeof node[i] === "object") {
          stack.push({ node: node[i], depth: depth + 1 });
        }
      }
      continue;
    }

    const keys = Object.getOwnPropertyNames(node);
    seenKeys += keys.length;
    if (seenKeys > maxKeys) return "JSON payload exceeds maximum allowed keys";
    const record = node as Record<string, unknown>;
    for (const key of keys) {
      if (POLLUTION_KEYS.has(key)) {
        return `Disallowed JSON key: ${key}`;
      }
      const child = record[key];
      if (child && typeof child === "object") {
        stack.push({ node: child, depth: depth + 1 });
      }
    }
  }
  return null;
}

/** Checks non-content query params for edge SQLi/XSS probe signatures without touching learning text. */
export function hasSuspiciousEdgeProbe(url: string): string | null {
  const qIndex = url.indexOf("?");
  if (qIndex === -1) return null;
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(url.slice(qIndex + 1));
  } catch {
    return "malformed_query";
  }
  for (const [key, val] of params.entries()) {
    if (SAFE_CONTENT_QUERY_KEYS.has(key.toLowerCase())) continue;
    if (val.includes("\0") || EDGE_PROBE_RE.test(val)) {
      return `suspicious_query_param:${key}`;
    }
  }
  return null;
}

/** Installs shared WAF hooks across any Fastify microservice or Gateway. */
export function installEdgeWaf(
  app: FastifyInstance,
  options: { stripExternalHeaders?: boolean } = {},
): void {
  app.addHook("onRequest", async (request, reply) => {
    if (!ALLOWED_HTTP_METHODS.has(request.method.toUpperCase())) {
      app.log.warn(
        {
          event: "waf_blocked",
          reason: "disallowed_method",
          method: request.method,
          requestId: request.id,
        },
        "WAF blocked HTTP method",
      );
      reply.header("allow", [...ALLOWED_HTTP_METHODS].join(", "));
      throw new AppError(405, "INVALID_INPUT", "Phương thức HTTP không được hỗ trợ.");
    }

    if (options.stripExternalHeaders) {
      const rawPath = (request.raw.url ?? request.url).split("?")[0] ?? "/";
      for (const h of EXTERNAL_STRIPPED_HEADERS) {
        if (h === "x-internal-key" && rawPath === "/metrics") continue;
        if (request.headers[h] !== undefined) {
          delete request.headers[h];
        }
      }
    }

    const rawUrl = request.raw.url ?? request.url;
    if (hasUnsafeRequestPath(rawUrl)) {
      app.log.warn(
        { event: "waf_blocked", reason: "unsafe_path", requestId: request.id },
        "WAF blocked unsafe request path",
      );
      throw new AppError(400, "INVALID_INPUT", "Đường dẫn yêu cầu không hợp lệ.");
    }

    const probeReason = hasSuspiciousEdgeProbe(rawUrl);
    if (probeReason) {
      app.log.warn(
        { event: "waf_blocked", reason: probeReason, requestId: request.id },
        "WAF blocked suspicious query probe",
      );
      throw new AppError(400, "INVALID_INPUT", "Tham số truy vấn không hợp lệ.");
    }
  });

  app.addHook("preValidation", async (request) => {
    if (request.body === undefined || request.body === null || typeof request.body !== "object") {
      return;
    }
    const violation = inspectJsonPayload(request.body);
    if (violation) {
      app.log.warn(
        { event: "waf_blocked", reason: violation, requestId: request.id },
        "WAF blocked unsafe JSON payload",
      );
      throw new AppError(400, "INVALID_INPUT", "Dữ liệu JSON không hợp lệ.");
    }
  });
}

function readCookie(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  return cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/** Enforces strict Origin/CORS/CSRF/HSTS policy at the Gateway edge. */
export function enforceEdgeCsrfAndCors(
  request: FastifyRequest,
  reply: FastifyReply,
  options: { origins: ReadonlySet<string>; secureCookies: boolean; enableHttps?: boolean },
): boolean {
  if (
    options.enableHttps ||
    options.secureCookies ||
    request.headers["x-forwarded-proto"] === "https"
  ) {
    reply.header("strict-transport-security", "max-age=31536000; includeSubDomains");
  }

  const reqOrigin = request.headers.origin;
  if (reqOrigin === "null") {
    throw new AppError(403, "INVALID_ORIGIN", "Nguồn yêu cầu chưa được cho phép.");
  }

  if (request.method === "OPTIONS") {
    if (reqOrigin && !options.origins.has(reqOrigin)) {
      throw new AppError(403, "INVALID_ORIGIN", "Nguồn yêu cầu chưa được cho phép.");
    }
    if (reqOrigin) {
      reply.header("access-control-allow-origin", reqOrigin);
      reply.header("access-control-allow-credentials", "true");
      appendVaryHeader(reply, "Origin");
    }
    reply.header("access-control-allow-methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    reply.header(
      "access-control-allow-headers",
      "Content-Type, Accept-Language, Idempotency-Key, X-Request-ID, X-Requested-With, X-CSRF-Token, X-Doc-Filename, X-Doc-Title, X-Doc-Language",
    );
    reply.header("access-control-max-age", "600");
    void reply.status(204).send();
    return true;
  }

  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(request.method);
  const hasStatelessBearer =
    typeof request.headers.authorization === "string" &&
    request.headers.authorization.startsWith("Bearer ") &&
    !request.headers.cookie;
  if (isMutation && !hasStatelessBearer) {
    const referer = request.headers.referer;
    let effectiveOrigin = reqOrigin;
    if (!effectiveOrigin && typeof referer === "string") {
      try {
        effectiveOrigin = new URL(referer).origin;
      } catch {
        effectiveOrigin = undefined;
      }
    }
    if (!options.origins.has(effectiveOrigin ?? "")) {
      throw new AppError(403, "INVALID_ORIGIN", "Nguồn yêu cầu chưa được cho phép.");
    }
    const csrfCookie = readCookie(request.headers.cookie, "polyglot_csrf");
    const csrfHeader = request.headers["x-csrf-token"];
    if (
      csrfCookie &&
      (!constantTimeEqual(typeof csrfHeader === "string" ? csrfHeader : undefined, csrfCookie))
    ) {
      throw new AppError(403, "INVALID_ORIGIN", "Mã xác thực CSRF không khớp.");
    }
  }

  if (reqOrigin) {
    if (!options.origins.has(reqOrigin)) {
      throw new AppError(403, "INVALID_ORIGIN", "Nguồn yêu cầu chưa được cho phép.");
    }
    reply.header("access-control-allow-origin", reqOrigin);
    reply.header("access-control-allow-credentials", "true");
    appendVaryHeader(reply, "Origin");
  }

  return false;
}
