import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityRepository } from "../apps/identity/repository.js";
if (existsSync(".env")) loadEnvFile(".env");
const email = process.argv.find((arg) => arg.startsWith("--email="))?.slice(8);
if (!email)
  throw new Error(
    "Supply --email=your-admin-email. The command only creates a NEW account.",
  );
const postgres = process.argv.includes("--postgres");
let url = process.env.IDENTITY_DATABASE_URL;
if (postgres && !url) {
  if (!process.env.LOCAL_DB_PASSWORD)
    throw new Error("Local DB is not initialized.");
  const u = new URL("postgresql://identity@127.0.0.1:5448/identity");
  u.password = process.env.LOCAL_DB_PASSWORD;
  url = u.toString();
}
const db = await openDatabase({
  name: "identity",
  dataDir: resolve(".data"),
  postgresUrl: url,
});
try {
  const repository = await createIdentityRepository(db);
  const password = randomBytes(24).toString("base64url");
  const result = await repository.register({
    email,
    name: "Platform administrator",
    password,
    uiLocale: "vi",
  });
  await db.transaction(async (tx) => {
    await tx.query("UPDATE users SET role='admin' WHERE id=$1", [
      result.user.id,
    ]);
    await tx.query("UPDATE sessions SET revoked_at=now() WHERE user_id=$1", [
      result.user.id,
    ]);
    await tx.query(
      "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$2,$3)",
      [randomUUID(), result.user.id, "local.admin.bootstrap"],
    );
  });
  await mkdir(".data", { recursive: true });
  const path = resolve(".data", `admin-${result.user.id}.txt`);
  await writeFile(
    path,
    `Email: ${email}\nPassword: ${password}\nLocal administrator bootstrap only. Keep private and delete after transferring to a password manager.\n`,
    { mode: 0o600 },
  );
  console.log(
    `Administrator created. Private credentials saved to ${path}. No password printed or committed.`,
  );
} finally {
  await db.close();
}
