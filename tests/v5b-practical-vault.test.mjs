import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildVault } from "../scripts/build-tailieu-vault-index.mjs";

for (const cycle of [27, 28]) test(`cycle-${cycle} packaged units become searchable source-linked course supplements`, async () => {
  const root = await mkdtemp(join(tmpdir(), "v5b-practical-"));
  try {
    const input = join(root, "input"), output = join(root, "output");
    await mkdir(input);
    const source = "# Practical\n## UNIT EN-A2-TRAVEL-01: Airport\n- **Course ID:** `en-a2`\n### Reading Passage\n**English Original:**\n> May I see your passport, please?\n**Vietnamese Aligned Translation:**\n> Xin cho tôi xem hộ chiếu.\n### Core Vocabulary\n| Term | IPA | Vietnamese | English |\n| --- | --- | --- | --- |\n| passport | /ˈpɑːspɔːt/ | hộ chiếu | travel document |\n";
    const name = `master-packaged-practical-cycle-${cycle}.md`;
    await writeFile(join(input, name), source);
    const catalog = await buildVault({ sourceRoot: input, outputRoot: output });
    const manifest = JSON.parse(await readFile(join(output, "lessons.json"), "utf8"));
    assert.equal(manifest.lessons.length, 1);
    const lesson = manifest.lessons[0];
    assert.equal(lesson.courseId, "en-a2");
    assert.equal(lesson.text, "May I see your passport, please?");
    assert.ok(lesson.questions.length > 0);
    assert.ok(catalog.items.some(item => item.id === lesson.vaultSource.resourceId));
    assert.equal(lesson.vaultSource.sourceHash, catalog.sources[0].sha256);
    assert.equal(lesson.provenance.kind, "AI-SYNTHESIZED");
    assert.deepEqual(lesson.provenance.reviewedLocales, []);
    assert.equal(await readFile(join(input, name), "utf8"), source);
  } finally { await rm(root, {recursive:true,force:true}); }
});
