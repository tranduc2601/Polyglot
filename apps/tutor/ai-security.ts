import { isIP } from "node:net";
import { AppError } from "../../packages/runtime/security.js";
import {
  CircuitBreaker as SharedCircuitBreaker,
  type CircuitBreakerOptions,
} from "../../packages/runtime/resilience.js";

export const ALLOWED_REMOTE_AI_HOSTS = new Set<string>([
  "api.openai.com",
  "api.groq.com",
  "generativelanguage.googleapis.com",
  "api.cloudflare.com",
]);

const SENSITIVE_KEYS = new Set<string>([
  "email",
  "birthdate",
  "phone",
  "sessiontoken",
  "password",
  "authorization",
  "cookie",
]);

function rejectEndpoint(message = "Remote AI endpoint is not on the allowlist."): never {
  throw new AppError(400, "AI_ENDPOINT_NOT_ALLOWED", message);
}

export function assertAllowedRemoteAiUrl(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    rejectEndpoint();
  }
  if (url.protocol !== "https:") rejectEndpoint();
  if (url.username || url.password) rejectEndpoint();
  const host = url.hostname.toLowerCase();
  if (!host || isIP(host) !== 0 || isIP(host.replace(/^\[|\]$/g, "")) !== 0) {
    rejectEndpoint();
  }
  if (!ALLOWED_REMOTE_AI_HOSTS.has(host)) {
    rejectEndpoint();
  }
  return url;
}

export function assertLocalOllamaUrl(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    rejectEndpoint("Local Ollama endpoint is invalid.");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    rejectEndpoint("Local Ollama endpoint must use HTTP(S).");
  }
  if (url.username || url.password) {
    rejectEndpoint("Local Ollama endpoint must not contain credentials.");
  }
  const host = url.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost" && host !== "[::1]") {
    rejectEndpoint("Local Ollama endpoint must bind loopback only.");
  }
  return url;
}

const IPV4_OCTET_PATTERN = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_PATTERN = `(?:${IPV4_OCTET_PATTERN}\\.){3}${IPV4_OCTET_PATTERN}`;
const IPV6_TAIL_PATTERN = `(?:${IPV4_PATTERN}|[0-9a-fA-F]{1,4})`;
const IPV6_RE = new RegExp(
  `(?<![0-9A-Za-z:])(?:(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,6}:(?:[0-9a-fA-F]{1,4}:){0,5}${IPV6_TAIL_PATTERN}|::(?:[0-9a-fA-F]{1,4}:){0,5}${IPV6_TAIL_PATTERN}|(?:[0-9a-fA-F]{1,4}:){1,7}:)(?![0-9A-Za-z:])`,
  "gu",
);
const IPV4_RE = new RegExp(`(?<!\\w)${IPV4_PATTERN}(?!\\w)`, "gu");

export function scrubPiiForExternalAi(text: string): string {
  if (!text) return text;
  return text
    .replace(
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gu,
      "[redacted-secret]",
    )
    .replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/giu, "[redacted-secret]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/gu, "[redacted-secret]")
    .replace(
      /\b(?:sk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{16,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|gsk_[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{22,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{16,}|hf_[A-Za-z0-9]{20,})\b/gu,
      "[redacted-secret]",
    )
    .replace(
      /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token)\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{12,}["']?/giu,
      "[redacted-secret]",
    )
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gu, "[redacted-email]")
    .replace(/(?:[A-Za-z]:\\[^\s`"'<>|)\]]+|\/(?:Users|home)\/[^\s`"'<>|)\]]+)/gu, "[redacted-path]")
    .replace(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]){11,30}\b/gu, (match) => {
      const compact = match.replace(/[ -]/g, "");
      return compact.length >= 15 && compact.length <= 34 && /\d/.test(compact.slice(4))
        ? "[redacted-bank]"
        : match;
    })
    .replace(
      /\b(?:iban|stk|bank(?:\s+account)?|account\s*(?:no|num|number)|routing(?:\s+number)?|số\s+tài\s+khoản|tài\s+khoản\s+ngân\s+hàng)\s*[:#-]?\s*[A-Z]{0,2}\d[\d\s-]{6,22}\d\b/giu,
      "[redacted-bank]",
    )
    .replace(/(?:银行卡号?|银行账号|账号)\s*[:：#-]?\s*\d[\d\s-]{7,22}\d/gu, "[redacted-bank]")
    .replace(/(?<!\w)\d(?:[ -]?\d){12,18}(?!\w)/gu, "[redacted-card]")
    .replace(/(?<!\w)\d{3}-\d{2}-\d{4}(?!\w)/gu, "[redacted-id]")
    .replace(/(?<!\w)\d{12}(?!\w)/gu, "[redacted-id]")
    .replace(/\b(?:cccd|cmnd|ssn)\s*[:#-]?\s*\d[\d -]{7,15}\d\b/giu, "[redacted-id]")
    .replace(IPV6_RE, "[redacted-ip]")
    .replace(IPV4_RE, "[redacted-ip]")
    .replace(/(?<!\w)(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?!\w)/gu, "[redacted-dob]")
    .replace(/(?<!\w)(?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])\/(?:19|20)\d{2}(?!\w)/gu, "[redacted-dob]")
    .replace(/(?<!\w)(?:\+?\d[\d\s().-]{7,15}\d)(?!\w)/gu, "[redacted-phone]");
}

export function sanitizeTutorPayloadForExternalAi<T>(payload: T): T {
  if (typeof payload === "string") {
    return scrubPiiForExternalAi(payload) as T;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => sanitizeTutorPayloadForExternalAi(item)) as T;
  }
  if (payload && typeof payload === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(payload)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) continue;
      if (value !== undefined) {
        out[key] = sanitizeTutorPayloadForExternalAi(value);
      }
    }
    return out as T;
  }
  return payload;
}

export type { CircuitBreakerOptions };

/** Tutor-default CircuitBreaker delegating to shared monotonic `packages/runtime/resilience.ts`. */
export class CircuitBreaker extends SharedCircuitBreaker {
  constructor(options: CircuitBreakerOptions = {}) {
    super({
      failureThreshold: options.failureThreshold ?? 3,
      cooldownMs: options.cooldownMs ?? 30_000,
      halfOpenSuccesses: options.halfOpenSuccesses ?? 1,
      now: options.now,
    });
  }
}
