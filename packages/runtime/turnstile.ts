import { readSecretEnv } from "./secrets.js";
import { AppError } from "./security.js";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_TIMEOUT_MS = 4000;

export type TurnstileVerifier = (input: {
  secret: string;
  token: string;
  remoteIp?: string;
}) => Promise<boolean>;

export function resolveTurnstileSecret(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const hasFile = Boolean(env.TURNSTILE_SECRET_KEY_FILE?.trim());
  const hasDirect = Boolean(env.TURNSTILE_SECRET_KEY?.trim());
  if (!hasFile && !hasDirect) return undefined;
  return readSecretEnv("TURNSTILE_SECRET_KEY", { env });
}

export function isTurnstileEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return Boolean(resolveTurnstileSecret(env));
}

export async function verifyTurnstileWithCloudflare(input: {
  secret: string;
  token: string;
  remoteIp?: string;
}): Promise<boolean> {
  const body = new URLSearchParams({
    secret: input.secret,
    response: input.token,
  });
  if (input.remoteIp) {
    body.set("remoteip", input.remoteIp);
  }
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      redirect: "error",
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });
    if (!response.ok) return false;
    const payload = (await response.json()) as { success?: unknown };
    return payload?.success === true;
  } catch {
    return false;
  }
}

export async function assertTurnstileChallenge(input: {
  token?: string;
  remoteIp?: string;
  env?: NodeJS.ProcessEnv;
  verifier?: TurnstileVerifier;
}): Promise<void> {
  const secret = resolveTurnstileSecret(input.env);
  if (!secret) return;
  const token = typeof input.token === "string" ? input.token.trim() : "";
  if (!token) {
    throw new AppError(403, "BOT_CHALLENGE_FAILED", "Bot verification failed. Please retry.");
  }
  const verify = input.verifier ?? verifyTurnstileWithCloudflare;
  let ok = false;
  try {
    ok = await verify({ secret, token, remoteIp: input.remoteIp });
  } catch {
    ok = false;
  }
  if (!ok) {
    throw new AppError(403, "BOT_CHALLENGE_FAILED", "Bot verification failed. Please retry.");
  }
}
