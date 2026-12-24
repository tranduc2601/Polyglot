import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AppError } from "./security.js";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

function isBlockedIpv4Bytes(a: number, b: number, c: number, _d: number): boolean {
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function parseIpv4Bytes(ip: string): [number, number, number, number] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums as [number, number, number, number];
}

function parseIpv6Words(ip: string): number[] | null {
  let normalized = ip.toLowerCase();
  const lastColon = normalized.lastIndexOf(":");
  if (lastColon !== -1 && normalized.slice(lastColon + 1).includes(".")) {
    const v4 = parseIpv4Bytes(normalized.slice(lastColon + 1));
    if (!v4) return null;
    const hi = ((v4[0] << 8) | v4[1]).toString(16);
    const lo = ((v4[2] << 8) | v4[3]).toString(16);
    normalized = `${normalized.slice(0, lastColon)}:${hi}:${lo}`;
  }
  const halves = normalized.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":").filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":").filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 1) return null;
  const segments = halves.length === 2
    ? [...left, ...new Array<string>(missing).fill("0"), ...right]
    : left;
  if (segments.length !== 8) return null;
  const words: number[] = [];
  for (const seg of segments) {
    if (!/^[0-9a-f]{1,4}$/.test(seg)) return null;
    words.push(parseInt(seg, 16));
  }
  return words;
}

export function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, "").split("%")[0]!.toLowerCase();
  if (!ip) return true;
  const kind = isIP(ip);
  if (kind === 0) return false;

  if (kind === 4) {
    const v4 = parseIpv4Bytes(ip);
    if (!v4) return true;
    return isBlockedIpv4Bytes(v4[0], v4[1], v4[2], v4[3]);
  }

  const w = parseIpv6Words(ip);
  if (!w) return true;
  const w0 = w[0]!;
  const w1 = w[1]!;
  const w2 = w[2]!;
  const w3 = w[3]!;
  const w4 = w[4]!;
  const w5 = w[5]!;
  const w6 = w[6]!;
  const w7 = w[7]!;

  if (w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0 && w4 === 0 && w5 === 0) {
    if (w6 === 0 && (w7 === 0 || w7 === 1)) return true;
    return isBlockedIpv4Bytes((w6 >> 8) & 0xff, w6 & 0xff, (w7 >> 8) & 0xff, w7 & 0xff);
  }
  if (w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0 && w4 === 0 && w5 === 0xffff) {
    return isBlockedIpv4Bytes((w6 >> 8) & 0xff, w6 & 0xff, (w7 >> 8) & 0xff, w7 & 0xff);
  }
  if (w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0 && w4 === 0xffff && w5 === 0) {
    return isBlockedIpv4Bytes((w6 >> 8) & 0xff, w6 & 0xff, (w7 >> 8) & 0xff, w7 & 0xff);
  }
  if (w0 === 0x0064 && w1 === 0xff9b && w2 === 0 && w3 === 0 && w4 === 0 && w5 === 0) {
    return isBlockedIpv4Bytes((w6 >> 8) & 0xff, w6 & 0xff, (w7 >> 8) & 0xff, w7 & 0xff);
  }
  if (w0 === 0x0064 && w1 === 0xff9b && w2 === 0x0001) return true;
  if (w0 === 0x2002) {
    return isBlockedIpv4Bytes((w1 >> 8) & 0xff, w1 & 0xff, (w2 >> 8) & 0xff, w2 & 0xff);
  }
  if (w0 === 0x2001 && w1 === 0x0000) return true;
  if (w0 === 0x2001 && w1 === 0x0002 && w2 === 0x0000) return true;
  if (w0 === 0x2001 && w1 === 0x0db8) return true;
  if (w0 === 0x0100 && w1 === 0 && w2 === 0 && w3 === 0) return true;
  if ((w0 & 0xfe00) === 0xfc00) return true;
  if ((w0 & 0xffc0) === 0xfe80) return true;
  if ((w0 & 0xffc0) === 0xfec0) return true;
  if ((w0 & 0xff00) === 0xff00) return true;
  return false;
}

export interface SafeUrlOptions {
  allowedHosts?: ReadonlySet<string>;
  allowHttp?: boolean;
  allowLoopback?: boolean;
  checkDns?: boolean;
  resolveDns?: (hostname: string) => Promise<string[]>;
}

function rejectSsrf(message = "External URL blocked by SSRF policy."): never {
  throw new AppError(400, "AI_ENDPOINT_NOT_ALLOWED", message);
}

/** Validates scheme, credentials, host allowlists, IP ranges, and optional post-DNS resolution. */
export async function assertSafeExternalUrl(
  rawUrl: string | URL,
  options: SafeUrlOptions = {},
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = rawUrl instanceof URL ? new URL(rawUrl.toString()) : new URL(rawUrl);
  } catch {
    rejectSsrf("URL is malformed.");
  }

  const allowedProtocols = options.allowHttp ? new Set(["http:", "https:"]) : new Set(["https:"]);
  if (!allowedProtocols.has(parsed.protocol)) {
    rejectSsrf("URL protocol is not allowed.");
  }
  if (parsed.username || parsed.password) {
    rejectSsrf("Embedded credentials in URL are rejected.");
  }

  const host = parsed.hostname.toLowerCase();
  const bareHost = host.replace(/^\[|\]$/g, "");
  if (!bareHost) rejectSsrf();

  if (options.allowedHosts && !options.allowedHosts.has(host)) {
    rejectSsrf("Host is not on the allowlist.");
  }

  if (options.allowLoopback) {
    if (bareHost === "localhost" || bareHost === "127.0.0.1" || bareHost === "::1") {
      return parsed;
    }
    rejectSsrf("Loopback endpoint required.");
  }

  if (
    BLOCKED_HOSTNAMES.has(bareHost) ||
    bareHost.endsWith(".local") ||
    bareHost.endsWith(".internal") ||
    bareHost.endsWith(".localhost")
  ) {
    rejectSsrf("Internal hostname blocked.");
  }

  if (isIP(bareHost) !== 0) {
    if (isBlockedIp(bareHost)) {
      rejectSsrf("Private, loopback, or link-local IP blocked.");
    }
    return parsed;
  }

  const shouldCheckDns = options.checkDns ?? !options.allowedHosts;
  if (shouldCheckDns) {
    const resolver =
      options.resolveDns ??
      (async (h: string) => (await lookup(h, { all: true, verbatim: true })).map((a) => a.address));
    let addresses: string[];
    try {
      addresses = await resolver(bareHost);
    } catch {
      rejectSsrf("DNS resolution failed for external host.");
    }
    if (!addresses.length || addresses.some((addr) => isBlockedIp(addr))) {
      rejectSsrf("Resolved external address belongs to a blocked IP range.");
    }
  }

  return parsed;
}

export interface SafeFetchOptions extends SafeUrlOptions {
  timeoutMs?: number;
}

/** Outbound `fetch` wrapper enforcing SSRF checks, `redirect: "error"`, and bounded timeouts. */
export async function safeFetch(
  rawUrl: string | URL,
  init: RequestInit = {},
  options: SafeFetchOptions = {},
): Promise<Response> {
  const validated = await assertSafeExternalUrl(rawUrl, options);
  const timeoutSignal = AbortSignal.timeout(Math.max(100, options.timeoutMs ?? 10_000));
  const signal = init.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal;
  return fetch(validated, {
    ...init,
    redirect: "error",
    signal,
  });
}
