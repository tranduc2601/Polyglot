import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

test("catalog revision changes when compiler behavior changes with identical sources", async () => {
  const root = await mkdtemp(join(resolve(".data"), "v5b-catalog-"));
  try {
    const source = join(root, "source");
    await mkdir(source);
    const items = Array.from({ length: 8 }, (_, index) => `${index + 1}. Pick an answer.\nA. Yes\nB. No\nKey: A`).join("\n");
    await writeFile(join(source, "testbank-fixture.md"), `## Test 1: Fixture\n${items}\n`);
    const compiler = await readFile(resolve("scripts/build-testbank-index.mjs"), "utf8");
    const newer = compiler.replace("questions.length * 90", "questions.length * 91");
    assert.notEqual(newer, compiler, "Fixture must alter compiler output");
    const helper = await readFile(resolve("packages/contracts/testbank-privacy.mjs"), "utf8");
    const catalogs = [];
    for (const [name, code] of [["old", compiler], ["new", newer]] as const) {
      const dir = join(root, name);
      await mkdir(join(dir, "scripts"), { recursive: true });
      await mkdir(join(dir, "packages/contracts"), { recursive: true });
      await writeFile(join(dir, "scripts/compiler.mjs"), code);
      await writeFile(join(dir, "packages/contracts/testbank-privacy.mjs"), helper);
      const module = await import(pathToFileURL(join(dir, "scripts/compiler.mjs")).href);
      await module.buildTestbankIndex({ sourceRoot: source, outputRoot: join(dir, "output") });
      catalogs.push(JSON.parse(await readFile(join(dir, "output/index.json"), "utf8")));
    }
    assert.notEqual(catalogs[0].forms[0].revision, catalogs[1].forms[0].revision);
    assert.notEqual(catalogs[0].revision, catalogs[1].revision);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
