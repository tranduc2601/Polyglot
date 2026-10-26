import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  createVaultStore,
  registerVaultRoutes,
} from "../apps/learning/vault.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";

async function vaultFixture() {
  const root = await mkdtemp(join(tmpdir(), "vault-search-"));
  await mkdir(join(root, "documents"));
  const sourceHash = "a".repeat(64);
  const items = Array.from({ length: 12 }, (_, i) => ({
    id: `vault-${i.toString(16).padStart(24, "0")}`,
    title: `Giao tiếp English ${i}`,
    kind: "section",
    language: i < 9 ? "en" : "zh",
    level: i < 9 ? "A1-A2" : "HSK4-6",
    levels: [i < 9 ? "A1-A2" : "HSK4-6"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["reading", "vocabulary"],
    sourceId: "doc-fixture",
    sourcePath: "fixture.md",
    sourceHash,
    startLine: 1,
    endLine: 2,
    excerpt: "Giao tiếp English",
    searchText: `giao tiep english ${i}`,
  }));
  await writeFile(
    join(root, "documents", `${sourceHash}.md`),
    "# Local lesson\nReading fixture.",
  );
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision: "b".repeat(64), items }),
  );
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) };
}

test("vault service: intersect facets, accent-insensitive search, bounded disjoint pages and no internal search fields", async (t) => {
  const fixture = await vaultFixture();
  t.after(fixture.cleanup);
  const store = createVaultStore(fixture);
  const first = await store.search({
    q: "English",
    language: ["en"],
    pageSize: 3,
  });
  assert.ok(first.total > 3);
  assert.equal(first.items.length, 3);
  assert.ok(first.items.every((item) => item.language === "en"));
  assert.equal("searchText" in first.items[0]!, false);
  const second = await store.search({
    q: "English",
    language: ["en"],
    page: 2,
    pageSize: 3,
  });
  assert.ok(
    second.items.every(
      (item) => !first.items.some((previous) => previous.id === item.id),
    ),
  );
  assert.deepEqual(
    (await store.search({ q: "giao tiếp" })).items.map((item) => item.id),
    (await store.search({ q: "giao tiep" })).items.map((item) => item.id),
  );
  const filtered = await store.search({
    language: ["zh"],
    level: ["HSK4-6"],
    skillTags: ["reading"],
    pageSize: 100,
  });
  assert.ok(filtered.total > 0);
  assert.ok(
    filtered.items.every(
      (item) =>
        item.language === "zh" &&
        item.levels.includes("HSK4-6") &&
        item.skillTags.includes("reading"),
    ),
  );
  for (const query of [
    { pageSize: 101 },
    { page: 0 },
    { q: "x".repeat(161) },
    { language: ["bad"] },
  ]) {
    await assert.rejects(store.search(query as never), {
      code: "INVALID_INPUT",
    });
  }
  const detail = await store.resource(first.items[0]!.id);
  assert.ok(detail.markdown.length > 0);
  assert.equal(detail.sourceHash, first.items[0]!.sourceHash);
  assert.ok(!detail.markdown.includes("file:///"));
  await assert.rejects(store.resource("../../outside"), {
    code: "VAULT_RESOURCE_NOT_FOUND",
  });
});

test("vault HTTP: authentication and schema bounds; unavailable index has controlled 503", async (t) => {
  const fixture = await vaultFixture();
  t.after(fixture.cleanup);
  const app = createService("vault-fixture");
  const secret = "vault-local-test-secret";
  authorizeRequests(app, secret, async (principal) => principal);
  registerVaultRoutes(app, secret, createVaultStore(fixture));
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  try {
    assert.equal((await app.inject("/v1/vault")).statusCode, 401);
    const response = await app.inject({
      url: "/v1/vault?language=en&pageSize=2",
      headers,
    });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().data.items.length, 2);
    assert.equal(response.headers["cache-control"], "private, no-store");
    for (const query of [
      "pageSize=101",
      "language=invalid",
      "extra=1",
      "page=-1",
    ])
      assert.equal(
        (await app.inject({ url: `/v1/vault?${query}`, headers })).statusCode,
        400,
      );
  } finally {
    await app.close();
  }
  const missing = createVaultStore({ root: join(tmpdir(), randomUUID()) });
  await assert.rejects(missing.search({}), {
    code: "VAULT_UNAVAILABLE",
    status: 503,
  });
});

test("vault service refuses a generated catalog containing untrusted document filenames", async () => {
  const root = await mkdtemp(join(tmpdir(), "vault-bad-"));
  try {
    await mkdir(join(root, "documents"));
    await writeFile(
      join(root, "catalog.json"),
      JSON.stringify({
        schemaVersion: 1,
        revision: "x",
        sources: [],
        items: [
          {
            id: "vault-123456789012345678901234",
            sourceHash: "../../host-file",
            searchText: "x",
          },
        ],
      }),
    );
    await assert.rejects(createVaultStore({ root }).search({}), {
      code: "VAULT_UNAVAILABLE",
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
