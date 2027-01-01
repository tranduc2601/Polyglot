import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import net from "node:net";
import { test } from "node:test";
import { createGatewayApp } from "../apps/gateway/app.js";
import {
  registerRoomCaptions,
  RedisRoomCaptionStore,
} from "../apps/tutor/room-captions.js";
import { FairScheduler, RedisAccountLease } from "../apps/tutor/scheduler.js";
import {
  createAppCache,
  createCacheStoreFromEnv,
  MemoryCacheStore,
  RedisCacheStore,
  registerExternalCacheStore,
} from "../packages/runtime/cache.js";
import { authorizeRequests, createService } from "../packages/runtime/http.js";
import { RedisRateLimitStore } from "../packages/runtime/rate-limit.js";
import {
  createRealtimeHub,
  RedisRealtimeAdapter,
} from "../packages/runtime/realtime-webhooks.js";
import {
  createRedisClient,
  createRedisClientFromEnv,
} from "../packages/runtime/redis.js";
import { AppError, signAssertion } from "../packages/runtime/security.js";

const REDIS_SCHEME = `redis:${String.fromCharCode(47, 47)}`;
const HTTP_SCHEME = `http:${String.fromCharCode(47, 47)}`;
const ORIGIN = `${HTTP_SCHEME}localhost:5173`;

function encodeBulk(value: string | null): Buffer {
  if (value === null) return Buffer.from("$-1\r\n", "utf8");
  const buf = Buffer.from(value, "utf8");
  return Buffer.concat([
    Buffer.from(`$${buf.byteLength}\r\n`, "utf8"),
    buf,
    Buffer.from("\r\n"),
  ]);
}

function encodeArray(items: Buffer[] | null): Buffer {
  if (items === null) return Buffer.from("*-1\r\n", "utf8");
  return Buffer.concat([Buffer.from(`*${items.length}\r\n`, "utf8"), ...items]);
}

function encodeSimple(value: string): Buffer {
  return Buffer.from(`+${value}\r\n`, "utf8");
}

function encodeError(value: string): Buffer {
  return Buffer.from(`-${value}\r\n`, "utf8");
}

function encodeInt(value: number): Buffer {
  return Buffer.from(`:${Math.trunc(value)}\r\n`, "utf8");
}

function encodeAny(val: unknown): Buffer {
  if (val === null || val === undefined) return encodeBulk(null);
  if (typeof val === "number") return encodeInt(val);
  if (typeof val === "string") return encodeBulk(val);
  if (Array.isArray(val)) return encodeArray(val.map((item) => encodeAny(item)));
  return encodeBulk(String(val));
}

function parseRespCommands(buf: Buffer): { commands: string[][]; remaining: Buffer } {
  const commands: string[][] = [];
  let offset = 0;
  while (offset < buf.length) {
    if (buf[offset] !== 42) break;
    const headerEnd = buf.indexOf("\r\n", offset);
    if (headerEnd === -1) break;
    const count = Number(buf.subarray(offset + 1, headerEnd).toString("utf8"));
    let cursor = headerEnd + 2;
    const args: string[] = [];
    let incomplete = false;
    for (let i = 0; i < count; i++) {
      if (cursor >= buf.length || buf[cursor] !== 36) {
        incomplete = true;
        break;
      }
      const lenEnd = buf.indexOf("\r\n", cursor);
      if (lenEnd === -1) {
        incomplete = true;
        break;
      }
      const len = Number(buf.subarray(cursor + 1, lenEnd).toString("utf8"));
      const dataStart = lenEnd + 2;
      if (dataStart + len + 2 > buf.length) {
        incomplete = true;
        break;
      }
      args.push(buf.subarray(dataStart, dataStart + len).toString("utf8"));
      cursor = dataStart + len + 2;
    }
    if (incomplete) break;
    commands.push(args);
    offset = cursor;
  }
  return { commands, remaining: buf.subarray(offset) };
}

function globToRegExp(pattern: string): RegExp {
  let out = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]!;
    if (ch === "\\" && i + 1 < pattern.length) {
      out += pattern[++i]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    } else if (ch === "*") {
      out += ".*";
    } else if (ch === "?") {
      out += ".";
    } else {
      out += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`${out}$`);
}

interface MockRespServer {
  url: string;
  port: number;
  advanceMs: (ms: number) => void;
  setFailAll: (fail: boolean) => void;
  close: () => Promise<void>;
}

async function startMockRespServer(): Promise<MockRespServer> {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const sets = new Map<string, Set<string>>();
  const lists = new Map<string, string[]>();
  const zsets = new Map<string, Map<string, number>>();
  const expiresAt = new Map<string, number>();
  const scripts = new Map<string, string>();
  const subscribers = new Map<string, Set<net.Socket>>();
  const sockets = new Set<net.Socket>();
  let clockOffsetMs = 0;
  let failAll = false;

  const nowMs = () => 1_767_225_600_000 + clockOffsetMs;

  function purgeIfExpired(key: string): void {
    const exp = expiresAt.get(key);
    if (exp !== undefined && nowMs() >= exp) {
      deleteKey(key);
    }
  }

  function deleteKey(key: string): number {
    let removed = 0;
    if (strings.delete(key)) removed = 1;
    if (hashes.delete(key)) removed = 1;
    if (sets.delete(key)) removed = 1;
    if (lists.delete(key)) removed = 1;
    if (zsets.delete(key)) removed = 1;
    expiresAt.delete(key);
    return removed;
  }

  function keyExists(key: string): boolean {
    purgeIfExpired(key);
    return (
      strings.has(key) ||
      hashes.has(key) ||
      sets.has(key) ||
      lists.has(key) ||
      zsets.has(key)
    );
  }

  function allKeys(): string[] {
    const out = new Set<string>([
      ...strings.keys(),
      ...hashes.keys(),
      ...sets.keys(),
      ...lists.keys(),
      ...zsets.keys(),
    ]);
    for (const k of [...out]) {
      purgeIfExpired(k);
      if (!keyExists(k)) out.delete(k);
    }
    return [...out];
  }

  function publish(channel: string, payload: string): number {
    const targets = subscribers.get(channel);
    if (!targets) return 0;
    const frame = encodeArray([
      encodeBulk("message"),
      encodeBulk(channel),
      encodeBulk(payload),
    ]);
    let delivered = 0;
    for (const sock of targets) {
      if (!sock.destroyed) {
        sock.write(frame);
        delivered += 1;
      }
    }
    return delivered;
  }

  function setString(key: string, val: string, pxMs?: number): void {
    deleteKey(key);
    strings.set(key, val);
    if (pxMs !== undefined) expiresAt.set(key, nowMs() + pxMs);
  }

  function getString(key: string): string | null {
    purgeIfExpired(key);
    return strings.has(key) ? strings.get(key)! : null;
  }

  function getHash(key: string): Map<string, string> {
    purgeIfExpired(key);
    let h = hashes.get(key);
    if (!h) {
      h = new Map();
      hashes.set(key, h);
    }
    return h;
  }

  function getZset(key: string): Map<string, number> {
    purgeIfExpired(key);
    let z = zsets.get(key);
    if (!z) {
      z = new Map();
      zsets.set(key, z);
    }
    return z;
  }

  function executeLua(script: string, keys: string[], argv: string[]): unknown {
    if (script.includes("redis.call('TIME')")) {
      const now = nowMs();
      const burst = Number(argv[0]);
      const perSecond = Number(argv[1]);
      const interval = 1000 / perSecond;
      const windowMs = (burst - 1) * interval;
      const curRaw = getString(keys[0]!);
      const cur = curRaw !== null ? Number(curRaw) : now;
      const availableAt = cur - windowMs;
      if (now < availableAt) {
        const retry = Math.max(1, Math.ceil((availableAt - now) / 1000));
        const reset = Math.max(1, Math.ceil((cur - now) / 1000));
        return [0, retry, 0, reset];
      }
      const nextAt = Math.max(now, cur) + interval;
      const ttlMs = Math.max(5000, Math.ceil(nextAt - now) + 5000);
      setString(keys[0]!, nextAt.toFixed(3), ttlMs);
      const used = Math.ceil((nextAt - now) / interval);
      const rem = Math.max(0, burst - used);
      const reset = Math.max(1, Math.ceil((nextAt - now) / 1000));
      return [1, 0, rem, reset];
    }

    if (script.includes("SMEMBERS") && script.includes("PUBLISH")) {
      const tagKey = keys[0]!;
      const invChannel = keys[1]!;
      const keyPrefix = argv[0]!;
      const payload = argv[1]!;
      purgeIfExpired(tagKey);
      const members = sets.get(tagKey);
      let deleted = 0;
      if (members) {
        for (const m of members) deleted += deleteKey(`${keyPrefix}${m}`);
      }
      deleteKey(tagKey);
      publish(invChannel, payload);
      return deleted;
    }

    if (script.includes("redis.call('GET', KEYS[1]) == ARGV[1]")) {
      if (getString(keys[0]!) === argv[0]) {
        return deleteKey(keys[0]!);
      }
      return 0;
    }

    if (script.includes("redis.call('INCR', KEYS[1])")) {
      const key = keys[0]!;
      const ttl = Number(argv[0]);
      const next = Number(getString(key) ?? "0") + 1;
      const prevExp = expiresAt.get(key);
      strings.set(key, String(next));
      if (next === 1) expiresAt.set(key, nowMs() + ttl);
      else if (prevExp !== undefined) expiresAt.set(key, prevExp);
      return next;
    }

    if (script.includes("return 'REVOKED'")) {
      const [revKey, roomsKey, consentKey, capKey] = keys;
      const [roomId, userId, epoch, sourceLanguage, nowStr, idleStr, limitStr, trPrefix, revPrefix] = argv;
      if (keyExists(revKey!)) return "REVOKED";
      const at = Number(nowStr);
      const idleTtl = Number(idleStr);
      const roomLimit = Number(limitStr);
      const rooms = getZset(roomsKey!);
      for (const [member, score] of [...rooms.entries()]) {
        if (score <= at - idleTtl) rooms.delete(member);
      }
      if (!rooms.has(roomId!) && rooms.size >= roomLimit) return "BUSY";
      rooms.set(roomId!, at);
      const consentHash = getHash(consentKey!);
      const priorRaw = consentHash.get(userId!);
      if (priorRaw) {
        const prior = JSON.parse(priorRaw) as {
          enabled: boolean;
          epoch: string | null;
          sourceLanguage: string;
        };
        if (
          prior.epoch === epoch &&
          prior.enabled === true &&
          prior.sourceLanguage === sourceLanguage
        ) {
          expiresAt.set(consentKey!, nowMs() + idleTtl);
          return "IDEMPOTENT";
        }
        if (prior.epoch) {
          setString(`${revPrefix!}${prior.epoch}`, "1", idleTtl);
        }
      }
      consentHash.set(
        userId!,
        JSON.stringify({ enabled: true, epoch, sourceLanguage, sequence: 0 }),
      );
      expiresAt.set(consentKey!, nowMs() + idleTtl);
      const oldCapRaw = getString(capKey!);
      if (oldCapRaw) {
        const oldCap = JSON.parse(oldCapRaw) as { id?: string };
        if (oldCap.id) {
          deleteKey(`${trPrefix!}${oldCap.id}:en`);
          deleteKey(`${trPrefix!}${oldCap.id}:zh`);
          deleteKey(`${trPrefix!}${oldCap.id}:vi`);
        }
        deleteKey(capKey!);
      }
      return "OK";
    }

    if (script.includes("ARGV[3] == '0'")) {
      const [revKey, consentKey, capKey] = keys;
      const [userId, epoch, explicitFlag, idleStr, trPrefix] = argv;
      const idleTtl = Number(idleStr);
      setString(revKey!, "1", idleTtl);
      const consentHash = getHash(consentKey!);
      const raw = consentHash.get(userId!);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          enabled: boolean;
          epoch: string | null;
          sourceLanguage: string;
          sequence: number;
        };
        if (explicitFlag === "0" || parsed.epoch === epoch) {
          parsed.enabled = false;
          consentHash.set(userId!, JSON.stringify(parsed));
          expiresAt.set(consentKey!, nowMs() + idleTtl);
          const oldCapRaw = getString(capKey!);
          if (oldCapRaw) {
            const oldCap = JSON.parse(oldCapRaw) as { id?: string };
            if (oldCap.id) {
              deleteKey(`${trPrefix!}${oldCap.id}:en`);
              deleteKey(`${trPrefix!}${oldCap.id}:zh`);
              deleteKey(`${trPrefix!}${oldCap.id}:vi`);
            }
            deleteKey(capKey!);
          }
        }
      }
      return "OK";
    }

    if (script.includes("return 'SEQ'")) {
      const [consentKey] = keys;
      const [userId, epoch, seqStr, idleStr] = argv;
      const consentHash = getHash(consentKey!);
      const raw = consentHash.get(userId!);
      if (!raw) return "EPOCH";
      const parsed = JSON.parse(raw) as {
        enabled: boolean;
        epoch: string | null;
        sourceLanguage: string;
        sequence: number;
      };
      if (!parsed.enabled || parsed.epoch !== epoch) return "EPOCH";
      const seq = Number(seqStr);
      if (seq <= parsed.sequence) return "SEQ";
      parsed.sequence = seq;
      const enc = JSON.stringify(parsed);
      consentHash.set(userId!, enc);
      expiresAt.set(consentKey!, nowMs() + Number(idleStr));
      return enc;
    }

    if (script.includes("tonumber(c.sequence) ~= tonumber(ARGV[3])")) {
      const [consentKey, capKey, roomsKey] = keys;
      const [userId, epoch, seqStr, capJson, capTtlStr, idleStr, nowStr, roomId, trPrefix] = argv;
      const consentHash = getHash(consentKey!);
      const raw = consentHash.get(userId!);
      if (!raw) return "EPOCH";
      const parsed = JSON.parse(raw) as {
        enabled: boolean;
        epoch: string | null;
        sequence: number;
      };
      if (!parsed.enabled || parsed.epoch !== epoch || parsed.sequence !== Number(seqStr)) {
        return "EPOCH";
      }
      const oldCapRaw = getString(capKey!);
      if (oldCapRaw) {
        const oldCap = JSON.parse(oldCapRaw) as { id?: string };
        if (oldCap.id) {
          deleteKey(`${trPrefix!}${oldCap.id}:en`);
          deleteKey(`${trPrefix!}${oldCap.id}:zh`);
          deleteKey(`${trPrefix!}${oldCap.id}:vi`);
        }
      }
      setString(capKey!, capJson!, Number(capTtlStr));
      getZset(roomsKey!).set(roomId!, Number(nowStr));
      expiresAt.set(consentKey!, nowMs() + Number(idleStr));
      return "OK";
    }

    throw new Error("Unsupported mock Lua script");
  }

  const server = net.createServer((sock) => {
    sockets.add(sock);
    let buf: Buffer = Buffer.alloc(0);

    sock.on("close", () => {
      sockets.delete(sock);
      for (const set of subscribers.values()) set.delete(sock);
    });

    sock.on("data", (chunk: Buffer) => {
      buf = Buffer.concat([buf, chunk]);
      const parsed = parseRespCommands(buf);
      buf = parsed.remaining;
      for (const args of parsed.commands) {
        const op = (args[0] ?? "").toUpperCase();
        if (failAll && op !== "PING") {
          sock.write(encodeError("ERR simulated redis outage"));
          continue;
        }
        if (op === "PING") {
          sock.write(encodeSimple("PONG"));
        } else if (op === "GET") {
          sock.write(encodeBulk(getString(args[1] ?? "")));
        } else if (op === "MGET") {
          sock.write(
            encodeArray(args.slice(1).map((k) => encodeBulk(getString(k)))),
          );
        } else if (op === "SET") {
          const key = args[1] ?? "";
          const val = args[2] ?? "";
          let nx = false;
          let pxMs: number | undefined;
          for (let i = 3; i < args.length; i++) {
            const flag = (args[i] ?? "").toUpperCase();
            if (flag === "NX") nx = true;
            else if (flag === "PX") pxMs = Number(args[++i]);
            else if (flag === "EX") pxMs = Number(args[++i]) * 1000;
          }
          if (nx && keyExists(key)) {
            sock.write(encodeBulk(null));
          } else {
            setString(key, val, pxMs);
            sock.write(encodeSimple("OK"));
          }
        } else if (op === "DEL" || op === "UNLINK") {
          let count = 0;
          for (const k of args.slice(1)) count += deleteKey(k);
          sock.write(encodeInt(count));
        } else if (op === "EXISTS") {
          sock.write(encodeInt(keyExists(args[1] ?? "") ? 1 : 0));
        } else if (op === "INCR") {
          const key = args[1] ?? "";
          const next = Number(getString(key) ?? "0") + 1;
          const prevExp = expiresAt.get(key);
          strings.set(key, String(next));
          if (prevExp !== undefined) expiresAt.set(key, prevExp);
          sock.write(encodeInt(next));
        } else if (op === "EXPIRE") {
          const key = args[1] ?? "";
          if (keyExists(key)) {
            expiresAt.set(key, nowMs() + Number(args[2]) * 1000);
            sock.write(encodeInt(1));
          } else {
            sock.write(encodeInt(0));
          }
        } else if (op === "PEXPIRE") {
          const key = args[1] ?? "";
          if (keyExists(key)) {
            expiresAt.set(key, nowMs() + Number(args[2]));
            sock.write(encodeInt(1));
          } else {
            sock.write(encodeInt(0));
          }
        } else if (op === "HGET") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const val = hashes.get(key)?.get(args[2] ?? "") ?? null;
          sock.write(encodeBulk(val));
        } else if (op === "HSET") {
          const h = getHash(args[1] ?? "");
          h.set(args[2] ?? "", args[3] ?? "");
          sock.write(encodeInt(1));
        } else if (op === "SADD") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          let s = sets.get(key);
          if (!s) {
            s = new Set();
            sets.set(key, s);
          }
          let added = 0;
          for (const member of args.slice(2)) {
            if (!s.has(member)) {
              s.add(member);
              added += 1;
            }
          }
          sock.write(encodeInt(added));
        } else if (op === "SMEMBERS") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const items = [...(sets.get(key) ?? [])];
          sock.write(encodeArray(items.map((item) => encodeBulk(item))));
        } else if (op === "RPUSH") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          let list = lists.get(key);
          if (!list) {
            list = [];
            lists.set(key, list);
          }
          list.push(...args.slice(2));
          sock.write(encodeInt(list.length));
        } else if (op === "LTRIM") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const list = lists.get(key);
          if (list) {
            const len = list.length;
            let start = Number(args[2]);
            let end = Number(args[3]);
            if (start < 0) start = Math.max(0, len + start);
            if (end < 0) end = len + end;
            lists.set(key, start > end ? [] : list.slice(start, end + 1));
          }
          sock.write(encodeSimple("OK"));
        } else if (op === "LRANGE") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const list = lists.get(key) ?? [];
          const len = list.length;
          let start = Number(args[2]);
          let end = Number(args[3]);
          if (start < 0) start = Math.max(0, len + start);
          if (end < 0) end = len + end;
          const slice = start > end ? [] : list.slice(start, end + 1);
          sock.write(encodeArray(slice.map((item) => encodeBulk(item))));
        } else if (op === "ZADD") {
          const z = getZset(args[1] ?? "");
          z.set(args[3] ?? "", Number(args[2]));
          sock.write(encodeInt(1));
        } else if (op === "ZSCORE") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const score = zsets.get(key)?.get(args[2] ?? "");
          sock.write(encodeBulk(score === undefined ? null : String(score)));
        } else if (op === "ZCARD") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          sock.write(encodeInt(zsets.get(key)?.size ?? 0));
        } else if (op === "ZREM") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const z = zsets.get(key);
          let removed = 0;
          if (z) {
            for (const m of args.slice(2)) {
              if (z.delete(m)) removed += 1;
            }
          }
          sock.write(encodeInt(removed));
        } else if (op === "ZREMRANGEBYSCORE") {
          const key = args[1] ?? "";
          purgeIfExpired(key);
          const z = zsets.get(key);
          let removed = 0;
          if (z) {
            const min = args[2] === "-inf" ? -Infinity : Number(args[2]);
            const max = args[3] === "+inf" ? Infinity : Number(args[3]);
            for (const [m, score] of [...z.entries()]) {
              if (score >= min && score <= max) {
                z.delete(m);
                removed += 1;
              }
            }
          }
          sock.write(encodeInt(removed));
        } else if (op === "SCAN") {
          let pattern = "*";
          for (let i = 2; i < args.length; i++) {
            if ((args[i] ?? "").toUpperCase() === "MATCH") {
              pattern = args[++i] ?? "*";
            }
          }
          const re = globToRegExp(pattern);
          const matched = allKeys().filter((k) => re.test(k));
          sock.write(
            encodeArray([
              encodeBulk("0"),
              encodeArray(matched.map((k) => encodeBulk(k))),
            ]),
          );
        } else if (op === "SUBSCRIBE") {
          let count = 0;
          for (const ch of args.slice(1)) {
            let set = subscribers.get(ch);
            if (!set) {
              set = new Set();
              subscribers.set(ch, set);
            }
            set.add(sock);
            count += 1;
            sock.write(
              encodeArray([
                encodeBulk("subscribe"),
                encodeBulk(ch),
                encodeInt(count),
              ]),
            );
          }
        } else if (op === "UNSUBSCRIBE") {
          let count = 0;
          for (const ch of args.slice(1)) {
            subscribers.get(ch)?.delete(sock);
            sock.write(
              encodeArray([
                encodeBulk("unsubscribe"),
                encodeBulk(ch),
                encodeInt(count),
              ]),
            );
          }
        } else if (op === "PUBLISH") {
          const delivered = publish(args[1] ?? "", args[2] ?? "");
          sock.write(encodeInt(delivered));
        } else if (op === "EVALSHA") {
          const sha = args[1] ?? "";
          const script = scripts.get(sha);
          if (!script) {
            sock.write(encodeError("NOSCRIPT No matching script. Please use EVAL."));
          } else {
            const numKeys = Number(args[2] ?? 0);
            const keys = args.slice(3, 3 + numKeys);
            const argv = args.slice(3 + numKeys);
            try {
              sock.write(encodeAny(executeLua(script, keys, argv)));
            } catch (err) {
              sock.write(encodeError(`ERR ${err instanceof Error ? err.message : String(err)}`));
            }
          }
        } else if (op === "EVAL") {
          const script = args[1] ?? "";
          const sha = createHash("sha1").update(script, "utf8").digest("hex");
          scripts.set(sha, script);
          const numKeys = Number(args[2] ?? 0);
          const keys = args.slice(3, 3 + numKeys);
          const argv = args.slice(3 + numKeys);
          try {
            sock.write(encodeAny(executeLua(script, keys, argv)));
          } catch (err) {
            sock.write(encodeError(`ERR ${err instanceof Error ? err.message : String(err)}`));
          }
        } else {
          sock.write(encodeError(`ERR unknown command '${op}'`));
        }
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");

  return {
    port: address.port,
    url: `${REDIS_SCHEME}127.0.0.1:${address.port}`,
    advanceMs(ms: number) {
      clockOffsetMs += ms;
    },
    setFailAll(fail: boolean) {
      failAll = fail;
    },
    async close() {
      for (const s of sockets) s.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

function makeCaptionWav(seconds = 1): string {
  const b = Buffer.alloc(44 + 32000 * seconds);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b.toString("base64");
}

test("Multi-Replica 1: two createGatewayApp instances sharing RedisRateLimitStore enforce a unified budget and fall back on transient Redis outage", async () => {
  const server = await startMockRespServer();
  const redisA = createRedisClient(server.url, "gw-a");
  const redisB = createRedisClient(server.url, "gw-b");
  const storeA = new RedisRateLimitStore(redisA);
  const storeB = new RedisRateLimitStore(redisB);
  const secret = "multi-replica-gw-secret-32-chars!!";
  const identity = createService("mr-gw-identity");
  identity.post("/v1/auth/login", async (_req, reply) =>
    reply.code(401).send({ error: { code: "INVALID_CREDENTIALS", message: "bad" } }),
  );
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const gwA = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
    rateLimitStore: storeA,
  });
  const gwB = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
    rateLimitStore: storeB,
  });

  try {
    const statuses: number[] = [];
    for (let i = 0; i < 22; i++) {
      const target = i % 2 === 0 ? gwA : gwB;
      const res = await target.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        remoteAddress: "198.51.100.11",
        headers: {
          origin: ORIGIN,
          "content-type": "application/json",
          "user-agent": "Mozilla/5.0",
        },
        payload: { email: "u@example.com", password: "wrong" },
      });
      statuses.push(res.statusCode);
      assert.ok(res.headers["ratelimit-limit"]);
      assert.ok(res.headers["ratelimit-remaining"] !== undefined);
    }
    const allowedCount = statuses.filter((s) => s === 401).length;
    const limitedCount = statuses.filter((s) => s === 429).length;
    assert.equal(allowedCount, 20);
    assert.equal(limitedCount, 2);

    server.setFailAll(true);
    const r1 = await storeA.take("fallback-key", { burst: 8, perSecond: 1 });
    const r2 = await storeA.take("fallback-key", { burst: 8, perSecond: 1 });
    const r3 = await storeA.take("fallback-key", { burst: 8, perSecond: 1 });
    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.equal(r3.limit, 2);
  } finally {
    storeA.close();
    storeB.close();
    await gwA.close();
    await gwB.close();
    await identity.close();
    await redisA.close();
    await redisB.close();
    await server.close();
  }
});

test("Multi-Replica 2: two createRealtimeHub instances sharing RedisRealtimeAdapter fan out across pods with monotonic seq, afterSeq replay, and SSE headers", async () => {
  const server = await startMockRespServer();
  const redisA = createRedisClient(server.url, "rt-a");
  const redisB = createRedisClient(server.url, "rt-b");
  const adapterA = new RedisRealtimeAdapter(redisA);
  const adapterB = new RedisRealtimeAdapter(redisB);
  const hubA = createRealtimeHub({ adapter: adapterA });
  const hubB = createRealtimeHub({ adapter: adapterB });
  const channel = `room:${randomUUID()}`;
  const sseApp = createService("mr-sse-pod-b");
  sseApp.get("/events", async (req, reply) => {
    const query = req.query as { after?: string };
    await hubB.attachSseStream(req, reply, {
      channel,
      userId: "user-b",
      afterSeq: query.after ? Number(query.after) : 0,
    });
  });
  const sseUrl = await sseApp.listen({ port: 0, host: "127.0.0.1" });

  try {
    const ev1 = await hubA.broadcast(channel, "room_message", { text: "first" });
    const ev2 = await hubB.broadcast(channel, "room_message", { text: "second" });
    assert.equal(ev1.seq, 1);
    assert.equal(ev2.seq, 2);

    const replay = await hubB.eventsSince(channel, 1);
    assert.equal(replay.length, 1);
    assert.equal(replay[0]?.seq, 2);
    assert.deepEqual(replay[0]?.data, { text: "second" });

    const waitPodB = hubB.waitForChannelEvents(channel, {
      afterSeq: 2,
      timeoutMs: 2000,
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    const ev3 = await hubA.broadcast(channel, "room_message", { text: "third" });
    assert.equal(ev3.seq, 3);
    const delivered = await waitPodB;
    assert.equal(delivered.length, 1);
    assert.equal(delivered[0]?.seq, 3);
    assert.deepEqual(delivered[0]?.data, { text: "third" });

    const sseStream = await new Promise<{
      status: number;
      headers: Record<string, string | string[] | undefined>;
      chunks: string[];
      waitForText: (needle: string) => Promise<void>;
      abort: () => void;
    }>((resolve, reject) => {
      const req = httpRequest(`${sseUrl}/events?after=2`, { timeout: 3000 }, (res) => {
        const chunks: string[] = [];
        const waiters: Array<{ needle: string; done: () => void }> = [];
        const waitForText = (needle: string) =>
          chunks.join("").includes(needle)
            ? Promise.resolve()
            : new Promise<void>((done) => {
                waiters.push({ needle, done });
              });
        res.setEncoding("utf8");
        let resolved = false;
        res.on("data", (chunk: string) => {
          chunks.push(chunk);
          const joined = chunks.join("");
          for (let i = waiters.length - 1; i >= 0; i -= 1) {
            if (joined.includes(waiters[i]!.needle)) {
              waiters.splice(i, 1)[0]!.done();
            }
          }
          if (!resolved) {
            resolved = true;
            resolve({
              status: res.statusCode ?? 0,
              headers: res.headers,
              chunks,
              waitForText,
              abort: () => req.destroy(),
            });
          }
        });
        res.on("error", () => {});
      });
      req.once("error", reject);
      req.end();
    });

    assert.equal(sseStream.status, 200);
    assert.equal(sseStream.headers["x-content-type-options"], "nosniff");
    assert.equal(sseStream.headers["x-frame-options"], "DENY");
    assert.equal(sseStream.headers["referrer-policy"], "no-referrer");
    assert.match(sseStream.chunks.join(""), /id: 3\nevent: room_message/);

    await hubA.broadcast(channel, "chat\r\ninjected", { text: "fourth" });
    await sseStream.waitForText("id: 4");
    const combined = sseStream.chunks.join("");
    assert.match(combined, /id: 4\nevent: chatinjected\ndata: \{"text":"fourth"\}/);
    sseStream.abort();
  } finally {
    await hubA.close();
    await hubB.close();
    await sseApp.close();
    await redisA.close();
    await redisB.close();
    await server.close();
  }
});

test("Multi-Replica 3: two createAppCache instances sharing RedisCacheStore invalidate by tag and fence stale in-flight write-back on Pod B", async () => {
  const server = await startMockRespServer();
  const redisA = createRedisClient(server.url, "cache-a");
  const redisB = createRedisClient(server.url, "cache-b");
  const storeA = new RedisCacheStore(redisA, { name: "learning-catalog" });
  const storeB = new RedisCacheStore(redisB, { name: "learning-catalog" });
  const cacheA = createAppCache({ name: "learning-catalog", store: storeA });
  const cacheB = createAppCache({ name: "learning-catalog", store: storeB });

  try {
    await Promise.all([cacheA.ready(), cacheB.ready()]);
    await cacheA.set("courses:all", [{ id: "c1", v: 1 }], {
      ttlMs: 30_000,
      tags: ["courses"],
    });
    assert.deepEqual(await cacheB.get("courses:all"), [{ id: "c1", v: 1 }]);

    let releaseLoader!: (v: Array<{ id: string; v: number }>) => void;
    let loaderStarted!: () => void;
    const startedPromise = new Promise<void>((r) => (loaderStarted = r));
    const loaderPromise = new Promise<Array<{ id: string; v: number }>>(
      (r) => (releaseLoader = r),
    );

    const inflightB = cacheB.getOrSet(
      "courses:fresh",
      async () => {
        loaderStarted();
        return loaderPromise;
      },
      { ttlMs: 30_000, tags: ["courses"] },
    );
    await startedPromise;

    const deletedCount = await cacheA.invalidateTag("courses");
    assert.equal(deletedCount, 1);
    assert.equal(await redisB.ping(), true);
    await new Promise<void>((resolve) => setImmediate(resolve));

    releaseLoader([{ id: "stale", v: 0 }]);
    const staleReturn = await inflightB;
    assert.deepEqual(staleReturn, [{ id: "stale", v: 0 }]);

    assert.equal(await cacheA.get("courses:all"), undefined);
    assert.equal(await cacheA.get("courses:fresh"), undefined);
    assert.equal(await cacheB.get("courses:fresh"), undefined);

    const fresh = await cacheB.getOrSet(
      "courses:fresh",
      async () => [{ id: "fresh", v: 2 }],
      { ttlMs: 30_000, tags: ["courses"] },
    );
    assert.deepEqual(fresh, [{ id: "fresh", v: 2 }]);
    assert.deepEqual(await cacheA.get("courses:fresh"), [{ id: "fresh", v: 2 }]);
  } finally {
    await cacheA.close();
    await cacheB.close();
    await redisA.close();
    await redisB.close();
    await server.close();
  }
});

test("Multi-Replica 4: two FairScheduler instances sharing RedisAccountLease reject cross-pod concurrent work with HELP_PENDING and enforce token CAS", async () => {
  const server = await startMockRespServer();
  const redisA = createRedisClient(server.url, "sched-a");
  const redisB = createRedisClient(server.url, "sched-b");
  const leaseA = new RedisAccountLease(redisA);
  const leaseB = new RedisAccountLease(redisB);
  const schedA = new FairScheduler(2, 4, {
    scope: "tutor-help",
    accountLease: leaseA,
    leaseTtlMs: 2000,
  });
  const schedB = new FairScheduler(2, 4, {
    scope: "tutor-help",
    accountLease: leaseB,
    leaseTtlMs: 2000,
  });

  try {
    let releaseWork!: () => void;
    let workStarted!: () => void;
    const started = new Promise<void>((r) => (workStarted = r));
    const gate = new Promise<void>((r) => (releaseWork = r));

    const podAJob = schedA.run("user-42", async () => {
      workStarted();
      await gate;
      return "done-a";
    });
    await started;

    await assert.rejects(
      () => schedB.run("user-42", async () => "should-not-run"),
      (err: unknown) => err instanceof AppError && err.status === 429 && err.code === "HELP_PENDING",
    );

    const otherUser = await schedB.run("user-99", async () => "ok-other");
    assert.equal(otherUser, "ok-other");

    releaseWork();
    assert.equal(await podAJob, "done-a");

    const afterRelease = await schedB.run("user-42", async () => "done-b");
    assert.equal(afterRelease, "done-b");

    assert.equal(await leaseA.acquire("cas", "u1", "tok-1", 1000), true);
    assert.equal(await leaseB.release("cas", "u1", "wrong-tok"), false);
    assert.equal(await leaseB.acquire("cas", "u1", "tok-2", 1000), false);
    server.advanceMs(1500);
    assert.equal(await leaseB.acquire("cas", "u1", "tok-2", 1000), true);
    assert.equal(await leaseA.release("cas", "u1", "tok-1"), false);
    assert.equal(await leaseB.release("cas", "u1", "tok-2"), true);
  } finally {
    await redisA.close();
    await redisB.close();
    await server.close();
  }
});

test("Multi-Replica 5: two registerRoomCaptions instances sharing RedisRoomCaptionStore enforce consent, sequence CAS, translation, and revoked-epoch guards across pods", async () => {
  const server = await startMockRespServer();
  const redisA = createRedisClient(server.url, "cap-a");
  const redisB = createRedisClient(server.url, "cap-b");
  const secret = "multi-replica-captions-secret-32!";
  const userA = randomUUID();
  const userB = randomUUID();
  const roomId = randomUUID();
  const appA = createService("mr-cap-a");
  const appB = createService("mr-cap-b");
  authorizeRequests(appA, secret, async (p) => p);
  authorizeRequests(appB, secret, async (p) => p);

  const access = async (p: { userId: string }, id: string) => ({
    id,
    mode: "practice",
    state: "active",
    partnerId: p.userId === userA ? userB : userA,
  });

  registerRoomCaptions(appA, {
    secret,
    access,
    store: new RedisRoomCaptionStore(redisA),
    accountLease: new RedisAccountLease(redisA),
    speech: async () => ({
      transcript: "Hello from pod A",
      engine: "mock-asr",
      durationSeconds: 1,
    }),
    translate: async () => "Xin chao tu pod A",
  });
  registerRoomCaptions(appB, {
    secret,
    access,
    store: new RedisRoomCaptionStore(redisB),
    accountLease: new RedisAccountLease(redisB),
    speech: async () => ({
      transcript: "Hello from pod B",
      engine: "mock-asr",
      durationSeconds: 1,
    }),
    translate: async () => "Xin chao tu pod B",
  });

  const inject = (
    target: typeof appA,
    method: "GET" | "PATCH" | "POST",
    suffix: string,
    userId: string,
    payload?: Record<string, unknown>,
  ) =>
    target.inject({
      method,
      url: `/v1/tutor/rooms/${roomId}/captions${suffix}`,
      headers: {
        authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
      },
      ...(payload === undefined ? {} : { payload }),
    });

  try {
    const enableRes = await inject(appA, "PATCH", "", userA, {
      enabled: true,
      sourceLanguage: "en",
    });
    assert.equal(enableRes.statusCode, 200);
    const epoch = enableRes.json().data.state.epoch as string;

    const audioB = await inject(appB, "POST", "/audio", userA, {
      epoch,
      sequence: 1,
      wav: makeCaptionWav(),
    });
    assert.equal(audioB.statusCode, 200);
    const captionId = audioB.json().data.id as string;

    const dupSeqA = await inject(appA, "POST", "/audio", userA, {
      epoch,
      sequence: 1,
      wav: makeCaptionWav(),
    });
    assert.equal(dupSeqA.statusCode, 409);
    assert.equal(dupSeqA.json().error.code, "CAPTION_SEQUENCE");

    const trA = await inject(appA, "POST", "/translate", userB, {
      captionId,
      targetLanguage: "vi",
    });
    assert.equal(trA.statusCode, 200);
    assert.equal(trA.json().data.text, "Xin chao tu pod A");

    const trBCached = await inject(appB, "POST", "/translate", userB, {
      captionId,
      targetLanguage: "vi",
    });
    assert.equal(trBCached.statusCode, 200);
    assert.equal(trBCached.json().data.text, "Xin chao tu pod A");

    const disableB = await inject(appB, "PATCH", "", userA, {
      enabled: false,
      sourceLanguage: "en",
      epoch,
    });
    assert.equal(disableB.statusCode, 200);
    assert.equal(disableB.json().data.state.enabled, false);

    const resurrectA = await inject(appA, "PATCH", "", userA, {
      enabled: true,
      sourceLanguage: "en",
      epoch,
    });
    assert.equal(resurrectA.statusCode, 409);
    assert.equal(resurrectA.json().error.code, "CAPTION_EPOCH_CHANGED");
  } finally {
    await appA.close();
    await appB.close();
    await redisA.close();
    await redisB.close();
    await server.close();
  }
});

test("Multi-Replica 6: when REDIS_URL is unset, all components fall back cleanly to local memory mode with zero Redis connections", async () => {
  assert.equal(createRedisClientFromEnv({}), null);

  registerExternalCacheStore(null);
  const store = createCacheStoreFromEnv({ name: "fallback-test", env: {} });
  assert.ok(store instanceof MemoryCacheStore);
  const cache = createAppCache({ name: "fallback-test", store });
  await cache.set("k", "v");
  assert.equal(await cache.get("k"), "v");
  await cache.close();

  const hub = createRealtimeHub();
  const ev = hub.broadcast("room:local", "msg", { ok: true });
  assert.ok(!(ev instanceof Promise));
  assert.equal(ev.seq, 1);
  hub.close();

  const scheduler = new FairScheduler(1, 2);
  assert.equal(await scheduler.run("u-local", async () => 7), 7);

  const secret = "fallback-local-secret-32-chars!!!";
  const identity = createService("fallback-id");
  const idUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: idUrl },
    secret,
    origin: ORIGIN,
    redis: null,
  });
  const capApp = createService("fallback-cap");
  authorizeRequests(capApp, secret, async (p) => p);
  registerRoomCaptions(capApp, {
    secret,
    redis: null,
    access: async (_p, id) => ({
      id,
      mode: "practice",
      state: "active",
      partnerId: randomUUID(),
    }),
  });
  try {
    const timeRes = await gw.inject({ method: "GET", url: "/api/v1/time" });
    assert.equal(timeRes.statusCode, 200);
    const snapRes = await capApp.inject({
      method: "GET",
      url: `/v1/tutor/rooms/${randomUUID()}/captions`,
      headers: {
        authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
      },
    });
    assert.equal(snapRes.statusCode, 200);
    assert.equal(snapRes.json().data.state.enabled, false);
  } finally {
    await gw.close();
    await capApp.close();
    await identity.close();
  }
});
