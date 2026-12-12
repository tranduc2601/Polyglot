import { existsSync, appendFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { loadEnvFile } from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { startLocalTutor } from "./local-tutor.mjs";
import { checkDevStartup } from "./dev-preflight.ts";

async function main() {
  try {
    const reuse = await checkDevStartup({
      identity: 4101,
      learning: 4102,
      community: 4103,
      tutor: 4104,
      gateway: 4100,
      ...(process.argv.includes("--no-web") ? {} : { web: 5173 }),
    });
    if (reuse) {
      console.log("Polyglot is already running: http://localhost:5173");
      console.log(
        "Gateway: http://localhost:4100 — all services ready. Reusing the current instance.",
      );
      return;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  if (existsSync(".env")) loadEnvFile(".env");
  process.env.ZERO_START_BOOT_ENABLED ??= "1";
  if (!process.env.INTERNAL_SECRET) {
    const secret = randomBytes(48).toString("hex");
    appendFileSync(".env", `\nINTERNAL_SECRET=${secret}\n`);
    process.env.INTERNAL_SECRET = secret;
  }
  if (!process.env.LOCAL_DB_PASSWORD) {
    process.env.LOCAL_DB_PASSWORD = randomBytes(32).toString("hex");
    appendFileSync(
      ".env",
      `LOCAL_DB_PASSWORD=${process.env.LOCAL_DB_PASSWORD}\n`,
    );
    for (const role of ["IDENTITY", "LEARNING", "COMMUNITY", "TUTOR"]) {
      const key = `${role}_DB_PASSWORD`;
      if (!process.env[key]) {
        process.env[key] = randomBytes(32).toString("hex");
        appendFileSync(".env", `${key}=${process.env[key]}\n`);
      }
    }
  }
  if (process.argv.includes("--postgres")) {
    for (const name of ["identity", "learning", "community", "tutor"]) {
      const rolePassword =
        process.env[`${name.toUpperCase()}_DB_PASSWORD`] ??
        process.env.LOCAL_DB_PASSWORD;
      process.env[`${name.toUpperCase()}_DATABASE_URL`] ??=
        `postgresql://${name}:${encodeURIComponent(rolePassword)}@127.0.0.1:5448/${name}`;
    }
  }
  const children = [];
  let stopping = false;
  await startLocalTutor(process.env, (child) => children.push(child));
  function start(args, label) {
    const child = spawn(process.execPath, args, {
      stdio: "inherit",
      env: process.env,
      windowsHide: true,
    });
    children.push(child);
    child.on("exit", (code) => {
      if (!stopping && code !== 0) {
        console.error(
          `${label} exited (${code}). Other services remain visible through /api/v1/status.`,
        );
      }
    });
    return child;
  }
  const requested = process.argv
    .find((arg) => arg.startsWith("--services="))
    ?.split("=")[1]
    ?.split(",");
  const domains = ["identity", "learning", "community", "tutor"].filter(
    (name) =>
      existsSync(`apps/${name}/app.ts`) &&
      (!requested || requested.includes(name)),
  );
  const ports = {
    identity: 4101,
    learning: 4102,
    community: 4103,
    tutor: 4104,
  };
  await Promise.all(
    domains.map(async (name) => {
      const child = start(["--import", "tsx", "scripts/service.ts", name], name);
      for (let attempt = 0; attempt < 80; attempt++) {
        if (child.exitCode !== null) break;
        try {
          if (
            (
              await fetch(`http://127.0.0.1:${ports[name]}/health/ready`, {
                signal: AbortSignal.timeout(500),
              })
            ).ok
          )
            break;
        } catch {}
        await delay(250);
      }
    }),
  );
  start(["--import", "tsx", "scripts/service.ts", "gateway"], "gateway");
  if (
    existsSync("apps/web/vite.config.ts") &&
    !process.argv.includes("--no-web")
  ) {
    start(
      [
        "node_modules/vite/bin/vite.js",
        "--config",
        "apps/web/vite.config.ts",
        "--host",
        "127.0.0.1",
      ],
      "web",
    );
  }
  console.log("Gateway: http://localhost:4100 — status: /api/v1/status");
  if (existsSync("apps/web/vite.config.ts"))
    console.log("Web: http://localhost:5173");
  function shutdown() {
    if (stopping) return;
    stopping = true;
    for (const child of children)
      if (child.exitCode === null) child.kill("SIGTERM");
    setTimeout(() => process.exit(0), 1000).unref();
  }
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

await main();
