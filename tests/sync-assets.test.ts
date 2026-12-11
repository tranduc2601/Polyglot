import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { zstdCompressSync } from "node:zlib";
import { syncAssets } from "../scripts/sync-assets.mjs";

const TAR_BIN = process.platform === "win32" ? "tar.exe" : "tar";

function sha256Hex(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function buildMaliciousTarZst(entryName: string, bodyText = "pwned\n"): Buffer {
  const header = Buffer.alloc(512, 0);
  const nameBytes = Buffer.from(entryName, "utf8");
  nameBytes.copy(header, 0, 0, Math.min(nameBytes.length, 100));
  Buffer.from("0000644\0", "ascii").copy(header, 100);
  Buffer.from("0000000\0", "ascii").copy(header, 108);
  Buffer.from("0000000\0", "ascii").copy(header, 116);
  const data = Buffer.from(bodyText, "utf8");
  Buffer.from(data.length.toString(8).padStart(11, "0") + "\0", "ascii").copy(
    header,
    124,
  );
  Buffer.from(
    Math.floor(Date.now() / 1000)
      .toString(8)
      .padStart(11, "0") + "\0",
    "ascii",
  ).copy(header, 136);
  header.fill(0x20, 148, 156);
  header[156] = "0".charCodeAt(0);
  Buffer.from("ustar\0", "ascii").copy(header, 257);
  Buffer.from("00", "ascii").copy(header, 263);

  let sum = 0;
  for (let i = 0; i < 512; i++) sum += header[i]!;
  Buffer.from(sum.toString(8).padStart(6, "0") + "\0 ", "ascii").copy(
    header,
    148,
  );

  const paddedDataLen = Math.ceil(data.length / 512) * 512;
  const dataBlock = Buffer.alloc(paddedDataLen, 0);
  data.copy(dataBlock, 0);
  const eof = Buffer.alloc(1024, 0);
  return Buffer.from(zstdCompressSync(Buffer.concat([header, dataBlock, eof])));
}

function createVaultTestbankArchive(stageDir: string, outArchive: string): Buffer {
  mkdirSync(join(stageDir, "vault"), { recursive: true });
  mkdirSync(join(stageDir, "testbank"), { recursive: true });
  writeFileSync(
    join(stageDir, "vault", "catalog.json"),
    JSON.stringify({ schemaVersion: 1, items: [] }),
  );
  writeFileSync(
    join(stageDir, "testbank", "index.json"),
    JSON.stringify({ schemaVersion: 1, forms: [] }),
  );
  execFileSync(TAR_BIN, ["-a", "-cf", outArchive, "-C", stageDir, "vault", "testbank"], {
    windowsHide: true,
  });
  return readFileSync(outArchive);
}

function createAudioArchive(stageDir: string, outArchive: string): Buffer {
  mkdirSync(join(stageDir, "audio"), { recursive: true });
  mkdirSync(join(stageDir, "audio-compressed"), { recursive: true });
  writeFileSync(
    join(stageDir, "audio", "manifest.json"),
    JSON.stringify({ schemaVersion: 1, assets: [] }),
  );
  writeFileSync(
    join(stageDir, "audio-compressed", "audio-compressed-manifest.json"),
    JSON.stringify({ schemaVersion: 2, assets: [] }),
  );
  execFileSync(
    TAR_BIN,
    ["-a", "-cf", outArchive, "-C", stageDir, "audio", "audio-compressed"],
    { windowsHide: true },
  );
  return readFileSync(outArchive);
}

test("syncAssets verifies SHA-256 and byte count before extraction and cleans up .part on mismatch", async () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-sync-hash-"));
  try {
    const repoDir = join(dir, "repo");
    const distDir = join(dir, "dist");
    const stageDir = join(dir, "stage");
    mkdirSync(join(repoDir, "data"), { recursive: true });
    mkdirSync(distDir, { recursive: true });

    const archivePath = join(distDir, "polyglot-vault-testbank-v1.tar.zst");
    const realBytes = createVaultTestbankArchive(stageDir, archivePath);
    const expectedHash = sha256Hex(realBytes);

    // Tamper 1 byte on the served archive while keeping manifest expecting original hash/bytes
    const tampered = Buffer.from(realBytes);
    tampered[tampered.length - 1] = tampered[tampered.length - 1]! ^ 0xff;
    writeFileSync(archivePath, tampered);

    const manifestPath = join(dir, "assets-manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify({
        schemaVersion: 1,
        releaseTag: "assets-v1.0.0",
        defaultBaseUrl: pathToFileURL(distDir).href,
        bundles: [
          {
            id: "vault-testbank",
            filename: "polyglot-vault-testbank-v1.tar.zst",
            sha256: expectedHash,
            bytes: realBytes.length,
            targetDir: "data",
            extractFormat: "tar.zst",
            requiredFor: ["vault", "testbank"],
          },
        ],
      }),
    );

    await assert.rejects(
      () =>
        syncAssets({
          rootDir: repoDir,
          manifestPath,
          baseUrl: pathToFileURL(distDir).href,
        }),
      /ASSET_CHECKSUM_MISMATCH/,
    );

    assert.equal(existsSync(join(repoDir, "data", "vault", "catalog.json")), false);
    const cacheDir = join(repoDir, ".data", ".assets-cache");
    if (existsSync(cacheDir)) {
      const files = execFileSync(
        process.platform === "win32" ? "cmd" : "ls",
        process.platform === "win32" ? ["/c", "dir", "/b", cacheDir] : [cacheDir],
        { encoding: "utf8", windowsHide: true },
      );
      assert.doesNotMatch(files, /\.part/i);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("syncAssets rejects Tar-Slip traversal and absolute paths before extraction", async () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-sync-slip-"));
  try {
    for (const evilEntry of ["../../escape.txt", "C:\\evil.txt", "/etc/evil"]) {
      const caseDir = join(dir, Buffer.from(evilEntry).toString("hex"));
      const repoDir = join(caseDir, "repo");
      const distDir = join(caseDir, "dist");
      mkdirSync(join(repoDir, "data"), { recursive: true });
      mkdirSync(distDir, { recursive: true });

      const archiveBytes = buildMaliciousTarZst(evilEntry);
      const archivePath = join(distDir, "polyglot-vault-testbank-v1.tar.zst");
      writeFileSync(archivePath, archiveBytes);

      const manifestPath = join(caseDir, "assets-manifest.json");
      writeFileSync(
        manifestPath,
        JSON.stringify({
          schemaVersion: 1,
          releaseTag: "assets-v1.0.0",
          defaultBaseUrl: pathToFileURL(distDir).href,
          bundles: [
            {
              id: "vault-testbank",
              filename: "polyglot-vault-testbank-v1.tar.zst",
              sha256: sha256Hex(archiveBytes),
              bytes: archiveBytes.length,
              targetDir: "data",
              extractFormat: "tar.zst",
              requiredFor: ["vault", "testbank"],
            },
          ],
        }),
      );

      await assert.rejects(
        () =>
          syncAssets({
            rootDir: repoDir,
            manifestPath,
            baseUrl: pathToFileURL(distDir).href,
          }),
        /ASSET_ARCHIVE_TRAVERSAL_REJECTED/,
      );
      assert.equal(existsSync(join(caseDir, "escape.txt")), false);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("syncAssets supports --only filtering, idempotent re-sync, and rejects insecure http baseUrl", async () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-sync-ok-"));
  try {
    const repoDir = join(dir, "repo");
    const distDir = join(dir, "dist");
    const stageVb = join(dir, "stage-vb");
    const stageAudio = join(dir, "stage-audio");
    mkdirSync(join(repoDir, "data"), { recursive: true });
    mkdirSync(join(repoDir, "apps", "web", "public"), { recursive: true });
    mkdirSync(distDir, { recursive: true });

    const vbBytes = createVaultTestbankArchive(
      stageVb,
      join(distDir, "polyglot-vault-testbank-v1.tar.zst"),
    );
    const audioBytes = createAudioArchive(
      stageAudio,
      join(distDir, "polyglot-audio-opus-v1.tar.zst"),
    );

    const manifestPath = join(dir, "assets-manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify({
        schemaVersion: 1,
        releaseTag: "assets-v1.0.0",
        defaultBaseUrl: pathToFileURL(distDir).href,
        bundles: [
          {
            id: "vault-testbank",
            filename: "polyglot-vault-testbank-v1.tar.zst",
            sha256: sha256Hex(vbBytes),
            bytes: vbBytes.length,
            targetDir: "data",
            extractFormat: "tar.zst",
            requiredFor: ["vault", "testbank"],
          },
          {
            id: "audio-opus",
            filename: "polyglot-audio-opus-v1.tar.zst",
            sha256: sha256Hex(audioBytes),
            bytes: audioBytes.length,
            targetDir: "apps/web/public",
            extractFormat: "tar.zst",
            requiredFor: ["audio"],
          },
        ],
      }),
    );

    // Reject insecure non-localhost http://
    await assert.rejects(
      () =>
        syncAssets({
          rootDir: repoDir,
          manifestPath,
          baseUrl: "http://evil.example.com/releases",
        }),
      /INSECURE_ASSETS_BASE_URL/,
    );

    // Dry-run does not extract
    const dry = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      only: ["vault"],
      dryRun: true,
    });
    assert.deepEqual(dry.synced, ["vault-testbank"]);
    assert.equal(existsSync(join(repoDir, "data", "vault", "catalog.json")), false);

    // Sync only vault-testbank
    const first = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      only: ["vault"],
    });
    assert.deepEqual(first.synced, ["vault-testbank"]);
    assert.equal(existsSync(join(repoDir, "data", "vault", "catalog.json")), true);
    assert.equal(existsSync(join(repoDir, "data", "testbank", "index.json")), true);
    assert.equal(
      existsSync(join(repoDir, "apps", "web", "public", "audio", "manifest.json")),
      false,
    );

    // Second run is idempotent (skips vault-testbank without re-downloading)
    const stateBefore = statSync(
      join(repoDir, ".data", ".assets-sync-state.json"),
    ).mtimeMs;
    rmSync(join(distDir, "polyglot-vault-testbank-v1.tar.zst"));
    const second = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      only: ["vault"],
    });
    assert.deepEqual(second.synced, []);
    assert.ok(second.skipped.includes("vault-testbank"));
    assert.equal(
      statSync(join(repoDir, ".data", ".assets-sync-state.json")).mtimeMs,
      stateBefore,
    );

    // Optional bundles are skipped by default unless includeOptional or explicit --only filter is set
    writeFileSync(
      manifestPath,
      JSON.stringify({
        schemaVersion: 1,
        releaseTag: "assets-v1.0.0",
        defaultBaseUrl: pathToFileURL(distDir).href,
        bundles: [
          {
            id: "vault-testbank",
            filename: "polyglot-vault-testbank-v1.tar.zst",
            sha256: sha256Hex(vbBytes),
            bytes: vbBytes.length,
            targetDir: "data",
            extractFormat: "tar.zst",
            requiredFor: ["vault", "testbank"],
          },
          {
            id: "audio-wav-optional",
            filename: "polyglot-audio-opus-v1.tar.zst",
            sha256: sha256Hex(audioBytes),
            bytes: audioBytes.length,
            targetDir: "apps/web/public",
            extractFormat: "tar.zst",
            optional: true,
            requiredFor: ["audio-wav"],
          },
        ],
      }),
    );
    const defaultDry = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      force: true,
      dryRun: true,
    });
    assert.deepEqual(defaultDry.synced, ["vault-testbank"]);

    const optDry = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      force: true,
      dryRun: true,
      includeOptional: true,
    });
    assert.deepEqual(optDry.synced, ["vault-testbank", "audio-wav-optional"]);

    const onlyOptDry = await syncAssets({
      rootDir: repoDir,
      manifestPath,
      baseUrl: pathToFileURL(distDir).href,
      only: ["audio-wav"],
      force: true,
      dryRun: true,
    });
    assert.deepEqual(onlyOptDry.synced, ["audio-wav-optional"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
