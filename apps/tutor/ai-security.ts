import { isIP } from "node:net";
import { AppError } from "../../packages/runtime/security.js";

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

export interface CircuitBreakerOptions {
  failureThreshold?: number;
  cooldownMs?: number;
  now?: () => number;
}

export class CircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly now: () => number;
  private failures = 0;
  private openUntil = 0;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 3);
    this.cooldownMs = Math.max(100, options.cooldownMs ?? 30_000);
    this.now = options.now ?? (() => Date.now());
  }

  canAttempt(): boolean {
    if (this.failures < this.failureThreshold) return true;
    return this.now() >= this.openUntil;
  }

  recordSuccess(): void {
    this.failures = 0;
    this.openUntil = 0;
  }

  recordFailure(): void {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.openUntil = this.now() + this.cooldownMs;
    }
  }

  state(): "closed" | "open" | "half_open" {
    if (this.failures < this.failureThreshold) return "closed";
    return this.now() >= this.openUntil ? "half_open" : "open";
  }
}
