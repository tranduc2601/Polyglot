import { createHash } from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import { readSecretEnv } from "./secrets.js";

export interface RedisClient {
  cmd<T = unknown>(...args: (string | number | Buffer)[]): Promise<T>;
  eval<T = unknown>(script: string, keys: readonly string[], args: readonly (string | number)[]): Promise<T>;
  pipeline(commands: readonly (readonly (string | number | Buffer)[])[]): Promise<unknown[]>;
  duplicate(name?: string): RedisClient;
  subscribe(channels: readonly string[], onMessage: (channel: string, payload: string) => void): Promise<void>;
  unsubscribe(channels: readonly string[]): Promise<void>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

export interface RedisClientOptions {
  commandTimeoutMs?: number;
  connectTimeoutMs?: number;
}

interface ParsedRedisUrl {
  host: string;
  port: number;
  useTls: boolean;
  username?: string;
  password?: string;
  db: number;
}

interface PendingCommand {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer?: NodeJS.Timeout;
}

class RespReplyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RedisError";
  }
}

const EMPTY_BUFFER = Buffer.alloc(0);
const CRLF = Buffer.from("\r\n");

function parseRedisUrl(rawUrl: string): ParsedRedisUrl {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid REDIS_URL format.");
  }
  if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
    throw new Error(`Unsupported Redis protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname || "127.0.0.1";
  const port = parsed.port ? Number(parsed.port) : 6379;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid Redis port: ${parsed.port}`);
  }
  const pathDb = parsed.pathname.replace(/^\/+/, "");
  const db = pathDb ? Number(pathDb) : 0;
  if (!Number.isInteger(db) || db < 0) {
    throw new Error(`Invalid Redis database index: ${parsed.pathname}`);
  }
  return {
    host,
    port,
    useTls: parsed.protocol === "rediss:",
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    db,
  };
}

function encodeCommand(args: readonly (string | number | Buffer)[]): Buffer {
  const parts: Buffer[] = [Buffer.from(`*${args.length}\r\n`, "utf8")];
  for (const arg of args) {
    const buf = Buffer.isBuffer(arg) ? arg : Buffer.from(String(arg), "utf8");
    parts.push(Buffer.from(`$${buf.byteLength}\r\n`, "utf8"), buf, CRLF);
  }
  return Buffer.concat(parts);
}

function findCrlf(buf: Buffer, start: number): number {
  for (let i = start; i < buf.length - 1; i++) {
    if (buf[i] === 13 && buf[i + 1] === 10) return i;
  }
  return -1;
}

function parseRespValue(buf: Buffer, offset: number): { value: unknown; nextOffset: number } | null {
  if (offset >= buf.length) return null;
  const prefix = buf[offset];
  const lineEnd = findCrlf(buf, offset + 1);
  if (lineEnd === -1) return null;
  const line = buf.subarray(offset + 1, lineEnd).toString("utf8");
  const afterLine = lineEnd + 2;

  if (prefix === 43) return { value: line, nextOffset: afterLine };
  if (prefix === 45) return { value: new RespReplyError(line), nextOffset: afterLine };
  if (prefix === 58) return { value: Number(line), nextOffset: afterLine };
  if (prefix === 36) {
    const byteLen = Number(line);
    if (byteLen === -1) return { value: null, nextOffset: afterLine };
    const end = afterLine + byteLen;
    if (end + 2 > buf.length) return null;
    return { value: buf.subarray(afterLine, end).toString("utf8"), nextOffset: end + 2 };
  }
  if (prefix === 42) {
    const count = Number(line);
    if (count === -1) return { value: null, nextOffset: afterLine };
    const items: unknown[] = [];
    let cursor = afterLine;
    for (let i = 0; i < count; i++) {
      const parsed = parseRespValue(buf, cursor);
      if (!parsed) return null;
      items.push(parsed.value);
      cursor = parsed.nextOffset;
    }
    return { value: items, nextOffset: cursor };
  }
  throw new Error(`Unexpected RESP2 prefix byte: ${String(prefix)}`);
}

class MinimalRedisClient implements RedisClient {
  private readonly config: ParsedRedisUrl;
  private readonly commandTimeoutMs: number;
  private readonly connectTimeoutMs: number;
  private readonly scriptShas = new Map<string, string>();
  private readonly subscriptions = new Map<string, Set<(channel: string, payload: string) => void>>();
  private socket: net.Socket | tls.TLSSocket | null = null;
  private connecting: Promise<void> | null = null;
  private buffer: Buffer = EMPTY_BUFFER;
  private queue: PendingCommand[] = [];
  private inPubSub = false;
  private closed = false;

  constructor(
    private readonly url: string,
    private readonly name = "redis",
    private readonly options: RedisClientOptions = {},
  ) {
    this.config = parseRedisUrl(url);
    this.commandTimeoutMs = options.commandTimeoutMs ?? 5000;
    this.connectTimeoutMs = options.connectTimeoutMs ?? 5000;
  }

  private ensureConnected(): Promise<void> {
    if (this.closed) return Promise.reject(new Error(`Redis client (${this.name}) is closed.`));
    if (this.socket && !this.socket.destroyed && !this.connecting) return Promise.resolve();
    if (this.connecting) return this.connecting;
    const p = this.openSocket().finally(() => {
      if (this.connecting === p) this.connecting = null;
    });
    this.connecting = p;
    return p;
  }

  private async openSocket(): Promise<void> {
    const { host, port, useTls, username, password, db } = this.config;
    const sock = useTls
      ? tls.connect({ host, port, servername: host })
      : net.createConnection({ host, port });
    sock.setNoDelay(true);
    this.socket = sock;
    this.buffer = EMPTY_BUFFER;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = (err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sock.off("connect", onConnect);
        sock.off("secureConnect", onConnect);
        sock.off("error", onError);
        if (err) {
          sock.destroy();
          if (this.socket === sock) this.socket = null;
          reject(err);
        } else {
          resolve();
        }
      };
      const onConnect = () => done();
      const onError = (err: Error) => done(err);
      const timer = setTimeout(
        () => done(new Error(`Redis connect timeout after ${this.connectTimeoutMs}ms.`)),
        this.connectTimeoutMs,
      );
      sock.once(useTls ? "secureConnect" : "connect", onConnect);
      sock.once("error", onError);
    });

    sock.on("data", (chunk: Buffer) => this.handleData(chunk));
    sock.on("error", (err: Error) => this.resetSocket(err));
    sock.on("close", () => this.resetSocket(new Error("Redis connection closed.")));

    try {
      if (password !== undefined) {
        await this.enqueueRaw(username ? ["AUTH", username, password] : ["AUTH", password]);
      }
      if (db > 0) await this.enqueueRaw(["SELECT", String(db)]);
    } catch (err) {
      this.resetSocket(err instanceof Error ? err : new Error(String(err)));
      throw err;
    }
  }

  private resetSocket(err: Error): void {
    const sock = this.socket;
    this.socket = null;
    this.buffer = EMPTY_BUFFER;
    this.inPubSub = false;
    if (sock) {
      sock.removeAllListeners();
      if (!sock.destroyed) sock.destroy();
    }
    const pending = this.queue;
    this.queue = [];
    for (const item of pending) {
      if (item.timer) clearTimeout(item.timer);
      item.reject(err);
    }
  }

  private handleData(chunk: Buffer): void {
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);
    let offset = 0;
    try {
      while (offset < this.buffer.length) {
        const parsed = parseRespValue(this.buffer, offset);
        if (!parsed) break;
        offset = parsed.nextOffset;
        this.dispatchFrame(parsed.value);
      }
    } catch (err) {
      this.resetSocket(err instanceof Error ? err : new Error(String(err)));
      return;
    }
    this.buffer =
      offset >= this.buffer.length
        ? EMPTY_BUFFER
        : offset > 0
          ? Buffer.from(this.buffer.subarray(offset))
          : this.buffer;
  }

  private dispatchFrame(frame: unknown): void {
    if (this.inPubSub && Array.isArray(frame) && frame[0] === "message") {
      const channel = String(frame[1] ?? "");
      const payload = String(frame[2] ?? "");
      const listeners = this.subscriptions.get(channel);
      if (listeners) for (const fn of listeners) fn(channel, payload);
      return;
    }
    const waiter = this.queue.shift();
    if (!waiter) return;
    if (waiter.timer) clearTimeout(waiter.timer);
    if (frame instanceof RespReplyError) waiter.reject(frame);
    else waiter.resolve(frame);
  }

  private enqueueRaw(args: readonly (string | number | Buffer)[]): Promise<unknown> {
    return this.enqueueMany([args], 1).then((res) => res[0]);
  }

  private enqueueMany(
    commands: readonly (readonly (string | number | Buffer)[])[],
    expectedReplies: number,
  ): Promise<unknown[]> {
    const sock = this.socket;
    if (!sock || sock.destroyed) return Promise.reject(new Error("Redis socket is not connected."));
    const promises: Promise<unknown>[] = [];
    for (let i = 0; i < expectedReplies; i++) {
      promises.push(
        new Promise<unknown>((resolve, reject) => {
          const entry: PendingCommand = { resolve, reject };
          if (this.commandTimeoutMs > 0) {
            entry.timer = setTimeout(
              () => this.resetSocket(new Error(`Redis command timeout after ${this.commandTimeoutMs}ms.`)),
              this.commandTimeoutMs,
            );
          }
          this.queue.push(entry);
        }),
      );
    }
    sock.write(Buffer.concat(commands.map((cmd) => encodeCommand(cmd))));
    return Promise.all(promises);
  }

  async cmd<T = unknown>(...args: (string | number | Buffer)[]): Promise<T> {
    if (this.inPubSub) throw new Error("Cannot run commands on a Pub/Sub subscribed client.");
    await this.ensureConnected();
    return (await this.enqueueRaw(args)) as T;
  }

  async eval<T = unknown>(
    script: string,
    keys: readonly string[],
    args: readonly (string | number)[],
  ): Promise<T> {
    let sha = this.scriptShas.get(script);
    if (!sha) {
      sha = createHash("sha1").update(script, "utf8").digest("hex");
      this.scriptShas.set(script, sha);
    }
    try {
      return await this.cmd<T>("EVALSHA", sha, keys.length, ...keys, ...args);
    } catch (err) {
      if (err instanceof Error && err.message.includes("NOSCRIPT")) {
        return await this.cmd<T>("EVAL", script, keys.length, ...keys, ...args);
      }
      throw err;
    }
  }

  async pipeline(commands: readonly (readonly (string | number | Buffer)[])[]): Promise<unknown[]> {
    if (commands.length === 0) return [];
    if (this.inPubSub) throw new Error("Cannot run pipeline on a Pub/Sub subscribed client.");
    await this.ensureConnected();
    return this.enqueueMany(commands, commands.length);
  }

  duplicate(name?: string): RedisClient {
    return new MinimalRedisClient(this.url, name ?? this.name, this.options);
  }

  async subscribe(
    channels: readonly string[],
    onMessage: (channel: string, payload: string) => void,
  ): Promise<void> {
    if (channels.length === 0) return;
    await this.ensureConnected();
    for (const ch of channels) {
      let set = this.subscriptions.get(ch);
      if (!set) {
        set = new Set();
        this.subscriptions.set(ch, set);
      }
      set.add(onMessage);
    }
    this.inPubSub = true;
    await this.enqueueMany([["SUBSCRIBE", ...channels]], channels.length);
  }

  async unsubscribe(channels: readonly string[]): Promise<void> {
    if (channels.length === 0) return;
    for (const ch of channels) this.subscriptions.delete(ch);
    if (!this.socket || this.socket.destroyed) {
      if (this.subscriptions.size === 0) this.inPubSub = false;
      return;
    }
    await this.enqueueMany([["UNSUBSCRIBE", ...channels]], channels.length);
    if (this.subscriptions.size === 0) this.inPubSub = false;
  }

  async ping(): Promise<boolean> {
    try {
      return (await this.cmd<string>("PING")) === "PONG";
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    this.closed = true;
    this.subscriptions.clear();
    this.resetSocket(new Error(`Redis client (${this.name}) closed.`));
  }
}

export function createRedisClient(url: string, name?: string, options?: RedisClientOptions): RedisClient {
  return new MinimalRedisClient(url, name, options);
}

export function createRedisClientFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  name?: string,
): RedisClient | null {
  const url = readSecretEnv("REDIS_URL", { env });
  return url ? createRedisClient(url, name) : null;
}
