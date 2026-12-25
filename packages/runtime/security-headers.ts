export const TURNSTILE_CSP_ORIGIN = "https://challenges.cloudflare.com";

export function isTurnstileCspEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const flag = env.TURNSTILE_ENABLED?.trim().toLowerCase();
  if (flag === "1" || flag === "true") return true;
  return Boolean(
    env.TURNSTILE_SECRET_KEY?.trim() || env.TURNSTILE_SECRET_KEY_FILE?.trim(),
  );
}

export function buildContentSecurityPolicy(options?: {
  turnstile?: boolean;
}): string {
  const turnstile = Boolean(options?.turnstile);
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    turnstile
      ? `script-src 'self' ${TURNSTILE_CSP_ORIGIN}`
      : "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    turnstile
      ? `connect-src 'self' ${TURNSTILE_CSP_ORIGIN}`
      : "connect-src 'self'",
    ...(turnstile ? [`frame-src 'self' ${TURNSTILE_CSP_ORIGIN}`] : []),
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join("; ");
}

export const SECURITY_HEADERS = {
  "content-security-policy": buildContentSecurityPolicy({ turnstile: false }),
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "permissions-policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()",
} as const;

export function buildSecurityHeaders(options?: {
  turnstile?: boolean;
  env?: NodeJS.ProcessEnv;
}): Record<keyof typeof SECURITY_HEADERS, string> {
  const turnstile = options?.turnstile ?? isTurnstileCspEnabled(options?.env);
  return {
    ...SECURITY_HEADERS,
    "content-security-policy": buildContentSecurityPolicy({ turnstile }),
  };
}
