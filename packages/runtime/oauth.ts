import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { AppError } from "./security.js";
import { readSecretEnv } from "./secrets.js";
import { assertSafeExternalUrl, safeFetch } from "./ssrf.js";

export interface OAuthProviderConfig {
  id: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizeUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scope: string;
}

export interface OAuthTokenExchangeResult {
  accessToken: string;
  refreshToken?: string;
  subject: string;
  email?: string;
  name?: string;
}

export type OAuthCodeExchanger = (
  provider: OAuthProviderConfig,
  input: { code: string; codeVerifier: string },
) => Promise<OAuthTokenExchangeResult>;

const PROVIDER_DEFAULTS: Record<
  string,
  { authorizeUrl?: string; tokenUrl?: string; userInfoUrl?: string; scope: string }
> = {
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
  },
  github: {
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    userInfoUrl: "https://api.github.com/user",
    scope: "read:user user:email",
  },
  oidc: {
    scope: "openid email profile",
  },
};

/** Generates a PKCE S256 verifier/challenge pair per RFC 7636. */
export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
  method: "S256";
} {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge, method: "S256" };
}

/** Verifies a PKCE S256 `codeVerifier` against stored `codeChallenge` in constant time. */
export function verifyPkceChallenge(
  codeVerifier: string,
  expectedChallenge: string,
): boolean {
  if (!codeVerifier || !expectedChallenge) return false;
  const computed = Buffer.from(
    createHash("sha256").update(codeVerifier).digest("base64url"),
    "utf8",
  );
  const expected = Buffer.from(expectedChallenge, "utf8");
  return computed.length === expected.length && timingSafeEqual(computed, expected);
}

/** Generates cryptographic anti-CSRF `state` and anti-replay `nonce` values. */
export function generateOAuthStateNonce(): { state: string; nonce: string } {
  return {
    state: randomBytes(24).toString("base64url"),
    nonce: randomBytes(24).toString("base64url"),
  };
}

/**
 * Loads env-gated OAuth 2.0 providers when `OAUTH_ENABLED=true`.
 * Returns an empty map in default $0 / local dev setups.
 */
export function loadOAuthProvidersFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): Map<string, OAuthProviderConfig> {
  const providers = new Map<string, OAuthProviderConfig>();
  if (env.OAUTH_ENABLED !== "true" && env.OAUTH_ENABLED !== "1") {
    return providers;
  }

  for (const [id, defaults] of Object.entries(PROVIDER_DEFAULTS)) {
    const prefix = `OAUTH_${id.toUpperCase()}`;
    const clientId = env[`${prefix}_CLIENT_ID`]?.trim();
    const clientSecret = readSecretEnv(`${prefix}_CLIENT_SECRET`, { minLength: 8, env });
    const redirectUri = env[`${prefix}_REDIRECT_URI`]?.trim();
    if (!clientId || !clientSecret || !redirectUri) continue;

    const authorizeUrl = env[`${prefix}_AUTHORIZE_URL`]?.trim() ?? defaults.authorizeUrl;
    const tokenUrl = env[`${prefix}_TOKEN_URL`]?.trim() ?? defaults.tokenUrl;
    const userInfoUrl = env[`${prefix}_USERINFO_URL`]?.trim() ?? defaults.userInfoUrl;
    if (!authorizeUrl || !tokenUrl || !userInfoUrl) continue;

    for (const endpoint of [authorizeUrl, tokenUrl, userInfoUrl]) {
      const parsed = new URL(endpoint);
      if (parsed.protocol !== "https:") {
        throw new Error(`OAuth endpoint for ${id} must use https: ${endpoint}`);
      }
    }

    providers.set(id, {
      id,
      clientId,
      clientSecret,
      redirectUri,
      authorizeUrl,
      tokenUrl,
      userInfoUrl,
      scope: env[`${prefix}_SCOPE`]?.trim() || defaults.scope,
    });
  }
  return providers;
}

/** Builds an OAuth 2.0 + PKCE `S256` authorization URL with `state` and `nonce`. */
export function buildOAuthAuthorizationUrl(
  provider: OAuthProviderConfig,
  params: { state: string; nonce: string; codeChallenge: string; scope?: string },
): string {
  const url = new URL(provider.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", provider.clientId);
  url.searchParams.set("redirect_uri", provider.redirectUri);
  url.searchParams.set("scope", params.scope ?? provider.scope);
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.nonce);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** Exchanges an authorization code + PKCE `code_verifier` over SSRF-protected HTTPS `safeFetch`. */
export async function exchangeOAuthCode(
  provider: OAuthProviderConfig,
  input: { code: string; codeVerifier: string },
  fetcher: typeof safeFetch = safeFetch,
): Promise<OAuthTokenExchangeResult> {
  const tokenParsed = await assertSafeExternalUrl(provider.tokenUrl);
  const userInfoParsed = await assertSafeExternalUrl(provider.userInfoUrl);

  const tokenRes = await fetcher(
    tokenParsed,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: provider.clientId,
        client_secret: provider.clientSecret,
        redirect_uri: provider.redirectUri,
        code: input.code,
        code_verifier: input.codeVerifier,
      }).toString(),
    },
    { allowedHosts: new Set([tokenParsed.hostname]), timeoutMs: 5000 },
  );
  if (!tokenRes.ok) {
    throw new AppError(502, "OAUTH_EXCHANGE_FAILED", "OAuth token exchange failed.");
  }
  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
  };
  if (!tokenJson.access_token) {
    throw new AppError(502, "OAUTH_EXCHANGE_FAILED", "OAuth provider returned no access token.");
  }

  const profileRes = await fetcher(
    userInfoParsed,
    {
      method: "GET",
      headers: {
        authorization: `Bearer ${tokenJson.access_token}`,
        accept: "application/json",
      },
    },
    { allowedHosts: new Set([userInfoParsed.hostname]), timeoutMs: 5000 },
  );
  if (!profileRes.ok) {
    throw new AppError(502, "OAUTH_PROFILE_FAILED", "OAuth profile lookup failed.");
  }
  const profile = (await profileRes.json()) as {
    sub?: string;
    id?: string | number;
    email?: string;
    name?: string;
  };
  const subject = profile.sub ?? (profile.id !== undefined ? String(profile.id) : "");
  if (!subject) {
    throw new AppError(502, "OAUTH_PROFILE_FAILED", "OAuth profile missing subject identifier.");
  }

  return {
    accessToken: tokenJson.access_token,
    ...(tokenJson.refresh_token ? { refreshToken: tokenJson.refresh_token } : {}),
    subject,
    ...(profile.email ? { email: profile.email } : {}),
    ...(profile.name ? { name: profile.name } : {}),
  };
}
