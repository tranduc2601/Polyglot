import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  rmSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pruneOrphanAssets } from "../scripts/prune-orphan-assets.mjs";

test("pruneOrphanAssets keeps active assets, supports dry-run, prunes orphans on apply, and aborts on missing active files", async () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-prune-"));
  try {
    const audioDir = join(dir, "audio");
    const tbDir = join(dir, "testbank");
    mkdirSync(join(audioDir, "en"), { recursive: true });
    mkdirSync(join(tbDir, "forms"), { recursive: true });

    const h = "a".repeat(64);
    const o = "b".repeat(64);
    writeFileSync(join(audioDir, "en", `${h}.wav`), "wav");
    writeFileSync(join(audioDir, "en", `${h}.json`), "{}");
    writeFileSync(join(audioDir, "en", `${o}.wav`), "orphan");
    writeFileSync(join(audioDir, "en", `${o}.json`), "{}");
    writeFileSync(
      join(audioDir, "manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [
          {
            src: `/audio/en/${h}.wav`,
            alignmentSrc: `/audio/en/${h}.json`,
          },
        ],
      }),
    );

    const rev = "c".repeat(64);
    writeFileSync(
      join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${rev}.json`),
      "{}",
    );
    writeFileSync(
      join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${o}.json`),
      '{"orphan":true}',
    );
    writeFileSync(
      join(tbDir, "index.json"),
      JSON.stringify({
        schemaVersion: 1,
        forms: [{ id: `testbank-${h.slice(0, 24)}`, revision: rev }],
      }),
    );

    const dry = await pruneOrphanAssets({
      audioDir,
      testbankDir: tbDir,
      apply: false,
    });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.audio.orphans.length, 2);
    assert.equal(dry.testbank.orphans.length, 1);
    assert.equal(existsSync(join(audioDir, "en", `${o}.wav`)), true);
    assert.equal(existsSync(join(audioDir, "en", `${o}.json`)), true);
    assert.equal(
      existsSync(
        join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${o}.json`),
      ),
      true,
    );

    const applied = await pruneOrphanAssets({
      audioDir,
      testbankDir: tbDir,
      apply: true,
    });
    assert.equal(applied.dryRun, false);
    assert.equal(existsSync(join(audioDir, "en", `${h}.wav`)), true);
    assert.equal(existsSync(join(audioDir, "en", `${h}.json`)), true);
    assert.equal(existsSync(join(audioDir, "manifest.json")), true);
    assert.equal(existsSync(join(audioDir, "en", `${o}.wav`)), false);
    assert.equal(existsSync(join(audioDir, "en", `${o}.json`)), false);
    assert.equal(
      existsSync(
        join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${rev}.json`),
      ),
      true,
    );
    assert.equal(
      existsSync(
        join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${o}.json`),
      ),
      false,
    );
    assert.equal(applied.audio.kept, 2);
    assert.equal(applied.testbank.kept, 1);
    assert.ok(applied.audio.bytesSaved > 0);
    assert.ok(applied.testbank.bytesSaved > 0);

    // Abort guard if active file missing
    writeFileSync(
      join(audioDir, "manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [{ src: `/audio/en/${"d".repeat(64)}.wav` }],
      }),
    );
    await assert.rejects(
      () => pruneOrphanAssets({ audioDir, testbankDir: tbDir, apply: true }),
      /MISSING_ACTIVE_ASSET/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("pruneOrphanAssets supports quarantineDir, --only filter, and rejects empty/traversal manifests", async () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-prune-edge-"));
  try {
    const audioDir = join(dir, "audio");
    const tbDir = join(dir, "testbank");
    const quarantineDir = join(dir, "quarantine");
    mkdirSync(join(audioDir, "zh"), { recursive: true });
    mkdirSync(join(tbDir, "forms"), { recursive: true });

    const h = "1".repeat(64);
    const o = "2".repeat(64);
    writeFileSync(join(audioDir, "zh", `${h}.wav`), "active-wav");
    writeFileSync(join(audioDir, "zh", `${o}.wav`), "orphan-wav-data");
    writeFileSync(
      join(audioDir, "manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [{ src: `/audio/zh/${h}.wav` }],
      }),
    );

    const rev = "3".repeat(64);
    writeFileSync(
      join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${rev}.json`),
      "{}",
    );
    writeFileSync(
      join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${o}.json`),
      "{}",
    );
    writeFileSync(
      join(tbDir, "index.json"),
      JSON.stringify({
        schemaVersion: 1,
        forms: [{ id: `testbank-${h.slice(0, 24)}`, revision: rev }],
      }),
    );

    const onlyAudio = await pruneOrphanAssets({
      audioDir,
      testbankDir: tbDir,
      apply: true,
      quarantineDir,
      only: ["audio"],
    });
    assert.equal(onlyAudio.audio.orphans.length, 1);
    assert.equal(onlyAudio.testbank.orphans.length, 0);
    assert.equal(existsSync(join(audioDir, "zh", `${o}.wav`)), false);
    assert.equal(
      readFileSync(join(quarantineDir, "audio", "zh", `${o}.wav`), "utf8"),
      "orphan-wav-data",
    );
    assert.equal(
      existsSync(
        join(tbDir, "forms", `testbank-${h.slice(0, 24)}.${o}.json`),
      ),
      true,
    );

    // Reject empty manifest
    writeFileSync(
      join(audioDir, "manifest.json"),
      JSON.stringify({ schemaVersion: 1, assets: [] }),
    );
    await assert.rejects(
      () =>
        pruneOrphanAssets({
          audioDir,
          testbankDir: tbDir,
          apply: false,
          only: ["audio"],
        }),
      /INVALID_AUDIO_MANIFEST/,
    );

    // Reject traversal path in manifest
    writeFileSync(
      join(audioDir, "manifest.json"),
      JSON.stringify({
        schemaVersion: 1,
        assets: [{ src: "/audio/../../evil.wav" }],
      }),
    );
    await assert.rejects(
      () =>
        pruneOrphanAssets({
          audioDir,
          testbankDir: tbDir,
          apply: false,
          only: ["audio"],
        }),
      /INVALID_AUDIO_PATH/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
