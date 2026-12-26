import React, { useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { AppIcon } from "./app-icons.js";

export const COOKIE_NOTICE_STORAGE_KEY = "polyglot.cookie-notice.v1";

export interface CookieConsentState {
  version: 1;
  essential: true;
  uiPreferences: boolean;
  acknowledgedAt: string;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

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

const COOKIE_COPY: Record<
  Locale,
  {
    regionLabel: string;
    title: string;
    summary: string;
    acceptEssential: string;
    preferences: string;
    savePreferences: string;
    policyLink: string;
    essentialTitle: string;
    essentialDesc: string;
    alwaysOn: string;
    uiPrefTitle: string;
    uiPrefDesc: string;
  }
> = {
  vi: {
    regionLabel: "Thông báo cookie và tùy chọn quyền riêng tư",
    title: "Chỉ dùng cookie thiết yếu — không quảng cáo, không theo dõi",
    summary:
      "Polyglot chỉ sử dụng cookie bắt buộc (phiên đăng nhập & chống CSRF) và tùy chọn giao diện cục bộ (ngôn ngữ, sáng/tối, chế độ hiển thị). Không có cookie quảng cáo hay bên thứ ba.",
    acceptEssential: "Chấp nhận thiết yếu",
    preferences: "Tùy chọn",
    savePreferences: "Lưu tùy chọn",
    policyLink: "Chính sách Cookie",
    essentialTitle: "Cookie thiết yếu",
    essentialDesc: "Duy trì phiên đăng nhập HttpOnly và mã bảo vệ CSRF.",
    alwaysOn: "Luôn bật",
    uiPrefTitle: "Tùy chọn giao diện cục bộ",
    uiPrefDesc: "Ghi nhớ ngôn ngữ, giao diện sáng/tối và chế độ Basic/3D trên trình duyệt này.",
  },
  en: {
    regionLabel: "Cookie notice and privacy preferences",
    title: "Essential cookies only — zero ads or tracking",
    summary:
      "Polyglot uses only strictly necessary cookies (session auth & CSRF protection) and local browser preferences (theme, language, display mode), with zero advertising or third-party tracking cookies.",
    acceptEssential: "Accept essential",
    preferences: "Preferences",
    savePreferences: "Save preferences",
    policyLink: "Cookie policy",
    essentialTitle: "Essential cookies",
    essentialDesc: "HttpOnly session authentication and CSRF protection tokens.",
    alwaysOn: "Always on",
    uiPrefTitle: "Local UI preferences",
    uiPrefDesc: "Remembers language, light/dark theme, and Basic/3D display mode in this browser.",
  },
  zh: {
    regionLabel: "Cookie 通知与隐私偏好",
    title: "仅使用必要 Cookie — 无广告、无第三方追踪",
    summary:
      "Polyglot 仅使用严格必要的 Cookie（登录会话与 CSRF 防护）以及本地界面偏好（主题、语言、显示模式），不使用任何广告或第三方追踪 Cookie。",
    acceptEssential: "仅接受必要项",
    preferences: "偏好设置",
    savePreferences: "保存偏好",
    policyLink: "Cookie 政策",
    essentialTitle: "必要 Cookie",
    essentialDesc: "用于 HttpOnly 会话认证与 CSRF 安全防护。",
    alwaysOn: "始终开启",
    uiPrefTitle: "本地界面偏好",
    uiPrefDesc: "在本浏览器中记住界面语言、浅色/深色主题与 2D/3D 模式。",
  },
};

export function CookieConsentBanner({
  locale,
  storage,
  initialOpen,
  onNavigateLegal,
  onChange,
}: {
  locale: Locale;
  storage?: StorageLike | null;
  initialOpen?: boolean;
  onNavigateLegal?: () => void;
  onChange?: (state: CookieConsentState) => void;
}) {
  const [acknowledged, setAcknowledged] = useState<boolean>(() => {
    if (typeof initialOpen === "boolean") return !initialOpen;
    return readCookieConsent(storage) !== null;
  });
  const [expanded, setExpanded] = useState(false);
  const [uiPreferences, setUiPreferences] = useState(true);

  if (acknowledged) return null;

  const copy = COOKIE_COPY[locale];
  const commit = (allowUiPrefs: boolean) => {
    const saved = writeCookieConsent(allowUiPrefs, storage);
    setAcknowledged(true);
    setExpanded(false);
    onChange?.(saved);
  };

  return (
    <aside
      className="cookie-consent-banner"
      role="region"
      aria-label={copy.regionLabel}
      data-testid="cookie-consent-banner"
    >
      <div className="cookie-consent-row">
        <div className="cookie-consent-copy">
          <strong className="cookie-consent-title">
            <AppIcon name="shield" size={15} tone="cyan" />
            <span>{copy.title}</span>
          </strong>
          <p>{copy.summary}</p>
        </div>
        <div className="cookie-consent-actions">
          <a
            href="#legal/cookies"
            className="cookie-policy-link"
            data-testid="cookie-policy-link"
            onClick={(e) => {
              if (onNavigateLegal) {
                e.preventDefault();
                onNavigateLegal();
              }
            }}
          >
            {copy.policyLink}
          </a>
          <button
            type="button"
            className="cookie-pref-btn"
            data-testid="cookie-preferences-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {copy.preferences}
          </button>
          <button
            type="button"
            className="primary cookie-accept-btn"
            data-testid="cookie-accept-essential"
            onClick={() => commit(true)}
          >
            {copy.acceptEssential}
          </button>
        </div>
      </div>
      {expanded && (
        <div
          className="cookie-consent-prefs"
          data-testid="cookie-preferences-panel"
        >
          <div className="cookie-pref-item">
            <div>
              <strong>{copy.essentialTitle}</strong>
              <small>{copy.essentialDesc}</small>
            </div>
            <span className="cookie-always-on">{copy.alwaysOn}</span>
          </div>
          <label htmlFor="cookie-ui-prefs-checkbox" className="cookie-pref-item cookie-pref-toggle">
            <div>
              <strong>{copy.uiPrefTitle}</strong>
              <small>{copy.uiPrefDesc}</small>
            </div>
            <input
              id="cookie-ui-prefs-checkbox"
              name="uiPreferences"
              type="checkbox"
              data-testid="cookie-ui-prefs-checkbox"
              checked={uiPreferences}
              onChange={(e) => setUiPreferences(e.target.checked)}
            />
          </label>
          <div className="cookie-pref-footer">
            <button
              type="button"
              className="primary"
              data-testid="cookie-save-preferences"
              onClick={() => commit(uiPreferences)}
            >
              {copy.savePreferences}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
