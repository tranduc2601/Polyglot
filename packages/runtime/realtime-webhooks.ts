import { EventEmitter } from "node:events";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Database } from "./database.js";
import { enqueueJob } from "./queue-pubsub-cron.js";
import { resilientFetch } from "./resilience.js";
import { AppError } from "./security.js";
import { SECURITY_HEADERS } from "./security-headers.js";
import { assertSafeExternalUrl } from "./ssrf.js";

export interface RealtimeEvent {
  seq: number;
  channel: string;
  type: string;
  data: unknown;
  at: string;
}

export interface RealtimeClientState {
  id: string;
  userId: string;
  channel: string;
  queue: RealtimeEvent[];
  lastPongMs: number;
  closed: boolean;
  windowTimestamps: number[];
}

/**
 * Auth-scoped Realtime Hub supporting WebSocket backpressure/rate-limiting/heartbeats,
 * SSE (`text/event-stream`), and bounded Long-Polling fallbacks with clean cleanup.
 */
export function createRealtimeHub(
  options: {
    maxQueuePerClient?: number;
    maxMessagesPerWindow?: number;
    windowMs?: number;
    heartbeatTimeoutMs?: number;
    historyLimit?: number;
    now?: () => number;
  } = {},
) {
  const maxQueue = Math.max(4, options.maxQueuePerClient ?? 64);
  const maxPerWindow = Math.max(1, options.maxMessagesPerWindow ?? 20);
  const windowMs = Math.max(500, options.windowMs ?? 10_000);
  const heartbeatTimeoutMs = Math.max(1000, options.heartbeatTimeoutMs ?? 45_000);
  const historyLimit = Math.max(8, options.historyLimit ?? 100);
  const now = options.now ?? (() => performance.now());

  const clients = new Map<string, RealtimeClientState>();
  const channelHistory = new Map<string, RealtimeEvent[]>();
  const activeSseStreams = new Set<{
    raw: FastifyReply["raw"];
    hbTimer: ReturnType<typeof setInterval>;
    close: (shutdown?: boolean) => void;
  }>();
  const channelBus = new EventEmitter();
  channelBus.setMaxListeners(200);
  let nextSeq = 1;

  function connectClient(input: {
    id: string;
    userId: string;
    channel: string;
  }): RealtimeClientState {
    if (!input.userId?.trim() || !input.channel?.trim()) {
      throw new AppError(401, "UNAUTHENTICATED", "Authenticated user and channel required.");
    }
    const state: RealtimeClientState = {
      id: input.id,
      userId: input.userId,
      channel: input.channel,
      queue: [],
      lastPongMs: now(),
      closed: false,
      windowTimestamps: [],
    };
    clients.set(input.id, state);
    return state;
  }

  function disconnectClient(clientId: string): boolean {
    const client = clients.get(clientId);
    if (!client) return false;
    client.closed = true;
    client.queue.length = 0;
    clients.delete(clientId);
    return true;
  }

  function receiveMessage(clientId: string): void {
    const client = clients.get(clientId);
    if (!client || client.closed) {
      throw new AppError(400, "SOCKET_CLOSED", "Connection is closed.");
    }
    const ts = now();
    const cutoff = ts - windowMs;
    while (client.windowTimestamps.length > 0 && client.windowTimestamps[0]! < cutoff) {
      client.windowTimestamps.shift();
    }
    if (client.windowTimestamps.length >= maxPerWindow) {
      throw new AppError(429, "WS_RATE_LIMITED", "Message rate limit exceeded.", {
        retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
      });
    }
    client.windowTimestamps.push(ts);
  }

  function recordPong(clientId: string): void {
    const client = clients.get(clientId);
    if (client) client.lastPongMs = now();
  }

  function sweepStale(): string[] {
    const cutoff = now() - heartbeatTimeoutMs;
    const dropped: string[] = [];
    for (const [id, client] of clients) {
      if (client.lastPongMs < cutoff) {
        disconnectClient(id);
        dropped.push(id);
      }
    }
    return dropped;
  }

  function broadcast(channel: string, type: string, data: unknown): RealtimeEvent {
    const event: RealtimeEvent = {
      seq: nextSeq++,
      channel,
      type,
      data,
      at: new Date().toISOString(),
    };
    let hist = channelHistory.get(channel);
    if (!hist) {
      hist = [];
      channelHistory.set(channel, hist);
    }
    hist.push(event);
    if (hist.length > historyLimit) hist.shift();

    for (const [id, client] of [...clients.entries()]) {
      if (client.channel !== channel || client.closed) continue;
      if (client.queue.length >= maxQueue) {
        // Backpressure protection: disconnect overloaded slow consumer rather than exhausting heap
        disconnectClient(id);
        continue;
      }
      client.queue.push(event);
    }
    channelBus.emit(channel, event);
    return event;
  }

  function eventsSince(channel: string, afterSeq = 0): RealtimeEvent[] {
    return (channelHistory.get(channel) ?? []).filter((e) => e.seq > afterSeq);
  }

  async function waitForChannelEvents(
    channel: string,
    opts: { afterSeq?: number; timeoutMs?: number; signal?: AbortSignal } = {},
  ): Promise<RealtimeEvent[]> {
    const afterSeq = opts.afterSeq ?? 0;
    const immediate = eventsSince(channel, afterSeq);
    if (immediate.length > 0) return immediate;

    const timeoutMs = Math.max(20, Math.min(15_000, opts.timeoutMs ?? 1000));
    return new Promise((resolve) => {
      let settled = false;
      const cleanup = (events: RealtimeEvent[]) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        channelBus.off(channel, onEvent);
        opts.signal?.removeEventListener("abort", onAbort);
        resolve(events);
      };
      const onEvent = (ev: RealtimeEvent) => {
        if (ev.seq > afterSeq) cleanup([ev]);
      };
      const onAbort = () => cleanup([]);
      const timer = setTimeout(() => cleanup([]), timeoutMs);
      channelBus.on(channel, onEvent);
      opts.signal?.addEventListener("abort", onAbort, { once: true });
    });
  }

  function attachSseStream(
    request: FastifyRequest,
    reply: FastifyReply,
    opts: { channel: string; userId: string; afterSeq?: number; heartbeatMs?: number },
  ): void {
    reply.hijack();
    reply.raw.writeHead(200, {
      ...SECURITY_HEADERS,
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    });
    reply.raw.flushHeaders();

    const writeEvent = (ev: RealtimeEvent) => {
      if (reply.raw.destroyed || reply.raw.writableEnded) return;
      const safeType = String(ev.type).replace(/[\r\n]+/g, "");
      reply.raw.write(`id: ${ev.seq}\nevent: ${safeType}\ndata: ${JSON.stringify(ev.data)}\n\n`);
    };
    for (const backlog of eventsSince(opts.channel, opts.afterSeq ?? 0)) {
      writeEvent(backlog);
    }

    const hbMs = Math.max(500, opts.heartbeatMs ?? 15_000);
    const hbTimer = setInterval(() => {
      if (!reply.raw.destroyed && !reply.raw.writableEnded) {
        reply.raw.write(`: ping ${Date.now()}\n\n`);
      }
    }, hbMs);
    hbTimer.unref();

    const onEvent = (ev: RealtimeEvent) => writeEvent(ev);
    channelBus.on(opts.channel, onEvent);

    let closed = false;
    const onDisconnect = () => handle.close(false);
    const handle = {
      raw: reply.raw,
      hbTimer,
      close: (shutdown = false) => {
        if (closed) return;
        closed = true;
        activeSseStreams.delete(handle);
        clearInterval(hbTimer);
        channelBus.off(opts.channel, onEvent);
        request.raw.removeListener("close", onDisconnect);
        reply.raw.removeListener("close", onDisconnect);
        if (!reply.raw.destroyed && !reply.raw.writableEnded) {
          if (shutdown) {
            reply.raw.write("event: shutdown\ndata: {}\n\n");
          }
          reply.raw.end();
        }
      },
    };
    activeSseStreams.add(handle);
    request.raw.once("close", onDisconnect);
    reply.raw.once("close", onDisconnect);
  }

  function close(): void {
    for (const stream of [...activeSseStreams]) {
      stream.close(true);
    }
    activeSseStreams.clear();
    for (const id of [...clients.keys()]) disconnectClient(id);
    channelHistory.clear();
    channelBus.removeAllListeners();
  }

  return {
    connectClient,
    disconnectClient,
    receiveMessage,
    recordPong,
    sweepStale,
    broadcast,
    eventsSince,
    waitForChannelEvents,
    attachSseStream,
    clientCount: () => clients.size,
    getClient: (id: string) => clients.get(id),
    close,
  };
}

/** Signs webhook payload body + timestamp (`t=<unix>,v1=<hex>`) using HMAC-SHA256. */
export function signWebhookPayload(
  rawBody: string,
  secret: string,
  timestampSec = Math.floor(Date.now() / 1000),
): string {
  const sig = createHmac("sha256", secret)
    .update(`${timestampSec}.${rawBody}`)
    .digest("hex");
  return `t=${timestampSec},v1=${sig}`;
}

/**
 * Verifies HMAC-SHA256 webhook signature while rejecting replayed/stale or excessively
 * future-skewed timestamps (`maxSkewSeconds`, default 300s) against clock skew attacks.
 */
export function verifyWebhookSignature(
  rawBody: string,
  headerValue: string | undefined,
  secret: string,
  options: { nowSec?: number; maxSkewSeconds?: number } = {},
): boolean {
  if (!headerValue || !secret) return false;
  const maxSkew = Math.max(10, Math.min(3600, options.maxSkewSeconds ?? 300));
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);

  let timestamp: number | null = null;
  let signatureHex = "";
  for (const part of headerValue.split(",")) {
    const [k, v] = part.trim().split("=");
    if (k === "t" && v && /^\d+$/.test(v)) timestamp = Number(v);
    if (k === "v1" && v && /^[0-9a-f]{64}$/i.test(v)) signatureHex = v.toLowerCase();
  }
  if (timestamp === null || !signatureHex) return false;
  if (Math.abs(nowSec - timestamp) > maxSkew) return false;

  const expectedHex = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return timingSafeEqual(
    Buffer.from(signatureHex, "hex"),
    Buffer.from(expectedHex, "hex"),
  );
}

/** Dispatches a signed SSRF-protected webhook with resilient retries, persisting failures to `webhook_dlq`. */
export async function sendSignedWebhook(options: {
  url: string;
  payload: unknown;
  secret: string;
  db?: Database;
  allowedHosts?: ReadonlySet<string>;
  timeoutMs?: number;
  maxRetries?: number;
  fetcher?: typeof fetch;
}): Promise<{ delivered: boolean; status?: number; dlqJobId?: string }> {
  const parsed = await assertSafeExternalUrl(options.url, {
    allowedHosts: options.allowedHosts,
  });
  const body = JSON.stringify(options.payload);
  const sigHeader = signWebhookPayload(body, options.secret);

  try {
    const res = await resilientFetch(
      parsed,
      {
        method: "POST",
        redirect: "error",
        headers: {
          "content-type": "application/json",
          "x-polyglot-signature": sigHeader,
        },
        body,
      },
      {
        timeoutMs: options.timeoutMs ?? 4000,
        maxRetries: options.maxRetries ?? 2,
        idempotencyKey: sigHeader,
        fetcher: options.fetcher,
      },
    );
    if (res.ok) {
      return { delivered: true, status: res.status };
    }
    throw new Error(`Webhook returned HTTP ${res.status}`);
  } catch (err) {
    let dlqJobId: string | undefined;
    if (options.db) {
      dlqJobId = await enqueueJob(options.db, {
        queueName: "webhook_dlq",
        payload: {
          url: parsed.toString(),
          body: options.payload,
          error: err instanceof Error ? err.message : String(err),
        },
        maxAttempts: 5,
      });
    }
    return { delivered: false, ...(dlqJobId ? { dlqJobId } : {}) };
  }
}
