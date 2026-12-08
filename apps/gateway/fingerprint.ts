import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export function gatewayFingerprint(secret: string, address: string, cookie: string | undefined, secure: boolean) {
  const mac = (scope: string, value: string, encoding: "hex" | "base64url" = "hex") => createHmac("sha256", secret).update(`${scope}:${value}`).digest(encoding);
  const encoded = cookie?.split(";").map(part => part.trim()).find(part => part.startsWith("polyglot_device="))?.slice("polyglot_device=".length);
  const [claimed, signature, extra] = encoded?.split(".") ?? [];
  let device: string;
  if (claimed && /^[a-f0-9-]{36}$/.test(claimed) && signature && /^[A-Za-z0-9_-]{43}$/.test(signature) && !extra &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(mac("device-cookie", claimed, "base64url")))) device = claimed;
  else device = randomUUID();
  return {
    deviceFingerprint: mac("device", device),
    ipFingerprint: mac("ip", address),
    freshDevice: device !== claimed,
    ...(device !== claimed ? { setCookie: `polyglot_device=${device}.${mac("device-cookie", device, "base64url")}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? "; Secure" : ""}` } : {}),
  };
}
