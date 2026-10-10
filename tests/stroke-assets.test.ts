import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("stroke preparation preserves ordered paths and medians in local Unicode shards", async () => {
  const temporary = await mkdtemp(path.join(tmpdir(), "polyglot-strokes-"));
  const source = path.join(temporary, "source");
  const output = path.join(temporary, "public");
  const character = {
    strokes: ["M 100 800 L 900 800"],
    medians: [
      [
        [100, 800],
        [900, 800],
      ],
    ],
    radStrokes: [0],
  };
  try {
    await mkdir(source);
    await writeFile(
      path.join(source, "package.json"),
      JSON.stringify({ version: "2.0.1" }),
    );
    await writeFile(path.join(source, "人.json"), JSON.stringify(character));
    await writeFile(
      path.join(source, "ARPHICPL.TXT"),
      "ARPHIC PUBLIC LICENSE\nCopyright (C) 1999 Arphic Technology Co., Ltd.",
    );
    const result = spawnSync(
      process.execPath,
      ["scripts/prepare-strokes.mjs", "--source", source, "--output", output],
      { encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      JSON.parse(
        await readFile(path.join(output, "v2.0.1", "4e.json"), "utf8"),
      )["人"],
      character,
    );
    const manifest = JSON.parse(
      await readFile(path.join(output, "v2.0.1", "manifest.json"), "utf8"),
    );
    assert.equal(manifest.characterCount, 1);
    assert.deepEqual(manifest.characters, ["人"]);
    assert.match(
      await readFile(path.join(output, "ARPHICPL.TXT"), "utf8"),
      /Arphic Technology/,
    );
  } finally {
    assert.ok(temporary.startsWith(path.join(tmpdir(), "polyglot-strokes-")));
    await rm(temporary, { recursive: true, force: true });
  }
});

test("stroke preparation rejects malformed character data before publishing a manifest", async () => {
  const temporary = await mkdtemp(path.join(tmpdir(), "polyglot-strokes-"));
  try {
    const source = path.join(temporary, "source");
    await mkdir(source);
    await writeFile(
      path.join(source, "package.json"),
      JSON.stringify({ version: "2.0.1" }),
    );
    await writeFile(
      path.join(source, "人.json"),
      JSON.stringify({ strokes: ["M 0 0"], medians: [] }),
    );
    const result = spawnSync(
      process.execPath,
      [
        "scripts/prepare-strokes.mjs",
        "--source",
        source,
        "--output",
        path.join(temporary, "public"),
      ],
      { encoding: "utf8" },
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Invalid stroke data.*人/);
  } finally {
    assert.ok(temporary.startsWith(path.join(tmpdir(), "polyglot-strokes-")));
    await rm(temporary, { recursive: true, force: true });
  }
});

test("local assets cover common, complex and traditional characters with unchanged licensed stroke data", async () => {
  const directory = "apps/web/public/strokes/v2.0.1";
  const manifest = JSON.parse(
    await readFile(`${directory}/manifest.json`, "utf8"),
  );
  assert.ok(manifest.characterCount > 9000);
  for (const character of [
    "人",
    "口",
    "日",
    "你",
    "学",
    "餐",
    "赢",
    "龍",
    "學",
    "體",
  ]) {
    assert.ok(manifest.characters.includes(character), `Missing ${character}`);
    const shard = Math.floor(character.codePointAt(0)! / 256).toString(16);
    const vendored = JSON.parse(
      await readFile(`${directory}/${shard}.json`, "utf8"),
    )[character];
    const source = JSON.parse(
      await readFile(
        `node_modules/hanzi-writer-data/${character}.json`,
        "utf8",
      ),
    );
    assert.deepEqual(
      vendored,
      source,
      `Changed stroke geometry or order for ${character}`,
    );
  }
});
