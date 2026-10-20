export const MEDIA_ICE_LIMITS = {
  urls: 8,
  urlLength: 256,
  credentialSeconds: 1200,
} as const;
export interface MediaIceConfiguration {
  iceServers: { urls: string[]; username?: string; credential?: string }[];
  iceTransportPolicy: "all" | "relay";
  expiresAt: string;
}
export function validMediaIceUrl(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length > MEDIA_ICE_LIMITS.urlLength ||
    /[^\x21-\x7e]/.test(value)
  )
    return false;
  const parts =
    /^(stun|stuns|turn|turns):([^/?#@]+)(\?transport=(udp|tcp))?$/i.exec(value);
  if (
    !parts ||
    (/^stun/i.test(parts[1]!) && parts[3]) ||
    parts[2]!.endsWith(":")
  )
    return false;
  try {
    const url = new URL(`${parts[1]}://${parts[2]}${parts[3] ?? ""}`);
    return (
      !!url.hostname &&
      !url.username &&
      !url.password &&
      (!url.port || Number(url.port) > 0)
    );
  } catch {
    return false;
  }
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
export function validMediaIceConfiguration(
  value: unknown,
  serverTime: string,
): value is MediaIceConfiguration {
  if (
    !object(value) ||
    Object.keys(value).some(
      (k) => !["iceServers", "iceTransportPolicy", "expiresAt"].includes(k),
    ) ||
    typeof value.iceTransportPolicy !== "string" ||
    !["all", "relay"].includes(value.iceTransportPolicy) ||
    !Array.isArray(value.iceServers) ||
    value.iceServers.length > MEDIA_ICE_LIMITS.urls ||
    typeof value.expiresAt !== "string"
  )
    return false;
  const stamp = Date.parse(serverTime),
    until = Date.parse(value.expiresAt);
  if (
    !Number.isFinite(stamp) ||
    !Number.isFinite(until) ||
    until <= stamp ||
    until - stamp > MEDIA_ICE_LIMITS.credentialSeconds * 1000
  )
    return false;
  let count = 0,
    turn = false;
  for (const server of value.iceServers) {
    if (
      !object(server) ||
      Object.keys(server).some(
        (k) => !["urls", "username", "credential"].includes(k),
      ) ||
      !Array.isArray(server.urls) ||
      !server.urls.length ||
      !server.urls.every(validMediaIceUrl)
    )
      return false;
    count += server.urls.length;
    if (count > MEDIA_ICE_LIMITS.urls) return false;
    const isTurn = server.urls.every((url) => /^turns?:/i.test(url));
    if (isTurn) {
      turn = true;
      if (
        typeof server.username !== "string" ||
        !server.username.length ||
        server.username.length > 128 ||
        typeof server.credential !== "string" ||
        !server.credential.length ||
        server.credential.length > 256
      )
        return false;
    } else if (
      server.urls.some((url) => /^turns?:/i.test(url)) ||
      server.username !== undefined ||
      server.credential !== undefined
    )
      return false;
  }
  return value.iceTransportPolicy !== "relay" || turn;
}
