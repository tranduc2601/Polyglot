import { createHash, createHmac } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";

export const DEFAULT_B2_ENDPOINT = "https://s3.us-east-005.backblazeb2.com";
export const DEFAULT_B2_BUCKET = "polyglot-tier2";
export const DEFAULT_B2_REGION = "us-east-005";

export function isLoopbackHost(hostname) {
  const host = String(hostname || "").toLowerCase();
  return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
}

export function validateS3Endpoint(rawEndpoint) {
  let parsed;
  try {
    parsed = new URL(String(rawEndpoint || "").trim());
  } catch {
    throw new Error(`INSECURE_S3_ENDPOINT: invalid URL "${String(rawEndpoint || "")}"`);
  }
  const protocol = parsed.protocol.toLowerCase();
  if (protocol === "https:") return parsed;
  if (protocol === "http:" && isLoopbackHost(parsed.hostname)) return parsed;
  throw new Error(`INSECURE_S3_ENDPOINT: refused non-HTTPS endpoint "${parsed.origin}"`);
}

export function resolveSecretValue(env, name) {
  const filePath = env[`${name}_FILE`]?.trim();
  if (filePath && existsSync(filePath)) {
    return readFileSync(filePath, "utf8").trim();
  }
  return env[name]?.trim() || "";
}

export function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}

export function md5Hex(data) {
  return createHash("md5").update(data).digest("hex");
}

function hmacSha256(key, data) {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

export function encodeS3UriSegment(segment) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function encodeS3KeyPath(key) {
  return String(key)
    .replace(/^\/+/, "")
    .split("/")
    .filter((s) => s.length > 0)
    .map(encodeS3UriSegment)
    .join("/");
}

export function formatAmzDate(date = new Date()) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

export function signAwsV4Request(input) {
  const method = String(input.method || "PUT").toUpperCase();
  const parsedUrl = input.url instanceof URL ? input.url : new URL(String(input.url));
  const region = String(input.region || "us-east-1").trim() || "us-east-1";
  const service = String(input.service || "s3").trim() || "s3";
  const accessKeyId = String(input.accessKeyId || "").trim();
  const secretAccessKey = String(input.secretAccessKey || "").trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("S3_CREDENTIALS_REQUIRED: accessKeyId and secretAccessKey are required");
  }
  const amzDate = input.amzDate || formatAmzDate();
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = String(input.payloadHash || sha256Hex("")).toLowerCase();

  const headerMap = new Map();
  headerMap.set("host", parsedUrl.host);
  headerMap.set("x-amz-content-sha256", payloadHash);
  headerMap.set("x-amz-date", amzDate);
  if (input.headers && typeof input.headers === "object") {
    for (const [k, v] of Object.entries(input.headers)) {
      if (v === undefined || v === null || v === "") continue;
      headerMap.set(k.toLowerCase(), String(v).trim().replace(/\s+/g, " "));
    }
  }

  const sortedNames = [...headerMap.keys()].sort();
  const canonicalHeaders = sortedNames.map((k) => `${k}:${headerMap.get(k)}\n`).join("");
  const signedHeaders = sortedNames.join(";");

  const queryPairs = [...parsedUrl.searchParams.entries()]
    .map(([k, v]) => [encodeS3UriSegment(k), encodeS3UriSegment(v)])
    .sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
  const canonicalQueryString = queryPairs.map(([k, v]) => `${k}=${v}`).join("&");

  const canonicalUri = parsedUrl.pathname || "/";
  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const outHeaders = Object.fromEntries(headerMap.entries());
  outHeaders.authorization = authorization;

  return {
    authorization,
    amzDate,
    dateStamp,
    credentialScope,
    signedHeaders,
    canonicalRequest,
    stringToSign,
    signature,
    headers: outHeaders,
  };
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

export function buildS3ObjectUrl(endpoint, bucket, key) {
  const base = validateS3Endpoint(endpoint);
  const safeBucket = encodeS3UriSegment(String(bucket || "").trim());
  if (!safeBucket) throw new Error("S3_BUCKET_REQUIRED: bucket name is required");
  const safeKey = encodeS3KeyPath(key);
  if (!safeKey) throw new Error("S3_KEY_REQUIRED: object key is required");
  const basePath = base.pathname.replace(/\/+$/, "");
  const target = new URL(base.origin);
  target.pathname = `${basePath}/${safeBucket}/${safeKey}`;
  return target;
}

export async function putS3Object(options) {
  const body = Buffer.isBuffer(options.body) ? options.body : Buffer.from(options.body);
  const payloadHash = sha256Hex(body);
  const url = buildS3ObjectUrl(options.endpoint, options.bucket, options.key);
  const maxRetries = Math.max(0, Math.min(6, Number(options.maxRetries ?? 3)));
  const baseBackoffMs = Math.max(10, Number(options.baseBackoffMs ?? 250));
  const timeoutMs = Math.max(1000, Number(options.timeoutMs ?? 60_000));

  const extraHeaders = {};
  if (options.contentType) extraHeaders["content-type"] = options.contentType;
  if (options.cacheControl) extraHeaders["cache-control"] = options.cacheControl;

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const signed = signAwsV4Request({
      method: "PUT",
      url,
      region: options.region,
      service: "s3",
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
      headers: extraHeaders,
      payloadHash,
    });
    const reqHeaders = { ...signed.headers };
    delete reqHeaders.host;

    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: reqHeaders,
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) {
        return {
          ok: true,
          status: response.status,
          etag: (response.headers.get("etag") || "").replaceAll('"', ""),
          sha256: payloadHash,
          bytes: body.length,
          url: url.href,
          attempts: attempt + 1,
        };
      }
      const errBody = await response.text().catch(() => "");
      const retryable = response.status === 429 || response.status >= 500;
      lastError = new Error(
        `S3_UPLOAD_FAILED: HTTP ${response.status} for ${options.key}${errBody ? ` (${errBody.slice(0, 200)})` : ""}`,
      );
      if (!retryable || attempt === maxRetries) throw lastError;
    } catch (err) {
      lastError = err;
      if (err instanceof Error && err.message.startsWith("S3_UPLOAD_FAILED:") && attempt === maxRetries) {
        throw err;
      }
      if (err instanceof Error && err.message.startsWith("S3_UPLOAD_FAILED:") && !/HTTP (429|5\d\d)/.test(err.message)) {
        throw err;
      }
      if (attempt === maxRetries) throw err;
    }
    await sleep(baseBackoffMs * 2 ** attempt);
  }
  throw lastError;
}

function parseFlag(args, prefix, fallback) {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function collectBackupUploadFiles(dir, explicitFiles) {
  if (Array.isArray(explicitFiles) && explicitFiles.length > 0) {
    return explicitFiles.map((f) => resolve(f)).filter((f) => existsSync(f) && statSync(f).isFile());
  }
  const absDir = resolve(dir);
  if (!existsSync(absDir)) return [];
  return readdirSync(absDir)
    .filter((name) => /\.(enc|enc\.sha256)$/i.test(name))
    .sort()
    .map((name) => join(absDir, name))
    .filter((full) => statSync(full).isFile());
}

function verifySidecarBeforeUpload(filePath) {
  if (!filePath.toLowerCase().endsWith(".enc")) return;
  const sidecar = `${filePath}.sha256`;
  if (!existsSync(sidecar)) return;
  const expected = readFileSync(sidecar, "utf8").trim().split(/\s+/)[0]?.toLowerCase() || "";
  if (!/^[a-f0-9]{64}$/.test(expected)) {
    throw new Error(`BACKUP_CHECKSUM_INVALID: malformed sha256 sidecar ${sidecar}`);
  }
  const actual = sha256Hex(readFileSync(filePath));
  if (actual !== expected) {
    throw new Error(`BACKUP_CHECKSUM_MISMATCH: ${filePath} expected ${expected}, got ${actual}`);
  }
}

export async function uploadBackupS3(options = {}) {
  const env = options.env || process.env;
  const endpoint = options.endpoint ?? env.S3_BACKUP_ENDPOINT?.trim() ?? DEFAULT_B2_ENDPOINT;
  const bucket = options.bucket ?? env.S3_BACKUP_BUCKET?.trim() ?? DEFAULT_B2_BUCKET;
  const region = options.region ?? env.S3_BACKUP_REGION?.trim() ?? DEFAULT_B2_REGION;
  const prefix = (options.prefix ?? env.S3_BACKUP_PREFIX?.trim() ?? "backups").replace(/^\/+|\/+$/g, "");
  const dryRun = Boolean(options.dryRun);
  const dir = options.dir ?? "backups";
  const maxRetries = options.maxRetries ?? 3;
  const baseBackoffMs = options.baseBackoffMs ?? 250;

  validateS3Endpoint(endpoint);
  const files = collectBackupUploadFiles(dir, options.files);
  const items = files.map((filePath) => {
    const name = basename(filePath);
    const key = prefix ? `${prefix}/${name}` : name;
    const isManifest = name.toLowerCase().endsWith(".sha256");
    return {
      filePath,
      key,
      bytes: statSync(filePath).size,
      contentType: isManifest ? "text/plain; charset=utf-8" : "application/octet-stream",
    };
  });

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      endpoint,
      bucket,
      region,
      prefix,
      uploaded: items.map((item) => ({
        key: item.key,
        filePath: item.filePath,
        bytes: item.bytes,
        contentType: item.contentType,
        dryRun: true,
      })),
    };
  }

  const accessKeyId = options.accessKeyId ?? resolveSecretValue(env, "S3_BACKUP_ACCESS_KEY_ID");
  const secretAccessKey =
    options.secretAccessKey ?? resolveSecretValue(env, "S3_BACKUP_SECRET_ACCESS_KEY");
  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      "S3_BACKUP_CREDENTIALS_MISSING: set S3_BACKUP_ACCESS_KEY_ID and S3_BACKUP_SECRET_ACCESS_KEY (or *_FILE)",
    );
  }

  const uploaded = [];
  for (const item of items) {
    verifySidecarBeforeUpload(item.filePath);
    const body = readFileSync(item.filePath);
    const res = await putS3Object({
      endpoint,
      bucket,
      key: item.key,
      body,
      contentType: item.contentType,
      region,
      accessKeyId,
      secretAccessKey,
      maxRetries,
      baseBackoffMs,
    });
    uploaded.push({
      key: item.key,
      filePath: item.filePath,
      bytes: res.bytes,
      sha256: res.sha256,
      etag: res.etag,
      status: res.status,
      attempts: res.attempts,
    });
  }

  return {
    ok: true,
    dryRun: false,
    endpoint,
    bucket,
    region,
    prefix,
    uploaded,
  };
}

export async function runUploadBackupS3Cli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const dryRun = args.includes("--dry-run");
  const dir = parseFlag(args, "--dir=", "backups");
  const endpoint = parseFlag(args, "--endpoint=", undefined);
  const bucket = parseFlag(args, "--bucket=", undefined);
  const region = parseFlag(args, "--region=", undefined);
  const prefix = parseFlag(args, "--prefix=", undefined);
  const filesRaw = parseFlag(args, "--files=", "");
  const files = filesRaw ? filesRaw.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
  return uploadBackupS3({ dryRun, dir, endpoint, bucket, region, prefix, files });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const report = await runUploadBackupS3Cli();
  console.log(JSON.stringify(report, null, 2));
}
