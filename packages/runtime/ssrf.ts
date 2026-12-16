import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AppError } from "./security.js";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

function ipv4FromMappedIpv6(ip: string): string | null {
  const lower = ip.toLowerCase();
  if (!lower.startsWith("::ffff:")) return null;
  const tail = lower.slice("::ffff:".length);
  if (isIP(tail) === 4) return tail;
  const match = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(tail);
  if (!match) return null;
  const hi = parseInt(match[1]!, 16);
  const lo = parseInt(match[2]!, 16);
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

/** Returns true for loopback, private RFC1918, CGNAT, link-local (169.254/metadata), multicast, and ULA ranges. */
export function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, "").split("%")[0]!.toLowerCase();
  if (!ip) return true;
  const kind = isIP(ip);
  if (kind === 0) return false;

  const mapped = kind === 6 ? ipv4FromMappedIpv6(ip) : null;
  const v4 = kind === 4 ? ip : mapped;
  if (v4) {
    const parts = v4.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts as [number, number, number, number];
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 192 && b === 0) return true; // 192.0.0.0/24 IETF protocol assignments
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  // IPv6 checks
  if (ip === "::" || ip === "::1") return true;
  const firstSegment = ip.split(":")[0] || "0";
  const firstWord = parseInt(firstSegment, 16);
  if (Number.isNaN(firstWord)) return true;
  if ((firstWord & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique Local
  if ((firstWord & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-Local
  if ((firstWord & 0xff00) === 0xff00) return true; // ff00::/8 Multicast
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
