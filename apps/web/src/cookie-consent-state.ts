export const COOKIE_NOTICE_STORAGE_KEY = "polyglot.cookie-notice.v1";

export interface CookieConsentState {
  version: 1;
  essential: true;
  uiPreferences: boolean;
  acknowledgedAt: string;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

function resolveStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function readCookieConsent(
  storage?: StorageLike | null,
): CookieConsentState | null {
  const target = resolveStorage(storage);
  if (!target) return null;
  try {
    const raw = target.getItem(COOKIE_NOTICE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.essential === true &&
      typeof parsed.uiPreferences === "boolean"
    ) {
      return {
        version: 1,
        essential: true,
        uiPreferences: parsed.uiPreferences,
        acknowledgedAt:
          typeof parsed.acknowledgedAt === "string" ? parsed.acknowledgedAt : "",
      };
    }
  } catch {}
  return null;
}

export function writeCookieConsent(
  uiPreferences: boolean,
  storage?: StorageLike | null,
): CookieConsentState {
  const next: CookieConsentState = {
    version: 1,
    essential: true,
    uiPreferences,
    acknowledgedAt: new Date().toISOString(),
  };
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.setItem(COOKIE_NOTICE_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}
