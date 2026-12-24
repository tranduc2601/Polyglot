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

export function scrubPiiForExternalAi(text: string): string {
  if (!text) return text;
  return text
    .replace(/\bBearer\s+[A-Za-z0-9._-]+/giu, "[redacted-secret]")
    .replace(/\b(?:sk-[A-Za-z0-9]{16,}|gsk_[A-Za-z0-9]{16,}|AIza[A-Za-z0-9_-]{20,})\b/gu, "[redacted-secret]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gu, "[redacted-email]")
    .replace(/(?:[A-Za-z]:\\[^\s`"'<>|)\]]+|\/(?:Users|home)\/[^\s`"'<>|)\]]+)/gu, "[redacted-path]")
    .replace(/(?<!\w)\d(?:[ -]?\d){12,18}(?!\w)/gu, "[redacted-card]")
    .replace(/(?<!\w)\d{3}-\d{2}-\d{4}(?!\w)/gu, "[redacted-id]")
    .replace(/(?<!\w)\d{12}(?!\w)/gu, "[redacted-id]")
    .replace(/\b(?:cccd|cmnd|ssn)\s*[:#-]?\s*\d[\d -]{7,15}\d\b/giu, "[redacted-id]")
    .replace(/(?<!\w)(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?!\w)/gu, "[redacted-ip]")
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
