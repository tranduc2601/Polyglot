import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

test("vault revision identifies changed derived metadata for identical source bytes", async () => {
  const root = await mkdtemp(join(tmpdir(), "v5b-vault-revision-"));
  try {
    const sourceRoot = join(root, "input");
    await mkdir(sourceRoot);
    await writeFile(join(sourceRoot, "lesson.md"), "# Everyday lesson\n\n## Conversation\nThis is a sufficiently long dialogue for learners to read.\n");
    const compiler = await readFile(resolve("scripts/build-tailieu-vault-index.mjs"), "utf8");
    const altered = compiler.replace('"core-communication";', '"business-finance-law";');
    assert.notEqual(altered, compiler);
    const helper = await readFile(resolve("scripts/compile-vault-lessons.mjs"), "utf8");
    const catalogs = [];
    for (const [name, code] of [["old", compiler], ["new", altered]]) {
      const dir = join(root, name);
      await mkdir(dir);
      await writeFile(join(dir, "build-tailieu-vault-index.mjs"), code);
      await writeFile(join(dir, "compile-vault-lessons.mjs"), helper);
      const module = await import(pathToFileURL(join(dir, "build-tailieu-vault-index.mjs")).href);
      catalogs.push(await module.buildVault({ sourceRoot }));
    }
    assert.notEqual(catalogs[0].items[0].category, catalogs[1].items[0].category);
    assert.notEqual(catalogs[0].revision, catalogs[1].revision);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
