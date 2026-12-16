import { Transform } from "node:stream";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "../../packages/runtime/security.js";
import {
  applyRateLimitHeaders,
  MemoryRateLimitStore,
  type RateLimitPolicy,
  type RateLimitResult,
} from "../../packages/runtime/rate-limit.js";

type Group = "auth" | "forms" | "heavy" | "media" | "ai" | "devtools" | "ordinary";
type Policy = RateLimitPolicy;
const policies: Record<Group, { ip: Policy; user: Policy; concurrent: number }> = {
  auth: { ip: { burst: 20, perSecond: 1 / 3 }, user: { burst: 10, perSecond: 1 / 6 }, concurrent: 16 },
  forms: { ip: { burst: 15, perSecond: 0.25 }, user: { burst: 8, perSecond: 0.1 }, concurrent: 16 },
  heavy: { ip: { burst: 120, perSecond: 2 }, user: { burst: 60, perSecond: 1 }, concurrent: 48 },
  media: { ip: { burst: 48, perSecond: 0.8 }, user: { burst: 24, perSecond: 0.4 }, concurrent: 12 },
  ai: { ip: { burst: 12, perSecond: 12 / 300 }, user: { burst: 6, perSecond: 6 / 300 }, concurrent: 8 },
  devtools: { ip: { burst: 15, perSecond: 0.25 }, user: { burst: 8, perSecond: 0.1 }, concurrent: 16 },
  ordinary: { ip: { burst: 600, perSecond: 10 }, user: { burst: 300, perSecond: 5 }, concurrent: 192 },
};
export function gatewayGroup(url: string): Group {
  let path: string;
  try { path = new URL(decodeURIComponent(new URL(url, "http://gateway.invalid").pathname), "http://gateway.invalid").pathname; }
  catch { path = url.split("?")[0]!; }
  if (/^\/api\/v1\/(?:auth|me\/password)(?:\/|$)/.test(path)) return "auth";
  if (/^\/api\/v1\/(?:feedback|reports|content-quality\/report|me\/export)(?:\/|$)/.test(path) ||
      /^\/api\/v1\/(?:attempts|mock-attempts)\/[^/]+\/submit$/.test(path)) return "forms";
  if (/^\/api\/v1\/(?:attempts|mock-attempts)\/[^/]+\/devtools-signal$/.test(path)) return "devtools";
  if (/^\/api\/v1\/(?:vault|mock-exams|mock-attempts|lessons\/search|library\/(?:search|save))(?:\/|$)/.test(path)) return "heavy";
  if (/^\/api\/v1\/tutor\/(?:chat|help)(?:\/|$)/.test(path)) return "ai";
  if (/^\/api\/v1\/attempts\/[^/]+\/placement\/(?:speaking|handwriting|writing)$/.test(path) ||
      /^\/api\/v1\/(?:media|tutor\/(?:speaking|pronunciation))(?:\/|$)/.test(path) ||
      /^\/api\/v1\/tutor\/rooms\/[^/]+\/captions\/audio$/.test(path) ||
      /\/observations(?:\/|$)/.test(path)) return "media";
  return "ordinary";
}
export function gatewayBodyLimit(url: string) {
  return gatewayGroup(url) === "media" ? 1_400_000 : 262_144;
}

export class TokenBuckets {
  private readonly store: MemoryRateLimitStore;
  constructor(capacity = 20_000) {
    this.store = new MemoryRateLimitStore(capacity);
  }
  takeResult(key: string, policy: Policy, now = performance.now()): RateLimitResult {
    return this.store.take(key, policy, now);
  }
  take(key: string, policy: Policy, now = performance.now()): number {
    return this.store.take(key, policy, now).retryAfterSeconds;
  }
}

export function installGatewayShield(app: FastifyInstance) {
  const groupBuckets: Record<Group, TokenBuckets> = {
    auth: new TokenBuckets(),
    forms: new TokenBuckets(),
    heavy: new TokenBuckets(),
    media: new TokenBuckets(),
    ai: new TokenBuckets(),
    devtools: new TokenBuckets(),
    ordinary: new TokenBuckets(),
  };
  const groups: Record<Group, number> = { auth: 0, forms: 0, heavy: 0, media: 0, ai: 0, devtools: 0, ordinary: 0 };
  const ips = new Map<string, number>(), users = new Map<string, number>();
  const requests = new WeakMap<FastifyRequest, { group: Group; released: boolean; done: boolean; pending: number; user?: string }>();
  let active = 0;
  const deny = (reply: FastifyReply, wait: number, code = "RATE_LIMITED"): never => {
    reply.header("retry-after", String(wait));
    throw new AppError(429, code, "Please wait before trying again.");
  };
  const release = (request: FastifyRequest) => {
    const state = requests.get(request);
    if (!state || state.released || !state.done || state.pending) return;
    state.released = true;
    active--; groups[state.group]--;
    const remaining = (ips.get(request.ip) ?? 1) - 1;
    if (remaining) ips.set(request.ip, remaining); else ips.delete(request.ip);
    if (state.user) {
      const count = (users.get(state.user) ?? 1) - 1;
      if (count) users.set(state.user, count); else users.delete(state.user);
    }
  };
  const complete = (request: FastifyRequest) => {
    const state = requests.get(request);
    if (state) state.done = true;
    release(request);
  };
  app.addHook("onRequest", async (request, reply) => {
    const group = gatewayGroup(request.url), policy = policies[group];
    const ipResult = groupBuckets[group].takeResult(`ip:${group}:${request.ip}`, policy.ip);
    applyRateLimitHeaders(reply, ipResult);
    if (!ipResult.allowed) deny(reply, ipResult.retryAfterSeconds);
    const length = request.headers["content-length"];
    if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > gatewayBodyLimit(request.url)))
      throw new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the route limit.");
    if (request.headers["content-encoding"] && request.headers["content-encoding"] !== "identity")
      throw new AppError(415, "INVALID_INPUT", "Compressed request bodies are not supported.");
    if (active >= 256 || groups[group] >= policy.concurrent || (ips.get(request.ip) ?? 0) >= 64)
      deny(reply, 1, "GATEWAY_BUSY");
    active++; groups[group]++;
    ips.set(request.ip, (ips.get(request.ip) ?? 0) + 1);
    requests.set(request, { group, released: false, done: false, pending: 0 });
    request.raw.once("aborted", () => complete(request));
    reply.raw.once("close", () => complete(request));
  });
  app.addHook("preParsing", async (request, _reply, payload) => {
    const limit = gatewayBodyLimit(request.url);
    const bounded = new Transform({ transform(chunk: Buffer, _encoding, next) {
      bounded.receivedEncodedLength += chunk.length;
      if (bounded.receivedEncodedLength > limit)
        next(new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the route limit."));
      else next(null, chunk);
    } }) as Transform & { receivedEncodedLength: number };
    bounded.receivedEncodedLength = 0;
    payload.once("error", error => bounded.destroy(error));
    return payload.pipe(bounded);
  });
  app.addHook("onResponse", async request => complete(request));
  return {
    begin(request: FastifyRequest) {
      const state = requests.get(request);
      if (!state || state.done || state.released)
        throw new AppError(499, "CLIENT_DISCONNECTED", "The client disconnected.");
      state.pending++;
      return () => { state.pending--; release(request); };
    },
    user(request: FastifyRequest, reply: FastifyReply, userId: string) {
      const state = requests.get(request);
      if (!state || state.released) return;
      const userResult = groupBuckets[state.group].takeResult(`user:${state.group}:${userId}`, policies[state.group].user);
      applyRateLimitHeaders(reply, userResult);
      if (!userResult.allowed) deny(reply, userResult.retryAfterSeconds);
      if ((users.get(userId) ?? 0) >= 24) deny(reply, 1, "GATEWAY_BUSY");
      state.user = userId;
      users.set(userId, (users.get(userId) ?? 0) + 1);
    },
  };
}
