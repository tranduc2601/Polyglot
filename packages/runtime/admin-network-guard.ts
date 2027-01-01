import { isIP } from "node:net";
import { AppError } from "./security.js";

const ADMIN_API_PATH_RE = /^\/api\/v1\/admin(?:\/|$)/;
const IPV4_MAPPED_PREFIX = "::ffff:";

export interface AdminNetworkRequestLike {
  headers: Record<string, unknown>;
  ip?: string;
  socket?: { remoteAddress?: string };
}

export interface AdminNetworkEvaluation {
  allowed: boolean;
  reason:
    | "disabled"
    | "private_or_tailnet"
    | "tailscale_funnel"
    | "cloudflare_ingress"
    | "public_forwarded_ip"
    | "public_client_ip";
}

function firstNonEmptyHeader(
  headers: Record<string, unknown>,
  name: string,
): string | null {
  const raw = headers[name];
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim().length > 0) {
        return item.trim();
      }
    }
  }
  return null;
}

function normalizeRawIp(rawIp: string | undefined): string {
  if (!rawIp) return "";
  let value = rawIp.trim().toLowerCase();
  if (!value) return "";
  if (value.startsWith("[") && value.endsWith("]")) {
    value = value.slice(1, -1);
  }
  const zoneIdx = value.indexOf("%");
  if (zoneIdx !== -1) {
    value = value.slice(0, zoneIdx);
  }
  if (value.startsWith(IPV4_MAPPED_PREFIX)) {
    const candidate = value.slice(IPV4_MAPPED_PREFIX.length);
    if (isIP(candidate) === 4) return candidate;
  }
  return value;
}

function parseIpv6Hextets(ip: string): number[] | null {
  const parts = ip.split("::");
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(":") : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
  const missing = 8 - (left.length + right.length);
  if (parts.length === 1 && missing !== 0) return null;
  if (parts.length === 2 && missing < 1) return null;
  const full = [
    ...left,
    ...Array.from({ length: Math.max(0, missing) }, () => "0"),
    ...right,
  ];
  if (full.length !== 8) return null;
  const out: number[] = [];
  for (const seg of full) {
    if (!/^[0-9a-f]{1,4}$/.test(seg)) return null;
    out.push(parseInt(seg, 16));
  }
  return out;
}

export function isPrivateOrTailnetIp(rawIp: string | undefined): boolean {
  const ip = normalizeRawIp(rawIp);
  if (!ip) return false;
  const family = isIP(ip);
  if (family === 4) {
    const octets = ip.split(".").map(Number);
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return false;
    }
    const [a, b] = octets as [number, number, number, number];
    if (a === 127) return true;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (family === 6) {
    const groups = parseIpv6Hextets(ip);
    if (!groups) return false;
    const isLoopback =
      groups[0] === 0 &&
      groups[1] === 0 &&
      groups[2] === 0 &&
      groups[3] === 0 &&
      groups[4] === 0 &&
      groups[5] === 0 &&
      groups[6] === 0 &&
      groups[7] === 1;
    if (isLoopback) return true;
    const g0 = groups[0]!;
    if ((g0 & 0xfe00) === 0xfc00) return true;
    if ((g0 & 0xffc0) === 0xfe80) return true;
    return false;
  }
  return false;
}

export function isAdminApiPath(normalizedPathname: string): boolean {
  return ADMIN_API_PATH_RE.test(normalizedPathname);
}

export function isAdminPrivateNetworkOnlyEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const raw = env.ADMIN_PRIVATE_NETWORK_ONLY?.trim().toLowerCase();
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  return env.NODE_ENV === "production";
}

export function evaluateAdminNetworkAccess(
  request: AdminNetworkRequestLike,
  env: NodeJS.ProcessEnv = process.env,
): AdminNetworkEvaluation {
  if (!isAdminPrivateNetworkOnlyEnabled(env)) {
    return { allowed: true, reason: "disabled" };
  }
  if (firstNonEmptyHeader(request.headers, "tailscale-funnel-request")) {
    return { allowed: false, reason: "tailscale_funnel" };
  }
  if (
    firstNonEmptyHeader(request.headers, "cf-connecting-ip") ||
    firstNonEmptyHeader(request.headers, "cf-ray")
  ) {
    return { allowed: false, reason: "cloudflare_ingress" };
  }
  const xff = firstNonEmptyHeader(request.headers, "x-forwarded-for");
  if (xff) {
    const hops = xff
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (hops.length === 0 || hops.some((hop) => !isPrivateOrTailnetIp(hop))) {
      return { allowed: false, reason: "public_forwarded_ip" };
    }
  }
  const clientIp = request.ip ?? request.socket?.remoteAddress;
  if (!isPrivateOrTailnetIp(clientIp)) {
    return { allowed: false, reason: "public_client_ip" };
  }
  return { allowed: true, reason: "private_or_tailnet" };
}

export function assertAdminNetworkAllowed(
  request: AdminNetworkRequestLike,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const verdict = evaluateAdminNetworkAccess(request, env);
  if (!verdict.allowed) {
    throw new AppError(
      403,
      "ADMIN_NETWORK_RESTRICTED",
      "Admin access is restricted to private LAN or Tailnet.",
    );
  }
}
