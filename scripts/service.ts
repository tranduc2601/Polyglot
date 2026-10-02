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
const app = await factory({
  db,
  secret,
  origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  secureCookies: process.env.NODE_ENV === "production",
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
async function shutdown() {
  if (closing) return;
  closing = true;
  await app.close();
  await db?.close();
  process.exit(0);
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
