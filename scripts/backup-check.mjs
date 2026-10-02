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
const id = randomUUID().replaceAll("-", ""),
  database = `restore_check_${id}`;
if (!/^restore_check_[0-9a-f]{32}$/.test(database))
  throw new Error("Invalid scratch database.");
const remote = `/tmp/polyglot-learning-${id}.dump`,
  target = resolve("backups", `learning-${id}.dump`);
mkdirSync(resolve("backups"), { recursive: true });
docker(
  "exec",
  container,
  "pg_dump",
  "-U",
  "postgres",
  "-Fc",
  "-f",
  remote,
  "learning",
);
docker("cp", `${container}:${remote}`, target);
docker("exec", container, "createdb", "-U", "postgres", database);
const url = new URL(`postgresql://postgres@127.0.0.1:5448/${database}`);
url.password = process.env.LOCAL_DB_PASSWORD ?? "";
const client = new pg.Client({ connectionString: url.toString() });
try {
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
  const actual = (await client.query("SELECT current_database() AS name"))
    .rows[0].name;
  if (actual !== database) throw new Error("Restore target changed.");
  const counts = (
    await client.query(
      "SELECT (SELECT count(*)::integer FROM courses) AS courses,(SELECT count(*)::integer FROM lessons) AS lessons,(SELECT count(*)::integer FROM enrollments) AS enrollments",
    )
  ).rows[0];
  if (counts.courses < 2 || counts.lessons < 7)
    throw new Error("Restored seed data missing");
  console.log(
    JSON.stringify({
      backup: target,
      restoreTarget: database,
      verified: counts,
    }),
  );
} finally {
  await client.end();
  docker("exec", container, "dropdb", "-U", "postgres", database);
  docker("exec", container, "rm", "--", remote);
}
