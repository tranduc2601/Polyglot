import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildVault,
  classifyResource,
} from "../scripts/build-tailieu-vault-index.mjs";

test("vault classifies the target language without confusing translations with course language", () => {
  const en = classifyResource(
    "master-packaged-english-units.md",
    "UNIT EN-A1-01: Daily life",
    "**Band:** CEFR A1\nChinese translation: 你好",
  );
  assert.equal(en.language, "en");
  assert.ok(en.levels.includes("A1-A2"));
  const zh = classifyResource(
    "chinese-units.md",
    "UNIT ZH-05-01: Business",
    "**Band:** HSK 5\nEnglish translation",
  );
  assert.equal(zh.language, "zh");
  assert.ok(zh.levels.includes("HSK4-6"));
  assert.equal(
    classifyResource("master-quantum.md", "量子 Quantum", "Quantum computing")
      .category,
    "quantum-deep-science",
  );
  assert.equal(
    classifyResource("master-exam.md", "IELTS Listening", "IELTS C1 listening")
      .category,
    "exam-testbank",
  );
});

test("vault recursively indexes all markdown with stable IDs and source hashes, without writing to inputs", async () => {
  const root = await mkdtemp(join(tmpdir(), "polyglot-vault-"));
  try {
    const input = join(root, "input");
    await mkdir(join(input, "nested"), { recursive: true });
    const text =
      "# English units\n\n## UNIT EN-A1-01: Daily life\n**Band:** CEFR A1\nReading and writing vocabulary.\n\n## UNIT EN-B2-01: Remote work\n**Band:** CEFR B2\nBusiness finance and reading.\n";
    await writeFile(join(input, "units.md"), text);
    await writeFile(
      join(input, "nested", "exam.MD"),
      "# HSK Exam\n\n## HSK 5 Listening\n听力 listening test.",
    );
    await writeFile(join(input, "ignore.txt"), "not markdown");
    const first = await buildVault({ sourceRoot: input });
    const second = await buildVault({ sourceRoot: input });
    assert.equal(first.sources.length, 2);
    assert.equal(first.revision, second.revision);
    assert.deepEqual(first.items, second.items);
    assert.equal(
      new Set(first.items.map((item) => item.id)).size,
      first.items.length,
    );
    assert.ok(first.items.some((item) => item.title.includes("Remote work")));
    assert.ok(
      first.sources.every((source) => /^[a-f0-9]{64}$/.test(source.sha256)),
    );
    assert.ok(
      first.items.every(
        (item) =>
          !item.sourcePath.includes("..") && !item.sourcePath.includes("\\"),
      ),
    );
    assert.equal(await readFile(join(input, "units.md"), "utf8"), text);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('vault rejects outputs inside the immutable source and excludes linked directories', async () => {
  const root = await mkdtemp(join(tmpdir(), 'vault-boundary-'));
  try {
    const sourceRoot = join(root, 'source'), outside = join(root, 'outside');
    await mkdir(sourceRoot);
    await mkdir(outside);
    await writeFile(join(sourceRoot, 'lesson.md'), '# Course\n\n## Local reading\nThis material belongs to the selected corpus.');
    await writeFile(join(outside, 'outside.md'), '# Outside\nThis file must not be indexed.');
    await symlink(outside, join(sourceRoot, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(buildVault({ sourceRoot, outputRoot: join(sourceRoot, 'generated') }), /outside the read-only source/);
    const result = await buildVault({ sourceRoot });
    assert.equal(result.sources.length, 1);
    assert.equal(result.sources[0].path, 'lesson.md');
    assert.ok(result.warnings.some(warning => warning.includes('Skipped symlink')));
  } finally { await rm(root, { recursive: true, force: true }); }
});
