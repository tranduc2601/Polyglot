import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVaultStore } from "../apps/learning/vault.js";

test("VaultStore excludes internal progress/meta files and sanitizes public excerpts", async () => {
  const dir = await mkdtemp(join(tmpdir(), "vault-round2-"));
  const rev = "a".repeat(64);
  const hash = "b".repeat(64);
  try {
    await writeFile(
      join(dir, "catalog.json"),
      JSON.stringify({
        schemaVersion: 1,
        revision: rev,
        items: [
          {
            id: "vault-" + "1".repeat(24),
            title: "Perpetual Progress Log",
            kind: "document",
            language: "vi",
            level: "C1-C2",
            levels: ["C1-C2"],
            inferredLevel: false,
            category: "tech-ai-semiconductor",
            skillTags: ["reading"],
            sourceId: "src-meta-1",
            sourcePath: "TaiLieu/content-research-progress.md",
            sourceHash: hash,
            startLine: 1,
            endLine: 40,
            excerpt: "[▶ PERPETUAL GOAL ACTIVE] Chế độ vận hành: /goal VĨNH VIỄN D:\\Desktop\\t-i-2\\TaiLieu\\",
            searchText: "perpetual goal active",
          },
          {
            id: "vault-" + "2".repeat(24),
            title: "README internal",
            kind: "document",
            language: "en",
            level: "A1-A2",
            levels: ["A1-A2"],
            inferredLevel: false,
            category: "general-foundation",
            skillTags: ["reading"],
            sourceId: "src-meta-2",
            sourcePath: "TaiLieu/README.md",
            sourceHash: hash,
            startLine: 1,
            endLine: 10,
            excerpt: "Internal notes",
            searchText: "readme internal",
          },
          {
            id: "vault-" + "3".repeat(24),
            title: "Semiconductor Crystal Lattice",
            kind: "document",
            language: "trilingual",
            level: "C1-C2",
            levels: ["C1-C2"],
            inferredLevel: false,
            category: "tech-ai-semiconductor",
            skillTags: ["reading", "vocabulary"],
            sourceId: "src-tech-1",
            sourcePath: "TaiLieu/tech/semiconductor-crystal.md",
            sourceHash: hash,
            startLine: 1,
            endLine: 120,
            excerpt:
              "--- - Document ID: MONO-3D-01 - Tập phân loại: Tech [PROVENANCE: AI-SYNTHESIZED] | Term | Meaning | | :--- | :--- | | $1T\\text{-TaS}_2$ | Quantum material from D:\\Desktop\\t-i-2\\TaiLieu\\ |",
            searchText: "semiconductor crystal lattice",
          },
        ],
      }),
      "utf8",
    );

    const store = createVaultStore({ root: dir });
    const result = await store.search({ page: 1, pageSize: 20 });
    assert.equal(result.total, 1, "should exclude progress and README meta files");
    assert.equal(result.items.length, 1);
    const item = result.items[0]!;
    assert.equal(item.title, "Semiconductor Crystal Lattice");
    assert.ok(!item.excerpt.includes("Document ID:"), "must strip YAML Document ID");
    assert.ok(!item.excerpt.includes("PROVENANCE:"), "must strip provenance tag");
    assert.ok(!item.excerpt.includes("D:\\Desktop"), "must strip Windows path");
    assert.ok(!item.excerpt.includes("|"), "must strip markdown pipe table syntax");
    assert.ok(!item.excerpt.includes("$"), "must strip raw LaTeX $ delimiters");
    assert.ok(item.excerpt.includes("Quantum material"), "must preserve meaningful content");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("Round 2 Web UI eliminates THREE.Clock, amber tokens, and CSS anti-patterns", async () => {
  const srcRoot = join(process.cwd(), "apps", "web", "src");
  const entries = await readdir(srcRoot, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const file = join(srcRoot, entry.name);
    const content = await readFile(file, "utf8");
    if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      assert.ok(!content.includes("THREE.Clock"), `${entry.name} must not use deprecated THREE.Clock`);
      const sanitized =
        entry.name === "app-icons.tsx"
          ? content.replace(/^\s*amber:\s*"#F59E0B",?\s*$/m, "")
          : content;
      assert.ok(!/#(?:F59E0B|D97706)/i.test(sanitized), `${entry.name} must not use amber hexes`);
    }
    if (entry.name.endsWith(".css")) {
      assert.ok(!/#(?:F59E0B|D97706|FBBF24|FCD34D)|245,\s*158,\s*11/i.test(content), `${entry.name} must not use amber hexes`);
      assert.ok(!/border-left:\s*[3-9]px\s+solid/i.test(content), `${entry.name} must not have side-tab thick left border`);
      assert.ok(!/background-clip:\s*text/i.test(content), `${entry.name} must not use background-clip: text`);
    }
  }
  const spatialWorld = await readFile(join(srcRoot, "spatial-world.tsx"), "utf8");
  assert.ok(spatialWorld.includes("<ThemePicker"), "SpatialWorld must include ThemePicker in 3D HUD");
});
