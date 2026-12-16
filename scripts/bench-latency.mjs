import Fastify from "fastify";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * q) - 1));
  return Number(sorted[idx].toFixed(3));
}

async function resolveRuntimeModules() {
  const httpDist = resolve("dist-server/packages/runtime/http.js");
  const cacheDist = resolve("dist-server/packages/runtime/cache.js");
  if (existsSync(httpDist) && existsSync(cacheDist)) {
    const [{ createService }, { createAppCache }] = await Promise.all([
      import(pathToFileURL(httpDist).href),
      import(pathToFileURL(cacheDist).href),
    ]);
    return { createService, createAppCache, runtimeBacked: true };
  }
  return {
    createService: (name) =>
      Fastify({ logger: false }),
    createAppCache: () => ({
      async getOrSet(_key, loader) {
        return loader();
      },
    }),
    runtimeBacked: false,
  };
}

/**
 * Non-hanging in-process latency benchmark reporting throughput, P50/P95/P99,
 * max tail latency, and runtime `/metrics` histogram verification.
 */
export async function runLatencyBench(options = {}) {
  const iterations = Math.max(20, Math.trunc(options.iterations ?? 200));
  const resolved =
    options.createService && options.createAppCache
      ? {
          createService: options.createService,
          createAppCache: options.createAppCache,
          runtimeBacked: true,
        }
      : await resolveRuntimeModules();

  const app = resolved.createService("bench-latency");
  const cache = resolved.createAppCache({
    name: "bench",
    maxEntries: 64,
    defaultTtlMs: 30_000,
  });

  let loaderCalls = 0;
  app.get("/v1/bench/catalog", async () => {
    const items = await cache.getOrSet("catalog", async () => {
      loaderCalls += 1;
      return Array.from({ length: 24 }, (_, idx) => ({
        id: `course-${idx + 1}`,
        level: (idx % 6) + 1,
      }));
    });
    return { data: items };
  });

  const latenciesMs = [];
  const startedWall = performance.now();
  try {
    for (let i = 0; i < iterations; i++) {
      const t0 = performance.now();
      const res = await app.inject({ method: "GET", url: "/v1/bench/catalog" });
      if (res.statusCode !== 200) {
        throw new Error(`Unexpected status ${res.statusCode} during benchmark`);
      }
      latenciesMs.push(performance.now() - t0);
    }
    const elapsedMs = Math.max(0.1, performance.now() - startedWall);
    const sorted = [...latenciesMs].sort((a, b) => a - b);

    let metricsVerified = false;
    if (resolved.runtimeBacked) {
      const metricsRes = await app.inject({ method: "GET", url: "/metrics" });
      if (metricsRes.statusCode === 200) {
        const body = metricsRes.json();
        const routeRow = body?.data?.routes?.find((r) =>
          String(r.route).includes("/v1/bench/catalog"),
        );
        metricsVerified =
          typeof routeRow?.p50Ms === "number" &&
          typeof routeRow?.p95Ms === "number" &&
          typeof routeRow?.p99Ms === "number";
      }
    }

    return {
      ok: true,
      runtimeBacked: resolved.runtimeBacked,
      iterations,
      loaderCalls,
      totalMs: Number(elapsedMs.toFixed(2)),
      throughputRps: Math.round((iterations / elapsedMs) * 1000),
      p50Ms: quantile(sorted, 0.5),
      p95Ms: quantile(sorted, 0.95),
      p99Ms: quantile(sorted, 0.99),
      maxMs: quantile(sorted, 1),
      metricsVerified,
    };
  } finally {
    await app.close();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const result = await runLatencyBench();
  console.log(JSON.stringify(result, null, 2));
}
