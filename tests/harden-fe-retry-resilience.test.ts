import test from "node:test";
import assert from "node:assert/strict";
import module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";
import {
  api,
  ApiError,
  clearApiReadCache,
  setApiRetryConfigForTests,
} from "../apps/web/src/api.js";
import {
  enqueueOfflineSrsReview,
  flushOfflineSrsQueue,
  readOfflineSrsQueue,
} from "../apps/web/src/offline-srs-queue.js";

(globalThis as typeof globalThis & { React: typeof React }).React = React;

module.registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) {
      return { format: "module", source: "export default {};", shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const {
  NetworkStatusBanner,
  clearRecentClientErrorsForTests,
  getRecentClientErrors,
  installClientErrorListeners,
} = (await import(new URL("../apps/web/src/main.tsx", import.meta.url).href)) as {
  NetworkStatusBanner: React.ComponentType<{
    locale: Locale;
    reconnecting: boolean;
    maintenance: boolean;
  }>;
  clearRecentClientErrorsForTests: () => void;
  getRecentClientErrors: () => Array<{
    kind: "error" | "unhandledrejection";
    message: string;
    source?: string;
    timestamp: number;
  }>;
  installClientErrorListeners: (
    target?: Pick<Window, "addEventListener" | "removeEventListener">,
  ) => () => void;
};

function withGlobals(
  overrides: Record<string, unknown>,
  fn: () => Promise<void> | void,
) {
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const [k, v] of Object.entries(overrides)) {
    saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    Object.defineProperty(globalThis, k, {
      configurable: true,
      writable: true,
      value: v,
    });
  }
  return Promise.resolve(fn()).finally(() => {
    for (const [k, desc] of saved) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else Reflect.deleteProperty(globalThis, k);
    }
  });
}

function makeCustomEventClass() {
  return class MockCustomEvent extends Event {
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      super(type);
      this.detail = init?.detail;
    }
  };
}

test("HARDEN-02-1: transient 503 -> 200 on GET auto-recovers with backoff/jitter and emits reconnecting status", async () => {
  const delays: number[] = [];
  const networkEvents: Array<{ reconnecting: boolean; maintenance?: boolean }> = [];
  let attempts = 0;

  setApiRetryConfigForTests({
    random: () => 0.5,
    sleep: async (ms) => {
      delays.push(ms);
    },
  });

  try {
    await withGlobals(
      {
        document: { documentElement: { lang: "en" } },
        CustomEvent: makeCustomEventClass(),
        window: {
          dispatchEvent: (ev: Event) => {
            if (ev.type === "polyglot:network-status") {
              networkEvents.push(
                (ev as CustomEvent<{ reconnecting: boolean; maintenance?: boolean }>).detail,
              );
            }
            return true;
          },
        },
        fetch: async () => {
          attempts++;
          if (attempts === 1) {
            return new Response(
              JSON.stringify({ error: { code: "TEMP_DOWN", message: "Temporarily unavailable" } }),
              { status: 503, headers: { "content-type": "application/json" } },
            );
          }
          return new Response(JSON.stringify({ data: { recovered: true } }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      },
      async () => {
        clearApiReadCache();
        const result = await api<{ recovered: boolean }>("/resilience-check");
        assert.deepEqual(result, { recovered: true });
        assert.equal(attempts, 2);
        assert.equal(delays.length, 1);
        assert.equal(delays[0], 175);
        assert.deepEqual(networkEvents[0], { reconnecting: true, maintenance: false });
        assert.deepEqual(networkEvents[networkEvents.length - 1], {
          reconnecting: false,
          maintenance: false,
        });
      },
    );
  } finally {
    setApiRetryConfigForTests(null);
  }
});

test("HARDEN-02-2: plain POST on 503 never retries; POST with Idempotency-Key retries safely", async () => {
  setApiRetryConfigForTests({
    random: () => 0.5,
    sleep: async () => {},
  });

  try {
    let plainPostAttempts = 0;
    let idempotentPostAttempts = 0;
    let observedHeader: string | null = null;

    await withGlobals(
      {
        document: { documentElement: { lang: "en" } },
        CustomEvent: makeCustomEventClass(),
        window: { dispatchEvent: () => true },
        fetch: async (url: string, init?: RequestInit) => {
          const headers = init?.headers as Record<string, string> | undefined;
          if (String(url).includes("/plain-post")) {
            plainPostAttempts++;
            return new Response(
              JSON.stringify({ error: { code: "OVERLOADED", message: "Busy" } }),
              { status: 503, headers: { "content-type": "application/json" } },
            );
          }
          idempotentPostAttempts++;
          observedHeader =
            headers?.["Idempotency-Key"] ?? headers?.["idempotency-key"] ?? null;
          if (idempotentPostAttempts === 1) {
            return new Response(
              JSON.stringify({ error: { code: "OVERLOADED", message: "Busy" } }),
              { status: 503, headers: { "content-type": "application/json" } },
            );
          }
          return new Response(JSON.stringify({ data: { saved: true } }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      },
      async () => {
        await assert.rejects(
          () => api("/plain-post", "POST", { x: 1 }),
          (err: unknown) => err instanceof ApiError && err.status === 503,
        );
        assert.equal(plainPostAttempts, 1);

        const res = await api<{ saved: boolean }>(
          "/idempotent-post",
          "POST",
          { x: 1 },
          undefined,
          { headers: { "Idempotency-Key": "idem-key-001" } },
        );
        assert.deepEqual(res, { saved: true });
        assert.equal(idempotentPostAttempts, 2);
        assert.equal(observedHeader, "idem-key-001");
      },
    );
  } finally {
    setApiRetryConfigForTests(null);
  }
});

test("HARDEN-02-3: 400/401/403/404 and caller AbortSignal never retry", async () => {
  setApiRetryConfigForTests({
    random: () => 0.5,
    sleep: async () => {},
  });

  try {
    const counts = new Map<number, number>();
    let abortFetchCalls = 0;

    await withGlobals(
      {
        document: { documentElement: { lang: "en" } },
        CustomEvent: makeCustomEventClass(),
        window: { dispatchEvent: () => true },
        fetch: async (url: string, init?: RequestInit) => {
          if (String(url).includes("/abort-me")) {
            abortFetchCalls++;
            return await new Promise<Response>((_resolve, reject) => {
              init?.signal?.addEventListener("abort", () => {
                reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
              });
            });
          }
          const status = Number(String(url).split("/status/")[1]);
          counts.set(status, (counts.get(status) ?? 0) + 1);
          return new Response(
            JSON.stringify({ error: { code: `ERR_${status}`, message: `Fail ${status}` } }),
            { status, headers: { "content-type": "application/json" } },
          );
        },
      },
      async () => {
        for (const status of [400, 401, 403, 404]) {
          await assert.rejects(
            () => api(`/status/${status}`),
            (err: unknown) => err instanceof ApiError && err.status === status,
          );
          assert.equal(counts.get(status), 1);
        }

        const controller = new AbortController();
        const pending = api("/abort-me", "GET", undefined, controller.signal);
        controller.abort();
        await assert.rejects(
          pending,
          (err: unknown) => err instanceof Error && err.name === "AbortError",
        );
        assert.equal(abortFetchCalls, 1);
      },
    );
  } finally {
    setApiRetryConfigForTests(null);
  }
});

test("HARDEN-02-4: 429 honors Retry-After; Retry-After > 8000ms and 503 MAINTENANCE_MODE stop immediately", async () => {
  const delays: number[] = [];
  const networkEvents: Array<{ reconnecting: boolean; maintenance?: boolean }> = [];
  let rateLimitedCalls = 0;
  let longRetryAfterCalls = 0;
  let maintenanceCalls = 0;

  setApiRetryConfigForTests({
    random: () => 0.5,
    sleep: async (ms) => {
      delays.push(ms);
    },
  });

  try {
    await withGlobals(
      {
        document: { documentElement: { lang: "en" } },
        CustomEvent: makeCustomEventClass(),
        window: {
          dispatchEvent: (ev: Event) => {
            if (ev.type === "polyglot:network-status") {
              networkEvents.push(
                (ev as CustomEvent<{ reconnecting: boolean; maintenance?: boolean }>).detail,
              );
            }
            return true;
          },
        },
        fetch: async (url: string) => {
          if (String(url).includes("/rate-limit-ok")) {
            rateLimitedCalls++;
            if (rateLimitedCalls === 1) {
              return new Response(
                JSON.stringify({ error: { code: "RATE_LIMITED", message: "Slow down" } }),
                {
                  status: 429,
                  headers: {
                    "content-type": "application/json",
                    "retry-after": "2",
                  },
                },
              );
            }
            return new Response(JSON.stringify({ data: { ok: true } }), {
              status: 200,
              headers: { "content-type": "application/json" },
            });
          }
          if (String(url).includes("/rate-limit-long")) {
            longRetryAfterCalls++;
            return new Response(
              JSON.stringify({ error: { code: "RATE_LIMITED", message: "Wait longer" } }),
              {
                status: 429,
                headers: {
                  "content-type": "application/json",
                  "retry-after": "15",
                },
              },
            );
          }
          maintenanceCalls++;
          return new Response(
            JSON.stringify({
              error: { code: "MAINTENANCE_MODE", message: "Scheduled maintenance" },
            }),
            { status: 503, headers: { "content-type": "application/json" } },
          );
        },
      },
      async () => {
        const res = await api<{ ok: boolean }>("/rate-limit-ok");
        assert.deepEqual(res, { ok: true });
        assert.equal(rateLimitedCalls, 2);
        assert.equal(delays[0], 2000);

        await assert.rejects(
          () => api("/rate-limit-long"),
          (err: unknown) => err instanceof ApiError && err.status === 429,
        );
        assert.equal(longRetryAfterCalls, 1);

        await assert.rejects(
          () => api("/maintenance"),
          (err: unknown) =>
            err instanceof ApiError && err.status === 503 && err.code === "MAINTENANCE_MODE",
        );
        assert.equal(maintenanceCalls, 1);
        assert.ok(networkEvents.some((e) => e.maintenance === true && e.reconnecting === false));
      },
    );
  } finally {
    setApiRetryConfigForTests(null);
  }
});

test("HARDEN-02-5: retry budget prevents retry storms under sustained failure", async () => {
  let totalFetches = 0;

  setApiRetryConfigForTests({
    random: () => 0.5,
    sleep: async () => {},
    budgetWindowMs: 60_000,
    budgetRatio: 0.2,
    budgetMinRetries: 3,
  });

  try {
    await withGlobals(
      {
        document: { documentElement: { lang: "en" } },
        CustomEvent: makeCustomEventClass(),
        window: { dispatchEvent: () => true },
        fetch: async () => {
          totalFetches++;
          return new Response(
            JSON.stringify({ error: { code: "DOWN", message: "Down" } }),
            { status: 503, headers: { "content-type": "application/json" } },
          );
        },
      },
      async () => {
        for (let i = 0; i < 6; i++) {
          await assert.rejects(
            () => api(`/storm-check-${i}`),
            (err: unknown) => err instanceof ApiError && err.status === 503,
          );
        }
        assert.equal(totalFetches, 9);
      },
    );
  } finally {
    setApiRetryConfigForTests(null);
  }
});

test("HARDEN-02-6: flushOfflineSrsQueue short-circuits on first 503/network drop and preserves remaining items", async () => {
  const userId = "harden-02-user-1";
  const r1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
  const r2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
  const r3 = "cccccccc-cccc-4ccc-8ccc-ccccccccccc3";

  await enqueueOfflineSrsReview(userId, {
    itemId: "a".repeat(64),
    courseId: "en-1",
    lessonId: "en-1-01",
    rating: "good",
    requestId: r1,
  });
  await enqueueOfflineSrsReview(userId, {
    itemId: "b".repeat(64),
    courseId: "en-1",
    lessonId: "en-1-01",
    rating: "hard",
    requestId: r2,
  });
  await enqueueOfflineSrsReview(userId, {
    itemId: "c".repeat(64),
    courseId: "en-1",
    lessonId: "en-1-01",
    rating: "easy",
    requestId: r3,
  });

  let fetchCount = 0;
  const result = await flushOfflineSrsQueue(userId, async () => {
    fetchCount++;
    return { status: 503, code: "SERVICE_UNAVAILABLE", retryAfterMs: 3000 };
  });

  assert.equal(fetchCount, 1);
  assert.equal(result.synced, 0);
  assert.equal(result.conflicts, 0);
  assert.equal(result.remaining, 3);
  assert.equal(result.stoppedEarly, true);
  assert.equal(result.retryAfterMs, 3000);

  const preserved = await readOfflineSrsQueue(userId);
  assert.deepEqual(
    preserved.map((item) => item.requestId),
    [r1, r2, r3],
  );
});

test("HARDEN-02-7: client error ring buffer caps at 30 PII-free entries and NetworkStatusBanner SSRs in vi/en/zh", () => {
  clearRecentClientErrorsForTests();
  const listeners = new Map<string, Set<(ev: unknown) => void>>();
  const mockWin = {
    addEventListener: (type: string, fn: (ev: unknown) => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(fn);
      listeners.set(type, set);
    },
    removeEventListener: (type: string, fn: (ev: unknown) => void) => {
      listeners.get(type)?.delete(fn);
    },
  };

  const cleanup = installClientErrorListeners(mockWin as unknown as Window);
  for (let i = 0; i < 35; i++) {
    for (const fn of listeners.get("error") ?? []) {
      fn({ message: `Failure ${i} for learner@example.com?token=secret`, filename: "app.js" });
    }
  }
  for (const fn of listeners.get("unhandledrejection") ?? []) {
    fn({ reason: new Error("Bearer abcdef123456 failed") });
  }

  const entries = getRecentClientErrors();
  assert.equal(entries.length, 30);
  assert.equal(entries[entries.length - 1]?.kind, "unhandledrejection");
  assert.ok(!entries.some((e) => e.message.includes("learner@example.com")));
  assert.ok(!entries.some((e) => e.message.includes("abcdef123456")));
  assert.ok(!entries.some((e) => e.message.includes("token=secret")));

  cleanup();
  assert.equal(listeners.get("error")?.size ?? 0, 0);
  assert.equal(listeners.get("unhandledrejection")?.size ?? 0, 0);

  for (const locale of ["vi", "en", "zh"] as const) {
    const htmlReconnecting = renderToStaticMarkup(
      React.createElement(NetworkStatusBanner, {
        locale,
        reconnecting: true,
        maintenance: false,
      }),
    );
    assert.match(htmlReconnecting, /role="status"/);
    assert.match(htmlReconnecting, /aria-live="polite"/);
    assert.match(htmlReconnecting, /data-network-state="reconnecting"/);

    const htmlMaintenance = renderToStaticMarkup(
      React.createElement(NetworkStatusBanner, {
        locale,
        reconnecting: false,
        maintenance: true,
      }),
    );
    assert.match(htmlMaintenance, /role="status"/);
    assert.match(htmlMaintenance, /data-network-state="maintenance"/);
    assert.equal(/amber/i.test(htmlReconnecting + htmlMaintenance), false);
  }
});
