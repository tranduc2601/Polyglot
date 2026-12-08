import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import pg from "pg";
if (existsSync(".env")) loadEnvFile(".env");
const container = "polyglot-local-postgres-1";
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8", windowsHide: true });
const details = JSON.parse(docker("inspect", container))[0];
if (details.Config.Labels["com.docker.compose.project"] !== "polyglot-local")
  throw new Error("Refusing an unrelated Docker container.");
const id = randomUUID().replaceAll("-", "");
mkdirSync(resolve("backups"), { recursive: true });

const targets = [
  {
    name: "identity",
    verifySql: "SELECT (SELECT count(*)::integer FROM users) AS users, (SELECT count(*)::integer FROM sessions) AS sessions",
    assertResult: () => {},
  },
  {
    name: "learning",
    verifySql: "SELECT (SELECT count(*)::integer FROM courses) AS courses,(SELECT count(*)::integer FROM lessons) AS lessons,(SELECT count(*)::integer FROM enrollments) AS enrollments",
    assertResult: (counts) => {
      if (counts.courses < 2 || counts.lessons < 7)
        throw new Error("Restored learning seed data missing");
    },
  },
  {
    name: "community",
    verifySql: "SELECT (SELECT count(*)::integer FROM matches) AS matches",
    assertResult: () => {},
  },
  {
    name: "tutor",
    verifySql: "SELECT (SELECT count(*)::integer FROM saved_resources) AS saved_resources",
    assertResult: () => {},
  },
];

const results = [];
for (const entry of targets) {
  const database = `restore_check_${entry.name}_${id}`;
  if (!/^restore_check_[a-z]+_[0-9a-f]{32}$/.test(database))
    throw new Error("Invalid scratch database.");
  const remote = `/tmp/polyglot-${entry.name}-${id}.dump`;
  const target = resolve("backups", `${entry.name}-${id}.dump`);
  const url = new URL(`postgresql://postgres@127.0.0.1:5448/${database}`);
  url.password = process.env.LOCAL_DB_PASSWORD ?? "";
  const client = new pg.Client({ connectionString: url.toString() });
  try {
    docker("exec", container, "pg_dump", "-U", "postgres", "-Fc", "-f", remote, entry.name);
    docker("cp", `${container}:${remote}`, target);
    docker("exec", container, "createdb", "-U", "postgres", database);
    docker(
      "exec",
      container,
      "pg_restore",
      "-U",
      "postgres",
      "--no-owner",
      "--exit-on-error",
      "-d",
      database,
      remote,
    );
    await client.connect();
    const actual = (await client.query("SELECT current_database() AS name")).rows[0].name;
    if (actual !== database) throw new Error(`Restore target changed for ${entry.name}.`);
    const counts = (await client.query(entry.verifySql)).rows[0];
    entry.assertResult(counts);
    results.push({ database: entry.name, backup: target, restoreTarget: database, verified: counts });
  } finally {
    await client.end().catch(() => {});
    try {
      docker("exec", container, "dropdb", "-U", "postgres", "--if-exists", database);
    } catch {}
    try {
      docker("exec", container, "rm", "-f", "--", remote);
    } catch {}
  }
}
console.log(JSON.stringify({ verifiedAt: new Date().toISOString(), databases: results }));
