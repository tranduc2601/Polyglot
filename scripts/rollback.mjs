import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const VALID_TAG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function parseRollbackArgs(args = process.argv.slice(2)) {
  const tagArg = args.find((a) => a.startsWith("--to-tag="))?.slice("--to-tag=".length) ?? "";
  if (!VALID_TAG_RE.test(tagArg)) {
    throw new Error("Provide a valid --to-tag=<release-tag> (alphanumeric, '.', '_', '-').");
  }
  const dryRun = args.includes("--dry-run");
  const verifyUrl = args.find((a) => a.startsWith("--verify-url="))?.slice("--verify-url=".length) ?? "http://127.0.0.1:8088";
  const timeoutSec = Math.max(5, Math.min(300, Number(args.find((a) => a.startsWith("--timeout-sec="))?.slice("--timeout-sec=".length) ?? "60") || 60));
  return { tag: tagArg, dryRun, verifyUrl: verifyUrl.replace(/\/+$/, ""), timeoutSec };
}

export async function runRollback(args = process.argv.slice(2)) {
  const opts = parseRollbackArgs(args);
  const composeArgs = [
    "compose",
    "-f",
    "infra/compose.yaml",
    "-f",
    "infra/compose.app.yaml",
    "up",
    "-d",
    "--no-build",
  ];

  if (opts.dryRun) {
    return {
      ok: true,
      dryRun: true,
      targetTag: opts.tag,
      composeCommand: `docker ${composeArgs.join(" ")}`,
      env: { POLYGLOT_IMAGE_TAG: opts.tag },
      verifyEndpoints: [`${opts.verifyUrl}/healthz`, `${opts.verifyUrl}/api/v1/status`],
    };
  }

  execFileSync("docker", composeArgs, {
    stdio: "inherit",
    env: { ...process.env, POLYGLOT_IMAGE_TAG: opts.tag },
  });

  const deadline = Date.now() + opts.timeoutSec * 1000;
  let lastError = "Timed out waiting for rollback health verification.";
  while (Date.now() < deadline) {
    try {
      const [edge, api] = await Promise.all([
        fetch(`${opts.verifyUrl}/healthz`, { signal: AbortSignal.timeout(2000), redirect: "error" }),
        fetch(`${opts.verifyUrl}/api/v1/status`, { signal: AbortSignal.timeout(2000), redirect: "error" }),
      ]);
      if (edge.ok && api.ok) {
        const body = await api.json();
        if (body?.data?.healthy === true) {
          return {
            ok: true,
            dryRun: false,
            targetTag: opts.tag,
            status: body.data,
          };
        }
        lastError = `Degraded services after rollback: ${(body?.data?.degraded ?? []).join(", ")}`;
      } else {
        lastError = `Health check HTTP status: edge=${edge.status} api=${api.status}`;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Rollback verification failed: ${lastError}`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runRollback();
  console.log(JSON.stringify(result, null, 2));
}
