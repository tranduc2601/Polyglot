import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DEFAULT_B2_BUCKET,
  DEFAULT_B2_ENDPOINT,
  signAwsV4Request,
  uploadBackupS3,
  validateS3Endpoint,
} from "../scripts/upload-backup-s3.mjs";
import { uploadCdnR2 } from "../scripts/upload-cdn-r2.mjs";
import { scanTrackedSecretsInSource } from "../scripts/audit-security-config.mjs";

test("SigV4 signer produces deterministic canonical request and authorization header", () => {
  const payload = Buffer.from("polyglot-backup-fixture-payload", "utf8");
  const payloadHash = createHash("sha256").update(payload).digest("hex");
  const first = signAwsV4Request({
    method: "PUT",
    url: "https://s3.us-east-005.backblazeb2.com/polyglot-tier2/backups/learning.dump.enc",
    region: "us-east-005",
    service: "s3",
    accessKeyId: "test-access-key",
    secretAccessKey: "test-secret-access-key",
    amzDate: "20261225T080000Z",
    payloadHash,
    headers: {
      "content-type": "application/octet-stream",
    },
  });
  const second = signAwsV4Request({
    method: "PUT",
    url: "https://s3.us-east-005.backblazeb2.com/polyglot-tier2/backups/learning.dump.enc",
    region: "us-east-005",
    service: "s3",
    accessKeyId: "test-access-key",
    secretAccessKey: "test-secret-access-key",
    amzDate: "20261225T080000Z",
    payloadHash,
    headers: {
      "content-type": "application/octet-stream",
    },
  });

  assert.equal(first.signature, second.signature);
  assert.equal(first.authorization, second.authorization);
  assert.match(first.signature, /^[a-f0-9]{64}$/);
  assert.equal(
    first.credentialScope,
    "20261225/us-east-005/s3/aws4_request",
  );
  assert.equal(
    first.signedHeaders,
    "content-type;host;x-amz-content-sha256;x-amz-date",
  );
  assert.ok(
    first.canonicalRequest.startsWith(
      "PUT\n/polyglot-tier2/backups/learning.dump.enc\n\ncontent-type:application/octet-stream\nhost:s3.us-east-005.backblazeb2.com\n",
    ),
  );
  assert.ok(
    first.authorization.startsWith(
      "AWS4-HMAC-SHA256 Credential=test-access-key/20261225/us-east-005/s3/aws4_request, SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature=",
    ),
  );
});

test("upload-backup-s3 enforces HTTPS, supports dry-run, *_FILE secrets, SHA-256 verification, and 5xx retry", async () => {
  assert.equal(DEFAULT_B2_ENDPOINT, "https://s3.us-east-005.backblazeb2.com");
  assert.equal(DEFAULT_B2_BUCKET, "polyglot-tier2");

  assert.throws(
    () => validateS3Endpoint("http://s3.us-east-005.backblazeb2.com"),
    /INSECURE_S3_ENDPOINT/,
  );
  assert.doesNotThrow(() => validateS3Endpoint("http://127.0.0.1:9000"));
  assert.doesNotThrow(() => validateS3Endpoint("https://s3.us-east-005.backblazeb2.com"));

  const tmpDir = mkdtempSync(join(tmpdir(), "polyglot-launch-s3-"));
  const encPath = join(tmpDir, "learning-20261225.dump.enc");
  const encBytes = Buffer.from("PGENC1\0encrypted-backup-bytes", "utf8");
  const encSha = createHash("sha256").update(encBytes).digest("hex");
  const shaPath = `${encPath}.sha256`;
  const secretFile = join(tmpDir, "s3-secret.key");
  writeFileSync(encPath, encBytes);
  writeFileSync(shaPath, `${encSha}  ${encPath}\n`, "utf8");
  writeFileSync(secretFile, "file-based-s3-secret-key\n", "utf8");

  const received: Array<{
    method: string;
    url: string;
    auth: string;
    contentSha: string;
    amzDate: string;
    contentType: string;
    bodyLen: number;
  }> = [];
  let failOnce = true;

  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.from(c)));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      if (failOnce && req.url?.endsWith(".enc")) {
        failOnce = false;
        res.statusCode = 503;
        res.end("temporary unavailable");
        return;
      }
      received.push({
        method: req.method || "",
        url: req.url || "",
        auth: String(req.headers.authorization || ""),
        contentSha: String(req.headers["x-amz-content-sha256"] || ""),
        amzDate: String(req.headers["x-amz-date"] || ""),
        contentType: String(req.headers["content-type"] || ""),
        bodyLen: body.length,
      });
      res.statusCode = 200;
      res.setHeader("etag", `"${createHash("md5").update(body).digest("hex")}"`);
      res.end("ok");
    });
  });

  await new Promise<void>((resolvePromise) => server.listen(0, "127.0.0.1", resolvePromise));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const endpoint = `http://127.0.0.1:${port}`;

  try {
    const dryReport = await uploadBackupS3({
      endpoint,
      bucket: "polyglot-tier2",
      region: "us-east-005",
      dir: tmpDir,
      dryRun: true,
    });
    assert.equal(dryReport.ok, true);
    assert.equal(dryReport.dryRun, true);
    assert.equal(dryReport.uploaded.length, 2);
    assert.equal(received.length, 0);

    const liveReport = await uploadBackupS3({
      endpoint,
      bucket: "polyglot-tier2",
      region: "us-east-005",
      dir: tmpDir,
      dryRun: false,
      baseBackoffMs: 15,
      env: {
        S3_BACKUP_ACCESS_KEY_ID: "b2-key-id",
        S3_BACKUP_SECRET_ACCESS_KEY_FILE: secretFile,
      },
    });
    assert.equal(liveReport.ok, true);
    assert.equal(liveReport.dryRun, false);
    assert.equal(liveReport.uploaded.length, 2);
    assert.equal(received.length, 2);

    const encReq = received.find((r) => r.url.endsWith("learning-20261225.dump.enc"));
    assert.ok(encReq);
    assert.equal(encReq.method, "PUT");
    assert.equal(encReq.url, "/polyglot-tier2/backups/learning-20261225.dump.enc");
    assert.equal(encReq.contentSha, encSha);
    assert.match(encReq.amzDate, /^\d{8}T\d{6}Z$/);
    assert.ok(encReq.auth.startsWith("AWS4-HMAC-SHA256 Credential=b2-key-id/"));
    assert.equal(encReq.contentType, "application/octet-stream");
    assert.equal(encReq.bodyLen, encBytes.length);

    const encUploadMeta = liveReport.uploaded.find((u) => u.key.endsWith(".enc"));
    assert.equal(encUploadMeta?.attempts, 2);
  } finally {
    await new Promise<void>((resolvePromise) => server.close(() => resolvePromise()));
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("upload-cdn-r2 dry-run classifies audio/pets/manifests and skips unchanged objects via ledger", async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "polyglot-launch-r2-"));
  const publicRoot = join(tmpDir, "public");
  const ledgerPath = join(tmpDir, "ledger.json");

  mkdirSync(join(publicRoot, "audio-compressed", "en"), { recursive: true });
  mkdirSync(join(publicRoot, "audio"), { recursive: true });
  mkdirSync(join(publicRoot, "pets", "models"), { recursive: true });
  mkdirSync(join(publicRoot, "pets", "2d"), { recursive: true });

  writeFileSync(join(publicRoot, "audio-compressed", "en", "sample.ogg"), Buffer.from("OggS-sample"));
  writeFileSync(
    join(publicRoot, "audio-compressed", "audio-compressed-manifest.json"),
    JSON.stringify({ schemaVersion: 2, variants: {} }),
  );
  writeFileSync(
    join(publicRoot, "audio", "manifest.json"),
    JSON.stringify({ schemaVersion: 1, assets: [] }),
  );
  writeFileSync(join(publicRoot, "pets", "models", "fox.glb"), Buffer.from("glTF-binary"));
  writeFileSync(join(publicRoot, "pets", "2d", "fox.png"), Buffer.from("PNG-binary"));

  const seenHeaders = new Map<string, { contentType: string; cacheControl: string }>();
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.from(c)));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      seenHeaders.set(req.url || "", {
        contentType: String(req.headers["content-type"] || ""),
        cacheControl: String(req.headers["cache-control"] || ""),
      });
      res.statusCode = 200;
      res.setHeader("etag", `"${createHash("md5").update(body).digest("hex")}"`);
      res.end("ok");
    });
  });

  await new Promise<void>((resolvePromise) => server.listen(0, "127.0.0.1", resolvePromise));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const endpoint = `http://127.0.0.1:${port}`;

  try {
    const dry = await uploadCdnR2({
      publicRoot,
      ledgerPath,
      dryRun: true,
      concurrency: 16,
    });
    assert.equal(dry.ok, true);
    assert.equal(dry.dryRun, true);
    assert.equal(dry.concurrency, 8);
    assert.equal(dry.totalScanned, 5);
    assert.equal(dry.uploadCount, 5);
    const byKey = new Map((dry.planned || []).map((p) => [p.key, p]));
    assert.equal(byKey.get("audio-compressed/en/sample.ogg")?.contentType, "audio/ogg");
    assert.equal(
      byKey.get("audio-compressed/en/sample.ogg")?.cacheControl,
      "public, max-age=31536000, immutable",
    );
    assert.equal(byKey.get("pets/models/fox.glb")?.contentType, "model/gltf-binary");
    assert.equal(
      byKey.get("pets/models/fox.glb")?.cacheControl,
      "public, max-age=31536000, immutable",
    );
    assert.equal(byKey.get("audio/manifest.json")?.contentType, "application/json");
    assert.equal(byKey.get("audio/manifest.json")?.cacheControl, "public, max-age=300");
    assert.equal(
      byKey.get("audio-compressed/audio-compressed-manifest.json")?.cacheControl,
      "public, max-age=300",
    );

    const firstSync = await uploadCdnR2({
      endpoint,
      bucket: "polyglot-cdn",
      region: "auto",
      publicRoot,
      ledgerPath,
      accessKeyId: "r2-key",
      secretAccessKey: "r2-secret",
    });
    assert.equal(firstSync.ok, true);
    assert.equal(firstSync.uploadCount, 5);
    assert.equal(firstSync.skippedCount, 0);
    assert.equal(
      seenHeaders.get("/polyglot-cdn/audio-compressed/en/sample.ogg")?.cacheControl,
      "public, max-age=31536000, immutable",
    );

    const secondSync = await uploadCdnR2({
      endpoint,
      bucket: "polyglot-cdn",
      region: "auto",
      publicRoot,
      ledgerPath,
      accessKeyId: "r2-key",
      secretAccessKey: "r2-secret",
    });
    assert.equal(secondSync.ok, true);
    assert.equal(secondSync.uploadCount, 0);
    assert.equal(secondSync.skippedCount, 5);
  } finally {
    await new Promise<void>((resolvePromise) => server.close(() => resolvePromise()));
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("free-tier deploy blueprints and env template enforce Dockerfile.combined, 512MB budget, internal corpus off, and zero secrets", () => {
  const renderYaml = readFileSync("infra/render.yaml", "utf8");
  const flyToml = readFileSync("infra/fly.toml", "utf8");
  const prodEnv = readFileSync(".env.production.example", "utf8");
  const nginxTls = readFileSync("infra/nginx.tls.conf.template", "utf8");

  for (const [rel, content] of [
    ["infra/render.yaml", renderYaml],
    ["infra/fly.toml", flyToml],
    [".env.production.example", prodEnv],
    ["infra/nginx.tls.conf.template", nginxTls],
  ] as const) {
    assert.deepEqual(
      scanTrackedSecretsInSource(content, rel),
      [],
      `${rel} must contain zero hardcoded secrets`,
    );
  }

  assert.match(renderYaml, /dockerfilePath:\s*\.\/infra\/Dockerfile\.combined/);
  assert.match(renderYaml, /healthCheckPath:\s*\/health\/live/);
  assert.match(renderYaml, /key:\s*POLYGLOT_INTERNAL_CORPUS_ENABLED[\s\S]*?value:\s*"false"/);
  assert.match(renderYaml, /key:\s*DB_POOL_MAX[\s\S]*?value:\s*"4"/);
  assert.match(renderYaml, /key:\s*PORT[\s\S]*?value:\s*"4100"/);

  assert.match(flyToml, /dockerfile\s*=\s*"infra\/Dockerfile\.combined"/);
  assert.match(flyToml, /PORT\s*=\s*"4100"/);
  assert.match(flyToml, /NODE_ENV\s*=\s*"production"/);
  assert.match(flyToml, /POLYGLOT_INTERNAL_CORPUS_ENABLED\s*=\s*"false"/);
  assert.match(flyToml, /DB_POOL_MAX\s*=\s*"4"/);
  assert.match(flyToml, /path\s*=\s*"\/health\/live"/);
  assert.match(flyToml, /memory\s*=\s*"512mb"/);

  assert.match(prodEnv, /^POLYGLOT_INTERNAL_CORPUS_ENABLED=false$/m);
  assert.match(prodEnv, /^ADMIN_REQUIRE_MFA=true$/m);
  assert.match(prodEnv, /^VITE_CDN_BASE_URL=/m);
  assert.match(prodEnv, /^DATABASE_URL=/m);
  assert.match(prodEnv, /^REDIS_URL=/m);
  assert.match(prodEnv, /^S3_BACKUP_BUCKET=polyglot-tier2$/m);
  assert.match(prodEnv, /^S3_BACKUP_SECRET_ACCESS_KEY_FILE=/m);

  assert.match(nginxTls, /script-src 'self'\$\{POLYGLOT_CSP_TURNSTILE_SCRIPT\}/);
  assert.match(nginxTls, /connect-src 'self'\$\{POLYGLOT_CSP_TURNSTILE_CONNECT\}/);
  assert.match(nginxTls, /\$\{POLYGLOT_CSP_TURNSTILE_FRAME\}/);
});
