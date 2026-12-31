import { Transform } from "node:stream";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  hasSuspiciousEdgeProbe,
  hasUnsafeRequestPath,
} from "../../packages/runtime/edge-security.js";
import { HEALTH_BYPASS_PATHS } from "../../packages/runtime/runtime-safety.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  applyRateLimitHeaders,
  MemoryRateLimitStore,
  type RateLimitPolicy,
  type RateLimitResult,
  type RateLimitStore,
} from "../../packages/runtime/rate-limit.js";

type Group =
  | "auth"
  | "admin"
  | "forms"
  | "catalog"
  | "gamification"
  | "heavy"
  | "docupload"
  | "media"
  | "ai"
  | "devtools"
  | "telemetry"
  | "ordinary";
export type GatewayActor = "user" | "admin" | "bot";
type Policy = RateLimitPolicy;
const policies: Record<Group, { ip: Policy; user: Policy; concurrent: number }> = {
  auth: { ip: { burst: 20, perSecond: 1 / 3 }, user: { burst: 10, perSecond: 1 / 6 }, concurrent: 16 },
  admin: { ip: { burst: 60, perSecond: 2 }, user: { burst: 40, perSecond: 1.5 }, concurrent: 24 },
  forms: { ip: { burst: 15, perSecond: 0.25 }, user: { burst: 8, perSecond: 0.1 }, concurrent: 16 },
  catalog: { ip: { burst: 120, perSecond: 2 }, user: { burst: 120, perSecond: 2 }, concurrent: 48 },
  gamification: { ip: { burst: 60, perSecond: 2 }, user: { burst: 30, perSecond: 1 }, concurrent: 24 },
  heavy: { ip: { burst: 120, perSecond: 2 }, user: { burst: 60, perSecond: 1 }, concurrent: 48 },
  docupload: { ip: { burst: 10, perSecond: 0.2 }, user: { burst: 6, perSecond: 0.1 }, concurrent: 4 },
  media: { ip: { burst: 48, perSecond: 0.8 }, user: { burst: 24, perSecond: 0.4 }, concurrent: 12 },
  ai: { ip: { burst: 12, perSecond: 12 / 300 }, user: { burst: 6, perSecond: 6 / 300 }, concurrent: 8 },
  devtools: { ip: { burst: 15, perSecond: 0.25 }, user: { burst: 8, perSecond: 0.1 }, concurrent: 16 },
  telemetry: { ip: { burst: 10, perSecond: 0.2 }, user: { burst: 10, perSecond: 0.2 }, concurrent: 16 },
  ordinary: { ip: { burst: 600, perSecond: 10 }, user: { burst: 300, perSecond: 5 }, concurrent: 192 },
};
const botPolicy: { ip: Policy; concurrent: number } = {
  ip: { burst: 15, perSecond: 0.5 },
  concurrent: 4,
};
const BOT_USER_AGENT_RE =
  /(?:curl|wget|python-requests|scrapy|httpclient|go-http-client|headless|crawler|spider|\bbot\b|[a-z0-9_-]bot\b)/i;
const PUBLIC_BOT_THROTTLED_RE =
  /^\/api\/v1\/(?:lessons\/search(?:\/|$)|courses(?:\/|$)|status(?:\/|$)|tutor\/product-help(?:\/|$))/;
const GROUP_AUTH_RE = /^\/api\/v1\/(?:auth|me\/password|me\/mfa)(?:\/|$)/;
const GROUP_ADMIN_RE = /^\/api\/v1\/admin(?:\/|$)/;
const GROUP_CATALOG_RE = /^\/api\/v1\/courses(?:\/|$)/;
const GROUP_GAMIFICATION_RE = /^\/api\/v1\/pet(?:\/|$)/;
const GROUP_FORMS_1_RE = /^\/api\/v1\/(?:feedback|reports|content-quality\/report|me\/export)(?:\/|$)/;
const GROUP_FORMS_2_RE = /^\/api\/v1\/(?:attempts|mock-attempts)\/[^/]+\/submit$/;
const GROUP_FORMS_3_RE = /^\/api\/v1\/placement\/?$/;
const GROUP_FORMS_4_RE = /^\/api\/v1\/courses\/[^/]+\/checkpoint\/attempts(?:\/|$)/;
const GROUP_FORMS_POST_RE = /^\/api\/v1\/mock-exams\/[^/]+\/attempts(?:\/|$)/;
const GROUP_DEVTOOLS_RE = /^\/api\/v1\/(?:attempts|mock-attempts)\/[^/]+\/devtools-signal$/;
const GROUP_TELEMETRY_RE = /^\/api\/v1\/client-errors$/;
const GROUP_HEAVY_RE = /^\/api\/v1\/(?:vault|mock-exams|mock-attempts|lessons\/search|library\/(?:search|save))(?:\/|$)/;
const GROUP_DOCUPLOAD_RE = /^\/api\/v1\/user-docs\/upload\/?$/;
const GROUP_FORMS_USERDOCS_RE = /^\/api\/v1\/user-docs(?:\/[^/]+(?:\/(?:quiz-submit|writing-submit|push-srs))?)?\/?$/;
const GROUP_AI_1_RE = /^\/api\/v1\/tutor\/(?:chat|help)(?:\/|$)/;
const GROUP_AI_2_RE = /^\/api\/v1\/tutor\/rooms\/[^/]+\/captions\/translate$/;
const GROUP_MEDIA_1_RE = /^\/api\/v1\/attempts\/[^/]+\/placement\/(?:speaking|handwriting|writing)$/;
const GROUP_MEDIA_2_RE = /^\/api\/v1\/(?:media|tutor\/(?:speaking|pronunciation))(?:\/|$)/;
const GROUP_MEDIA_3_RE = /^\/api\/v1\/tutor\/rooms\/[^/]+\/captions\/audio$/;
const GROUP_MEDIA_4_RE = /\/observations(?:\/|$)/;
const SESSION_COOKIE_RE = /(?:^|;\s*)polyglot_session=[^;\s]+/;
const DIGITS_ONLY_RE = /^\d+$/;
const STATIC_RATE_LIMIT_EXEMPT_PREFIXES = [
  "/assets/",
  "/audio-compressed/",
  "/textures/",
  "/pets/",
  "/strokes/",
  "/fonts/",
  "/favicons/",
] as const;

function isIpRateLimitExemptPath(normPath: string): boolean {
  return (
    HEALTH_BYPASS_PATHS.has(normPath) ||
    STATIC_RATE_LIMIT_EXEMPT_PREFIXES.some((prefix) => normPath.startsWith(prefix))
  );
}

function isSimpleCleanPath(path: string): boolean {
  const len = path.length;
  if (len === 0 || path.charCodeAt(0) !== 47) return false;
  let prevSlash = true;
  for (let i = 1; i < len; i++) {
    const c = path.charCodeAt(i);
    if (c === 47) {
      if (prevSlash) return false;
      prevSlash = true;
      continue;
    }
    if (c === 46 && prevSlash) return false;
    if (c === 37 || c === 92 || c === 35 || (c >= 65 && c <= 90) || c < 33 || c > 126) {
      return false;
    }
    prevSlash = false;
  }
  return true;
}

export function normalizePath(url: string): string {
  const qIdx = url.indexOf("?");
  const rawPath = qIdx === -1 ? url : url.slice(0, qIdx);
  if (isSimpleCleanPath(rawPath)) return rawPath;
  try {
    const input = url.startsWith("//") ? `/${url.replace(/^\/+/, "")}` : url;
    let current = new URL(input, "http://gateway.invalid").pathname;
    for (let i = 0; i < 4; i++) {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    }
    const safe = `/${current.replace(/^\/+/, "")}`;
    return new URL(safe, "http://gateway.invalid").pathname.replace(/\/{2,}/g, "/").toLowerCase();
  } catch {
    return rawPath.toLowerCase();
  }
}

function gatewayGroupFromNormalized(path: string, method?: string): Group {
  const verb = method ? method.toUpperCase() : undefined;
  if (GROUP_AUTH_RE.test(path)) return "auth";
  if (GROUP_ADMIN_RE.test(path)) return "admin";
  if ((!verb || verb === "POST") && GROUP_DOCUPLOAD_RE.test(path)) return "docupload";
  if (
    GROUP_FORMS_1_RE.test(path) ||
    GROUP_FORMS_2_RE.test(path) ||
    GROUP_FORMS_3_RE.test(path) ||
    GROUP_FORMS_4_RE.test(path) ||
    (verb === "POST" && GROUP_FORMS_POST_RE.test(path)) ||
    (verb && verb !== "GET" && verb !== "HEAD" && GROUP_FORMS_USERDOCS_RE.test(path))
  ) return "forms";
  if (GROUP_DEVTOOLS_RE.test(path)) return "devtools";
  if (GROUP_TELEMETRY_RE.test(path)) return "telemetry";
  if (GROUP_HEAVY_RE.test(path)) return "heavy";
  if (GROUP_AI_1_RE.test(path) || GROUP_AI_2_RE.test(path)) return "ai";
  if (
    GROUP_MEDIA_1_RE.test(path) ||
    GROUP_MEDIA_2_RE.test(path) ||
    GROUP_MEDIA_3_RE.test(path) ||
    GROUP_MEDIA_4_RE.test(path)
  ) return "media";
  if ((!verb || verb === "GET" || verb === "HEAD") && GROUP_CATALOG_RE.test(path)) return "catalog";
  if (verb && verb !== "GET" && verb !== "HEAD" && GROUP_GAMIFICATION_RE.test(path)) return "gamification";
  return "ordinary";
}

export function gatewayGroup(url: string, method?: string): Group {
  return gatewayGroupFromNormalized(normalizePath(url), method);
}

export function classifyGatewayActor(
  request: Pick<FastifyRequest, "url" | "method" | "headers">,
  options?: { verifiedSession?: boolean; trustSessionHeaders?: boolean },
): GatewayActor {
  const path = normalizePath(request.url);
  if (gatewayGroupFromNormalized(path, request.method) === "admin") return "admin";
  const hasVerifiedSession = options?.verifiedSession === true;
  const trustHeaders = options?.trustSessionHeaders ?? true;
  const cookie = typeof request.headers.cookie === "string" ? request.headers.cookie : "";
  const hasSessionCookie = trustHeaders && SESSION_COOKIE_RE.test(cookie);
  const hasAuthHeader =
    trustHeaders &&
    typeof request.headers.authorization === "string" &&
    request.headers.authorization.trim().length > 0;
  if (!hasVerifiedSession && !hasSessionCookie && !hasAuthHeader) {
    const ua = typeof request.headers["user-agent"] === "string" ? request.headers["user-agent"].trim() : "";
    if (BOT_USER_AGENT_RE.test(ua) || (!ua && PUBLIC_BOT_THROTTLED_RE.test(path))) return "bot";
  }
  return "user";
}

function bodyLimitForGroup(group: Group): number {
  if (group === "docupload") return 15 * 1024 * 1024;
  if (group === "media") return 1_400_000;
  if (group === "telemetry") return 4096;
  return 262_144;
}

export function gatewayBodyLimit(url: string, method?: string) {
  return bodyLimitForGroup(gatewayGroup(url, method));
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

export function installGatewayShield(
  app: FastifyInstance,
  options?: {
    rateLimitStore?: RateLimitStore;
    verifySession?: (request: FastifyRequest) => Promise<boolean>;
  },
) {
  const sharedStore = options?.rateLimitStore;
  const groupBuckets: Record<Group, TokenBuckets> | null = sharedStore
    ? null
    : {
        auth: new TokenBuckets(),
        admin: new TokenBuckets(),
        forms: new TokenBuckets(),
        catalog: new TokenBuckets(),
        gamification: new TokenBuckets(),
        heavy: new TokenBuckets(),
        docupload: new TokenBuckets(),
        media: new TokenBuckets(),
        ai: new TokenBuckets(),
        devtools: new TokenBuckets(),
        telemetry: new TokenBuckets(),
        ordinary: new TokenBuckets(),
      };
  const botBuckets = sharedStore ? null : new TokenBuckets();
  const takeRateLimit = (
    group: Group | "bot",
    key: string,
    policy: Policy,
  ): RateLimitResult | Promise<RateLimitResult> =>
    sharedStore
      ? sharedStore.take(key, policy)
      : (group === "bot" ? botBuckets! : groupBuckets![group]).takeResult(key, policy);
  const groups: Record<Group, number> = {
    auth: 0,
    admin: 0,
    forms: 0,
    catalog: 0,
    gamification: 0,
    heavy: 0,
    docupload: 0,
    media: 0,
    ai: 0,
    devtools: 0,
    telemetry: 0,
    ordinary: 0,
  };
  const ips = new Map<string, number>(), users = new Map<string, number>();
  const requests = new WeakMap<FastifyRequest, { group: Group; isBotPublic: boolean; released: boolean; done: boolean; pending: number; user?: string }>();
  let active = 0;
  let botActive = 0;
  const deny = (reply: FastifyReply, wait: number, code = "RATE_LIMITED"): never => {
    reply.header("retry-after", String(wait));
    throw new AppError(429, code, "Please wait before trying again.");
  };
  const release = (request: FastifyRequest) => {
    const state = requests.get(request);
    if (!state || state.released || !state.done || state.pending) return;
    state.released = true;
    active--; groups[state.group]--;
    if (state.isBotPublic) botActive--;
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
    const rawUrl = request.raw.url ?? request.url;
    if (hasUnsafeRequestPath(rawUrl) || hasSuspiciousEdgeProbe(rawUrl)) {
      throw new AppError(400, "INVALID_INPUT", "Invalid request path or query.");
    }
    const normPath = normalizePath(request.url);
    const verb = request.method.toUpperCase();
    const group = gatewayGroupFromNormalized(normPath, verb);
    const routeBodyLimit = bodyLimitForGroup(group);
    const length = request.headers["content-length"];
    if (length !== undefined && (!DIGITS_ONLY_RE.test(length) || Number(length) > routeBodyLimit))
      throw new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the route limit.");
    if (request.headers["content-encoding"] && request.headers["content-encoding"] !== "identity")
      throw new AppError(415, "INVALID_INPUT", "Compressed request bodies are not supported.");
    if ((verb === "GET" || verb === "HEAD") && isIpRateLimitExemptPath(normPath)) {
      return;
    }
    const policy = policies[group];
    const isBotPath = PUBLIC_BOT_THROTTLED_RE.test(normPath);
    const ua = typeof request.headers["user-agent"] === "string" ? request.headers["user-agent"].trim() : "";
    let isBotPublic =
      group !== "admin" &&
      isBotPath &&
      (BOT_USER_AGENT_RE.test(ua) || !ua);
    if (isBotPublic) {
      const rawBot = takeRateLimit("bot", `bot:${request.ip}`, botPolicy.ip);
      const botResult = rawBot instanceof Promise ? await rawBot : rawBot;
      if (request.raw.aborted || reply.raw.destroyed)
        throw new AppError(499, "CLIENT_DISCONNECTED", "The client disconnected.");
      if (!botResult.allowed && options?.verifySession && (await options.verifySession(request))) {
        if (request.raw.aborted || reply.raw.destroyed)
          throw new AppError(499, "CLIENT_DISCONNECTED", "The client disconnected.");
        isBotPublic = false;
      } else {
        applyRateLimitHeaders(reply, botResult);
        if (!botResult.allowed) deny(reply, botResult.retryAfterSeconds);
      }
    }
    if (!isBotPublic) {
      const rawIp = takeRateLimit(group, `ip:${group}:${request.ip}`, policy.ip);
      const ipResult = rawIp instanceof Promise ? await rawIp : rawIp;
      if (request.raw.aborted || reply.raw.destroyed)
        throw new AppError(499, "CLIENT_DISCONNECTED", "The client disconnected.");
      applyRateLimitHeaders(reply, ipResult);
      if (!ipResult.allowed) deny(reply, ipResult.retryAfterSeconds);
    }
    if (
      active >= 256 ||
      groups[group] >= policy.concurrent ||
      (isBotPublic && botActive >= botPolicy.concurrent) ||
      (ips.get(request.ip) ?? 0) >= 64
    )
      deny(reply, 1, "GATEWAY_BUSY");
    active++; groups[group]++;
    if (isBotPublic) botActive++;
    ips.set(request.ip, (ips.get(request.ip) ?? 0) + 1);
    requests.set(request, { group, isBotPublic, released: false, done: false, pending: 0 });
    request.raw.once("aborted", () => complete(request));
    reply.raw.once("close", () => complete(request));
  });
  app.addHook("preParsing", async (request, _reply, payload) => {
    if (
      (request.method === "GET" || request.method === "HEAD") &&
      request.headers["content-length"] === undefined &&
      request.headers["transfer-encoding"] === undefined
    ) {
      return payload;
    }
    const state = requests.get(request);
    const limit = state
      ? bodyLimitForGroup(state.group)
      : gatewayBodyLimit(request.url, request.method);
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
    async user(request: FastifyRequest, reply: FastifyReply, userId: string): Promise<void> {
      const state = requests.get(request);
      if (!state || state.released) return;
      const rawUser = takeRateLimit(state.group, `user:${state.group}:${userId}`, policies[state.group].user);
      const userResult = rawUser instanceof Promise ? await rawUser : rawUser;
      if (state.released) return;
      applyRateLimitHeaders(reply, userResult);
      if (!userResult.allowed) deny(reply, userResult.retryAfterSeconds);
      if ((users.get(userId) ?? 0) >= 24) deny(reply, 1, "GATEWAY_BUSY");
      state.user = userId;
      users.set(userId, (users.get(userId) ?? 0) + 1);
    },
  };
}
