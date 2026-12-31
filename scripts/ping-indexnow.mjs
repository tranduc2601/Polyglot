import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const sitemapIdx = args.indexOf("--sitemap");
const sitemapPath =
  sitemapIdx >= 0 && args[sitemapIdx + 1]
    ? path.resolve(args[sitemapIdx + 1])
    : path.resolve("apps/web/public/sitemap.xml");

const runtimeEnv = process.env;
const rawOrigin = (runtimeEnv.WEB_ORIGIN ?? "").trim();
const key = (runtimeEnv.INDEXNOW_KEY ?? "").trim();

if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  process.stderr.write("ERROR: INDEXNOW_KEY must be 8-128 alphanumeric or hyphen characters.\n");
  process.exit(1);
}

let parsedOrigin;
try {
  parsedOrigin = new URL(rawOrigin);
} catch {
  process.stderr.write("ERROR: WEB_ORIGIN must be a valid https URL.\n");
  process.exit(1);
}

if (parsedOrigin.protocol !== "https:") {
  process.stderr.write("ERROR: WEB_ORIGIN must use https.\n");
  process.exit(1);
}

const origin = parsedOrigin.origin;
const host = parsedOrigin.hostname.toLowerCase();
const xml = fs.readFileSync(sitemapPath, "utf8");
const locMatches = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)];
const seen = new Set();
const urlList = [];
for (const match of locMatches) {
  try {
    const parsed = new URL(match[1]);
    const rewritten = `${origin}${parsed.pathname}${parsed.search}`;
    if (!seen.has(rewritten)) {
      seen.add(rewritten);
      urlList.push(rewritten);
    }
  } catch {
    continue;
  }
}

if (urlList.length === 0) {
  process.stderr.write("ERROR: No valid <loc> entries found in sitemap.\n");
  process.exit(1);
}

const payload = {
  host,
  key,
  keyLocation: `${origin}/${key}.txt`,
  urlList,
};

if (dryRun) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(0);
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(15000),
});

const text = await response.text();
process.stdout.write(
  `${JSON.stringify({ status: response.status, ok: response.ok, submitted: urlList.length, body: text })}\n`,
);
if (!response.ok && response.status !== 202) {
  process.exit(1);
}
