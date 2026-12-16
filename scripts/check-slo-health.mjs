import Fastify from "fastify";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

async function runSelfCheckTarget() {
  const httpDist = resolve("dist-server/packages/runtime/http.js");
  if (existsSync(httpDist)) {
    const { createService } = await import(pathToFileURL(httpDist).href);
    const app = createService("slo-self-check");
    app.get("/v1/ping", async () => ({ ok: true }));
    await app.inject({ method: "GET", url: "/v1/ping" });
    return {
      close: () => app.close(),
      fetchJson: async (path, headers) => {
        const res = await app.inject({ method: "GET", url: path, headers });
        return { ok: res.statusCode < 400, status: res.statusCode, body: res.json() };
      },
    };
  }
  const app = Fastify({ logger: false });
  app.get("/health/live", async () => ({ data: { status: "alive" } }));
  app.get("/health/ready", async () => ({ data: { status: "ready" } }));
  app.get("/metrics", async () => ({
    data: {
      routes: [{ route: "GET /v1/ping", requests: 1, serverErrors: 0, p99Ms: 1 }],
    },
  }));
  return {
    close: () => app.close(),
    fetchJson: async (path, headers) => {
      const res = await app.inject({ method: "GET", url: path, headers });
      return { ok: res.statusCode < 400, status: res.statusCode, body: res.json() };
    },
  };
}

/**
 * Evaluates `/health/live`, `/health/ready`, and `/metrics` against Polyglot SLO thresholds:
 * availability, max error ratio (<=0.01), and max route P99 latency (<=1000ms).
 */
export async function checkSloHealth(options = {}) {
  const maxErrorRatio = Number(options.maxErrorRatio ?? 0.01);
  const maxP99Ms = Number(options.maxP99Ms ?? 1000);
  const internalKey = options.internalKey ?? process.env.INTERNAL_SECRET;
  const headers = internalKey ? { "x-internal-key": internalKey } : undefined;

  let cleanup;
  let fetchJson;
  if (options.baseUrl) {
    const base = String(options.baseUrl).replace(/\/+$/, "");
    fetchJson = async (path, hdrs) => {
      const res = await fetch(`${base}${path}`, {
        headers: hdrs,
        signal: AbortSignal.timeout(3000),
      });
      return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
    };
  } else {
    const target = await runSelfCheckTarget();
    cleanup = target.close;
    fetchJson = target.fetchJson;
  }

  try {
    const [live, ready, metrics] = await Promise.all([
      fetchJson("/health/live"),
      fetchJson("/health/ready"),
      fetchJson("/metrics", headers),
    ]);
    const routes = Array.isArray(metrics.body?.data?.routes) ? metrics.body.data.routes : [];
    const totalRequests = routes.reduce((acc, r) => acc + Number(r.requests ?? 0), 0);
    const totalErrors = routes.reduce((acc, r) => acc + Number(r.serverErrors ?? 0), 0);
    const worstP99Ms = routes.reduce(
      (max, r) => Math.max(max, Number(r.p99Ms ?? r.p95ApproxMs ?? 0)),
      0,
    );
    const errorRatio = totalRequests > 0 ? totalErrors / totalRequests : 0;

    const breaches = [];
    if (!live.ok) breaches.push(`liveness_failed:${live.status}`);
    if (!ready.ok) breaches.push(`readiness_failed:${ready.status}`);
    if (!metrics.ok) breaches.push(`metrics_failed:${metrics.status}`);
    if (errorRatio > maxErrorRatio) breaches.push(`error_ratio:${errorRatio.toFixed(4)}`);
    if (worstP99Ms > maxP99Ms) breaches.push(`p99_ms:${worstP99Ms}`);

    return {
      ok: breaches.length === 0,
      checkedAt: new Date().toISOString(),
      liveOk: live.ok,
      readyOk: ready.ok,
      metricsOk: metrics.ok,
      totalRequests,
      totalErrors,
      errorRatio: Number(errorRatio.toFixed(4)),
      worstP99Ms,
      breaches,
    };
  } finally {
    if (cleanup) await cleanup();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const urlArg = process.argv.find((a) => a.startsWith("--base-url="))?.slice(11);
  const result = await checkSloHealth(urlArg ? { baseUrl: urlArg } : {});
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
