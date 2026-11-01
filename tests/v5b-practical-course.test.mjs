import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLegacyLearningApp } from "./fixtures/legacy-curriculum.js";
import { installVaultLessons } from "../apps/learning/vault-lessons.js";
import { parsePackagedUnits } from "../scripts/compile-vault-lessons.mjs";

test("cycle-27 and cycle-28 units install as optional supplements in their real courses", async () => {
  const units = [];
  for (const cycle of [27, 28]) {
    const name = `master-packaged-practical-cycle-${cycle}.md`;
    const bytes = await readFile(new URL(`../../../TaiLieu/${name}`, import.meta.url));
    const sourceHash = createHash("sha256").update(bytes).digest("hex");
    units.push(...parsePackagedUnits(bytes.toString("utf8"), name, sourceHash));
  }
  assert.equal(units.length, 4);
  const db = await openDatabase({name:`v5b-practical-${randomUUID()}`});
  const secret = "v5b-isolated-test-secret-only";
  const app = await createLegacyLearningApp({db, secret, authorize: async principal => principal});
  const principal = {userId:randomUUID(), sessionId:randomUUID(), role:"learner"};
  const headers = {authorization:`Bearer ${signAssertion(principal, secret)}`};
  try {
    assert.equal(await installVaultLessons(db, units), 4);
    for (const lesson of units) {
      const response = await app.inject({url:`/v1/courses/${lesson.courseId}/supplemental-lessons`, headers});
      assert.equal(response.statusCode, 200);
      const item = response.json().data.items.find(entry => entry.id === lesson.id);
      assert.ok(item);
      assert.equal(item.optional, true);
      assert.equal(item.sourceResourceId, lesson.vaultSource.resourceId);
    }
  } finally { await app.close(); await db.close(); }
});
