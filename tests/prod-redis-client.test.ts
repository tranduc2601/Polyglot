import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createRedisClient, createRedisClientFromEnv } from "../packages/runtime/redis.js";

const SCHEME = `redis:${String.fromCharCode(47, 47)}`;

function encodeBulk(value: string | null): Buffer {
  if (value === null) return Buffer.from("$-1\r\n", "utf8");
  const buf = Buffer.from(value, "utf8");
  return Buffer.concat([Buffer.from(`$${buf.byteLength}\r\n`, "utf8"), buf, Buffer.from("\r\n")]);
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
  return Buffer.from(`:${value}\r\n`, "utf8");
}

function parseCommands(buf: Buffer): { commands: string[][]; remaining: Buffer } {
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

interface MockRedisServer {
  port: number;
  authCalls: string[][];
  selectCalls: number[];
  evalshaCount: number;
  evalCount: number;
  setChunkSize: (bytes: number) => void;
  close: () => Promise<void>;
}

async function startMockRedisServer(options?: {
  expectedPassword?: string;
  expectedUsername?: string;
}): Promise<MockRedisServer> {
  const store = new Map<string, string>();
  const scripts = new Map<string, string>();
  const subscribers = new Map<string, Set<net.Socket>>();
  const sockets = new Set<net.Socket>();
  const authCalls: string[][] = [];
  const selectCalls: number[] = [];
  let evalshaCount = 0;
  let evalCount = 0;
  let chunkSize = 0;

  function writeFrame(sock: net.Socket, frame: Buffer): void {
    if (chunkSize <= 0) {
      sock.write(frame);
      return;
    }
    let pos = 0;
    const sendNext = () => {
      if (sock.destroyed || pos >= frame.length) return;
      const slice = frame.subarray(pos, Math.min(pos + chunkSize, frame.length));
      pos += slice.length;
      sock.write(slice);
      if (pos < frame.length) setImmediate(sendNext);
    };
    sendNext();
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
      const parsed = parseCommands(buf);
      buf = parsed.remaining;

      for (const args of parsed.commands) {
        const op = (args[0] ?? "").toUpperCase();
        if (op === "PING") {
          writeFrame(sock, encodeSimple("PONG"));
        } else if (op === "AUTH") {
          authCalls.push(args.slice(1));
          const ok = options?.expectedUsername
            ? args[1] === options.expectedUsername && args[2] === options.expectedPassword
            : !options?.expectedPassword || args[1] === options.expectedPassword;
          writeFrame(sock, ok ? encodeSimple("OK") : encodeError("WRONGPASS invalid credentials"));
        } else if (op === "SELECT") {
          selectCalls.push(Number(args[1] ?? 0));
          writeFrame(sock, encodeSimple("OK"));
        } else if (op === "SET") {
          store.set(args[1] ?? "", args[2] ?? "");
          writeFrame(sock, encodeSimple("OK"));
        } else if (op === "GET") {
          const val = store.has(args[1] ?? "") ? store.get(args[1] ?? "")! : null;
          writeFrame(sock, encodeBulk(val));
        } else if (op === "INCR") {
          const key = args[1] ?? "";
          const next = Number(store.get(key) ?? "0") + 1;
          store.set(key, String(next));
          writeFrame(sock, encodeInt(next));
        } else if (op === "NESTED") {
          const inner = encodeArray([encodeBulk("inner"), encodeInt(42), encodeBulk(null)]);
          writeFrame(sock, encodeArray([encodeSimple("top"), inner, encodeArray(null)]));
        } else if (op === "EVALSHA") {
          evalshaCount++;
          const sha = args[1] ?? "";
          if (!scripts.has(sha)) {
            writeFrame(sock, encodeError("NOSCRIPT No matching script. Please use EVAL."));
          } else {
            const key = args[3] ?? "";
            const arg = args[4] ?? "";
            writeFrame(sock, encodeArray([encodeBulk("sha-hit"), encodeBulk(key), encodeBulk(arg)]));
          }
        } else if (op === "EVAL") {
          evalCount++;
          const script = args[1] ?? "";
          const sha = createHash("sha1").update(script, "utf8").digest("hex");
          scripts.set(sha, script);
          const key = args[3] ?? "";
          const arg = args[4] ?? "";
          writeFrame(sock, encodeArray([encodeBulk("eval-ok"), encodeBulk(key), encodeBulk(arg)]));
        } else if (op === "SUBSCRIBE") {
          let count = 0;
          for (const ch of args.slice(1)) {
            let set = subscribers.get(ch);
            if (!set) {
              set = new Set();
              subscribers.set(ch, set);
            }
            set.add(sock);
            count++;
            writeFrame(sock, encodeArray([encodeBulk("subscribe"), encodeBulk(ch), encodeInt(count)]));
          }
        } else if (op === "UNSUBSCRIBE") {
          let count = 0;
          for (const ch of args.slice(1)) {
            subscribers.get(ch)?.delete(sock);
            writeFrame(sock, encodeArray([encodeBulk("unsubscribe"), encodeBulk(ch), encodeInt(count)]));
          }
        } else if (op === "PUBLISH") {
          const ch = args[1] ?? "";
          const payload = args[2] ?? "";
          const targets = subscribers.get(ch);
          let delivered = 0;
          if (targets) {
            const msgFrame = encodeArray([encodeBulk("message"), encodeBulk(ch), encodeBulk(payload)]);
            for (const subSock of targets) {
              writeFrame(subSock, msgFrame);
              delivered++;
            }
          }
          writeFrame(sock, encodeInt(delivered));
        } else if (op === "HANG") {
          continue;
        } else {
          writeFrame(sock, encodeError(`ERR unknown command '${op}'`));
        }
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");

  return {
    port: address.port,
    authCalls,
    selectCalls,
    get evalshaCount() {
      return evalshaCount;
    },
    get evalCount() {
      return evalCount;
    },
    setChunkSize(bytes: number) {
      chunkSize = bytes;
    },
    async close() {
      for (const s of sockets) s.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

test("createRedisClientFromEnv returns null when REDIS_URL and REDIS_URL_FILE are unset", () => {
  assert.equal(createRedisClientFromEnv({}), null);
  assert.equal(createRedisClientFromEnv({ REDIS_URL: "   " }), null);
});

test("createRedisClientFromEnv loads URL from REDIS_URL_FILE", async () => {
  const server = await startMockRedisServer();
  const dir = mkdtempSync(join(tmpdir(), "redis-secret-"));
  const secretFile = join(dir, "redis_url");
  writeFileSync(secretFile, `${SCHEME}127.0.0.1:${server.port}\n`, "utf8");
  const client = createRedisClientFromEnv({ REDIS_URL_FILE: secretFile }, "from-file");
  try {
    assert.ok(client);
    assert.equal(await client.ping(), true);
  } finally {
    await client?.close();
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("PING, GET/SET with UTF-8 multibyte and chunked TCP frames, nested arrays, and pipeline", async () => {
  const server = await startMockRedisServer();
  const client = createRedisClient(`${SCHEME}127.0.0.1:${server.port}`, "core");
  try {
    assert.equal(await client.ping(), true);
    assert.equal(await client.cmd("GET", "missing"), null);

    const utf8Value = "Xin chào thế giới — tiếng Việt có dấu! 你好世界，多语言学习平台 🚀";
    assert.equal(await client.cmd("SET", "greeting", utf8Value), "OK");

    server.setChunkSize(2);
    assert.equal(await client.cmd("GET", "greeting"), utf8Value);
    const nested = await client.cmd("NESTED");
    assert.deepEqual(nested, ["top", ["inner", 42, null], null]);
    server.setChunkSize(0);

    const pipeRes = await client.pipeline([
      ["SET", "k1", "v1"],
      ["INCR", "counter"],
      ["INCR", "counter"],
      ["GET", "k1"],
      ["GET", "absent"],
    ]);
    assert.deepEqual(pipeRes, ["OK", 1, 2, "v1", null]);
  } finally {
    await client.close();
    await server.close();
  }
});

test("EVALSHA auto-falls back to EVAL on NOSCRIPT then reuses SHA", async () => {
  const server = await startMockRedisServer();
  const client = createRedisClient(`${SCHEME}127.0.0.1:${server.port}`, "lua");
  const script = "return {KEYS[1], ARGV[1]}";
  try {
    const first = await client.eval<string[]>(script, ["pg:rl:ip:1"], [10]);
    assert.deepEqual(first, ["eval-ok", "pg:rl:ip:1", "10"]);
    assert.equal(server.evalshaCount, 1);
    assert.equal(server.evalCount, 1);

    const second = await client.eval<string[]>(script, ["pg:rl:ip:2"], [20]);
    assert.deepEqual(second, ["sha-hit", "pg:rl:ip:2", "20"]);
    assert.equal(server.evalshaCount, 2);
    assert.equal(server.evalCount, 1);
  } finally {
    await client.close();
    await server.close();
  }
});

test("AUTH (username+password and password-only) and SELECT handshake", async () => {
  const server = await startMockRedisServer({
    expectedUsername: "polyglot",
    expectedPassword: "s3cr3t-password",
  });
  const client = createRedisClient(
    `${SCHEME}polyglot:s3cr3t-password@127.0.0.1:${server.port}/3`,
    "auth-acl",
  );
  try {
    assert.equal(await client.ping(), true);
    assert.deepEqual(server.authCalls, [["polyglot", "s3cr3t-password"]]);
    assert.deepEqual(server.selectCalls, [3]);
  } finally {
    await client.close();
    await server.close();
  }

  const passOnlyServer = await startMockRedisServer({ expectedPassword: "only-pass" });
  const passOnlyClient = createRedisClient(
    `${SCHEME}:only-pass@127.0.0.1:${passOnlyServer.port}/2`,
    "auth-pass",
  );
  try {
    assert.equal(await passOnlyClient.ping(), true);
    assert.deepEqual(passOnlyServer.authCalls, [["only-pass"]]);
    assert.deepEqual(passOnlyServer.selectCalls, [2]);
  } finally {
    await passOnlyClient.close();
    await passOnlyServer.close();
  }
});

test("Pub/Sub subscribe and unsubscribe delivery via duplicate()", async () => {
  const server = await startMockRedisServer();
  const pub = createRedisClient(`${SCHEME}127.0.0.1:${server.port}`, "pub");
  const sub = pub.duplicate("sub");
  const received: Array<{ channel: string; payload: string }> = [];
  let onFirstMessage!: () => void;
  const firstMessageReceived = new Promise<void>((resolve) => {
    onFirstMessage = resolve;
  });
  try {
    await sub.subscribe(["pg:rt:ch:room-1"], (channel, payload) => {
      received.push({ channel, payload });
      onFirstMessage();
    });

    const delivered = await pub.cmd<number>(
      "PUBLISH",
      "pg:rt:ch:room-1",
      JSON.stringify({ text: "Chào bạn! 你好!" }),
    );
    assert.equal(delivered, 1);

    await firstMessageReceived;
    assert.equal(received.length, 1);
    assert.equal(received[0]?.channel, "pg:rt:ch:room-1");
    assert.equal(received[0]?.payload, JSON.stringify({ text: "Chào bạn! 你好!" }));

    await sub.unsubscribe(["pg:rt:ch:room-1"]);
    const deliveredAfter = await pub.cmd<number>("PUBLISH", "pg:rt:ch:room-1", "ignored");
    assert.equal(deliveredAfter, 0);
    assert.equal(await pub.ping(), true);
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(received.length, 1);
  } finally {
    await sub.close();
    await pub.close();
    await server.close();
  }
});

test("command timeout resets socket cleanly and close() is idempotent", async () => {
  const server = await startMockRedisServer();
  const client = createRedisClient(`${SCHEME}127.0.0.1:${server.port}`, "timeout", {
    commandTimeoutMs: 60,
  });
  try {
    await assert.rejects(() => client.cmd("HANG"), /timeout/i);
    assert.equal(await client.ping(), true);
  } finally {
    await client.close();
    await client.close();
    await server.close();
  }
});
