import { createHmac } from "node:crypto";
import {
  MEDIA_ICE_LIMITS,
  validMediaIceUrl,
  type MediaIceConfiguration,
} from "../../packages/contracts/media-ice.js";

export interface MediaIceOptions {
  urls: string[];
  transportPolicy: "all" | "relay";
  turnSecret?: string;
}
const invalid = (): never => {
  throw new Error("Invalid media ICE configuration");
};
function validated(options: MediaIceOptions) {
  if (
    !Array.isArray(options.urls) ||
    options.urls.length > MEDIA_ICE_LIMITS.urls ||
    !options.urls.every(validMediaIceUrl) ||
    !["all", "relay"].includes(options.transportPolicy)
  )
    return invalid();
  const hasTurn = options.urls.some((url) => /^turns?:/i.test(url));
  if (
    (options.transportPolicy === "relay" && !hasTurn) ||
    (hasTurn &&
      (typeof options.turnSecret !== "string" ||
        options.turnSecret.length < 32 ||
        options.turnSecret.length > 256))
  )
    return invalid();
  return {
    urls: [...new Set(options.urls)],
    transportPolicy: options.transportPolicy,
    turnSecret: options.turnSecret,
  };
}
export function mediaIceOptionsFromEnv(
  env: Record<string, string | undefined> = process.env,
): MediaIceOptions {
  try {
    const raw = env.COMMUNITY_MEDIA_ICE_URLS ?? "[]";
    if (raw.length > 4096) return invalid();
    const urls = JSON.parse(raw) as unknown;
    const hasTurn = Array.isArray(urls) && urls.some((url) => typeof url === "string" && /^turns?:/i.test(url));
    const explicitPolicy = env.COMMUNITY_MEDIA_ICE_POLICY?.trim();
    const transportPolicy = (explicitPolicy || (hasTurn ? "relay" : "all")) as "all" | "relay";
    return validated({
      urls: urls as string[],
      transportPolicy,
      turnSecret: env.COMMUNITY_MEDIA_TURN_SECRET,
    });
  } catch {
    return invalid();
  }
}
export function createMediaIceIssuer(
  options: MediaIceOptions = { urls: [], transportPolicy: "all" },
) {
  const config = validated(options);
  return (scope: {
    userId: string;
    roomId: string;
    sessionEpoch: string;
    serverTime: string;
  }): MediaIceConfiguration => {
    const stamp = Date.parse(scope.serverTime);
    if (!Number.isFinite(stamp)) throw new Error("Invalid media server time");
    const expiry =
      Math.floor(stamp / 1000) + MEDIA_ICE_LIMITS.credentialSeconds;
    const suffix = config.turnSecret
      ? createHmac("sha256", config.turnSecret)
          .update(`${scope.userId}:${scope.roomId}:${scope.sessionEpoch}`)
          .digest("hex")
          .slice(0, 32)
      : "";
    const username = `${expiry}:${suffix}`;
    return {
      iceServers: config.urls.map((url) =>
        /^turns?:/i.test(url)
          ? {
              urls: [url],
              username,
              credential: createHmac("sha1", config.turnSecret!)
                .update(username)
                .digest("base64"),
            }
          : { urls: [url] },
      ),
      iceTransportPolicy: config.transportPolicy,
      expiresAt: new Date(expiry * 1000).toISOString(),
    };
  };
}
