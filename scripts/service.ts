import { resolve } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";

const name = process.argv[2];
const ports: Record<string, number> = {
  identity: 4101,
  learning: 4102,
  community: 4103,
  tutor: 4104,
  gateway: 4100,
};
if (!name || !ports[name])
  throw new Error("Choose identity, learning, community, tutor or gateway.");
const secret = process.env.INTERNAL_SECRET;
if (!secret || secret.length < 32)
  throw new Error(
    "INTERNAL_SECRET must have at least 32 characters. Run npm run dev to initialize local configuration.",
  );
const db =
  name === "gateway"
    ? undefined
    : await openDatabase({
        name,
        dataDir: resolve(".data"),
        postgresUrl: process.env[`${name.toUpperCase()}_DATABASE_URL`],
      });
const module = await import(`../apps/${name}/app.js`);
const factory = module[`create${name[0]!.toUpperCase()}${name.slice(1)}App`];
const trustProxyEnv = process.env.TRUST_PROXY_CIDRS?.trim();
const trustProxy = trustProxyEnv
  ? trustProxyEnv
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
  : undefined;
const app = await factory({
  db,
  secret,
  origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  secureCookies: process.env.NODE_ENV === "production",
  internalMetricsAuth: true,
  requireInternalLogout: true,
  ...(trustProxy?.length ? { trustProxy } : {}),
  services: Object.fromEntries(
    ["identity", "learning", "community", "tutor"].map((service) => [
      service,
      process.env[`${service.toUpperCase()}_URL`] ??
        `http://127.0.0.1:${ports[service]}`,
    ]),
  ),
});
await app.listen({
  port: Number(process.env.PORT ?? ports[name]),
  host: process.env.HOST ?? "127.0.0.1",
});
console.log(
  `${name}: ready on ${process.env.PORT ?? ports[name]} (${db?.mode ?? "gateway"})`,
);
let closing = false;
async function shutdown(initialExit = 0) {
  if (closing) return;
  closing = true;
  const forced = setTimeout(() => process.exit(1), 10000);
  forced.unref();
  let exitCode = initialExit;
  try {
    await app.close();
  } catch (err) {
    console.error(`${name}: error closing HTTP server`, err);
    exitCode = 1;
  }
  try {
    await db?.close();
  } catch (err) {
    console.error(`${name}: error closing database`, err);
    exitCode = 1;
  }
  clearTimeout(forced);
  process.exit(exitCode);
}
process.on("SIGINT", () => void shutdown(0));
process.on("SIGTERM", () => void shutdown(0));
process.on("unhandledRejection", (reason) => {
  console.error(`${name}: unhandled rejection`, reason);
  void shutdown(1);
});
process.on("uncaughtException", (err) => {
  console.error(`${name}: uncaught exception`, err);
  void shutdown(1);
});
