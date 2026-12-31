import React, { Suspense, lazy, useEffect, useId, useRef, useState } from "react";
import type { Locale, ThemeMode, User } from "../../../packages/contracts/index.js";
import { getBirthDateBounds, isValidBirthDate } from "../../../packages/contracts/age.js";
import { errorMessage } from "../../../packages/contracts/errors.js";
import {
  ApiError,
  login as loginAccount,
  register as registerAccount,
  type DisplayError,
} from "./api.js";
import { translator } from "./i18n.js";
import { Alert } from "./ui.js";
import { AppIcon } from "./app-icons.js";
import { Moon, Sun } from "./shell/phosphor-types.js";
import { resolveLampDarkActive } from "./theme.js";

export const GUEST_LANDING_ROUTE = "courses" as const;

type AuthLegalTab = "terms" | "privacy";

type AuthFieldErrorCode =
  | "INVALID_EMAIL"
  | "INVALID_PASSWORD"
  | "INVALID_NAME"
  | "INVALID_BIRTH_DATE";

const AUTH_FIELD_ERROR_CODES = new Set<string>([
  "INVALID_EMAIL",
  "INVALID_PASSWORD",
  "INVALID_NAME",
  "INVALID_BIRTH_DATE",
]);

const GUEST_CTA_COPY: Record<Locale, string> = {
  vi: "Trải nghiệm không cần đăng nhập",
  en: "Explore without signing in",
  zh: "免登录立即体验",
};

const LazyAuthLegalModal = lazy(() =>
  import("./auth-form.js").then((m) => ({ default: m.AuthLegalModal })),
);

function resolveTurnstileSiteKey(override?: string): string {
  if (typeof override === "string") return override.trim();
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return typeof env?.VITE_TURNSTILE_SITE_KEY === "string"
    ? env.VITE_TURNSTILE_SITE_KEY.trim()
    : "";
}

function getSubmitValidationError({
  register,
  name,
  email,
  password,
  confirmPassword,
  dateOfBirth,
}: {
  register: boolean;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
}): "INVALID_EMAIL" | "INVALID_PASSWORD" | "PASSWORD_MISMATCH" | "INVALID_NAME" | "INVALID_BIRTH_DATE" | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) {
    return "INVALID_EMAIL";
  }
  if (password.length < 10 || password.length > 256) {
    return "INVALID_PASSWORD";
  }
  if (register && (!name.trim() || name.trim().length > 80)) {
    return "INVALID_NAME";
  }
  if (register && confirmPassword !== password) {
    return "PASSWORD_MISMATCH";
  }
  if (register && !isValidBirthDate(dateOfBirth)) {
    return "INVALID_BIRTH_DATE";
  }
  return null;
}

export function AuthThemeToggle({
  locale,
  mode,
  onChange,
  disabled,
}: {
  locale: Locale;
  mode: ThemeMode;
  onChange: (value: "light" | "dark") => void | Promise<void>;
  disabled?: boolean;
}) {
  const t = translator(locale);
  const isDark = resolveLampDarkActive(mode);
  const label = isDark ? t("switchToLightMode") : t("switchToDarkMode");

  return (
    <button
      type="button"
      className="header-icon-btn auth-theme-toggle-btn"
      data-testid="auth-theme-toggle"
      data-theme-icon={isDark ? "moon" : "sun"}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      disabled={disabled}
      onClick={() => void onChange(isDark ? "light" : "dark")}
    >
      {isDark ? (
        <Moon size={18} weight="bold" aria-hidden="true" />
      ) : (
        <Sun size={18} weight="bold" aria-hidden="true" />
      )}
    </button>
  );
}

export function AuthCinematicForm({
  locale,
  onUser,
  initialRegister,
  initialMfaRequired,
  turnstileSiteKey,
  onModeChange,
  onTryGuest,
  onInputFocusChange,
}: {
  locale: Locale;
  onUser: (u: User) => void;
  initialRegister?: boolean;
  initialMfaRequired?: boolean;
  turnstileSiteKey?: string;
  onModeChange?: (isRegister: boolean) => void;
  onTryGuest?: () => void;
  onInputFocusChange?: (focused: boolean) => void;
}) {
  const t = translator(locale);
  const errorId = useId();
  const nameId = useId();
  const nameErrorId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const confirmPasswordId = useId();
  const confirmErrorId = useId();
  const dobId = useId();
  const dobErrorId = useId();
  const mfaInputId = useId();
  const mfaErrorId = useId();
  const turnstileInputId = useId();
  const legalErrorId = useId();

  const [register, setRegister] = useState(Boolean(initialRegister));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmBlurred, setConfirmBlurred] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(Boolean(initialMfaRequired));
  const [totpCode, setTotpCode] = useState("");
  const [mfaError, setMfaError] = useState<"MFA_REQUIRED" | "INVALID_MFA_CODE" | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [fieldError, setFieldError] = useState<AuthFieldErrorCode | null>(null);
  const [error, setError] = useState<DisplayError>("");
  const [busy, setBusy] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<AuthLegalTab | null>(null);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [legalConsentError, setLegalConsentError] = useState(false);

  const mfaInputRef = useRef<HTMLInputElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const legalCheckboxRef = useRef<HTMLInputElement | null>(null);
  const activeTurnstileSiteKey = resolveTurnstileSiteKey(turnstileSiteKey);

  useEffect(() => {
    if (typeof initialRegister === "boolean") {
      setRegister(initialRegister);
    }
  }, [initialRegister]);

  useEffect(() => {
    if (!register || !activeTurnstileSiteKey || !turnstileRef.current) return;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    void import("./auth-form.js").then((m) => {
      if (cancelled || !turnstileRef.current) return;
      dispose = m.mountTurnstileWidget({
        siteKey: activeTurnstileSiteKey,
        container: turnstileRef.current,
        onToken: setTurnstileToken,
      });
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [register, activeTurnstileSiteKey]);

  const birthDateBounds = getBirthDateBounds();
  const showPasswordMismatch =
    register && (confirmBlurred || submitted) && confirmPassword !== password;
  const fieldInvalid = {
    name: fieldError === "INVALID_NAME",
    email: fieldError === "INVALID_EMAIL",
    password: fieldError === "INVALID_PASSWORD",
    confirmPassword: showPasswordMismatch,
    dateOfBirth: fieldError === "INVALID_BIRTH_DATE",
  };

  const switchMode = (nextRegister: boolean) => {
    setRegister(nextRegister);
    setSubmitted(false);
    setFieldError(null);
    setError("");
    setMfaError(null);
    setLegalConsentError(false);
    onModeChange?.(nextRegister);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    setFieldError(null);
    setMfaError(null);
    setLegalConsentError(false);

    if (register && !legalAccepted) {
      setLegalConsentError(true);
      legalCheckboxRef.current?.focus();
      return;
    }

    const validationErr = getSubmitValidationError({
      register,
      name,
      email,
      password,
      confirmPassword,
      dateOfBirth,
    });
    if (validationErr) {
      if (validationErr !== "PASSWORD_MISMATCH") {
        setFieldError(validationErr);
      }
      return;
    }

    if (!register && mfaRequired && !/^[0-9]{6}$/.test(totpCode)) {
      setMfaError("MFA_REQUIRED");
      mfaInputRef.current?.focus();
      return;
    }

    setBusy(true);
    try {
      const result = register
        ? await registerAccount({
            name: name.trim(),
            email: email.trim(),
            password,
            dateOfBirth,
            uiLocale: locale,
            turnstileToken: activeTurnstileSiteKey ? turnstileToken.trim() : undefined,
          })
        : await loginAccount({
            email: email.trim(),
            password,
            totpCode: mfaRequired ? totpCode : undefined,
          });
      onUser(result.user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "MFA_REQUIRED") {
          setMfaRequired(true);
          setMfaError("MFA_REQUIRED");
          requestAnimationFrame(() => mfaInputRef.current?.focus());
        } else if (err.code === "INVALID_MFA_CODE") {
          setMfaRequired(true);
          setMfaError("INVALID_MFA_CODE");
          requestAnimationFrame(() => mfaInputRef.current?.focus());
        } else if (AUTH_FIELD_ERROR_CODES.has(err.code)) {
          setFieldError(err.code as AuthFieldErrorCode);
        } else {
          setError(err);
        }
      } else {
        setError(err as DisplayError);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className="auth-form auth-card-liquid"
        data-auth-presentation="cinematic"
        onFocusCapture={(e) => {
          const tag = (e.target as HTMLElement | null)?.tagName;
          if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
            onInputFocusChange?.(true);
          }
        }}
        onBlurCapture={(e) => {
          const next = e.relatedTarget as HTMLElement | null;
          if (!next || !e.currentTarget.contains(next)) {
            onInputFocusChange?.(false);
          }
        }}
      >
        <div
          className="tabs auth-tabs-glass"
          role="tablist"
          aria-label={t("login")}
        >
          <button
            type="button"
            role="tab"
            className={!register ? "selected" : ""}
            aria-selected={!register}
            onClick={() => switchMode(false)}
          >
            <AppIcon name="sign-in" size={15} />
            <span>{t("login")}</span>
          </button>
          <button
            type="button"
            role="tab"
            className={register ? "selected" : ""}
            aria-selected={register}
            onClick={() => switchMode(true)}
          >
            <AppIcon name="user" size={15} />
            <span>{t("register")}</span>
          </button>
        </div>
        <div className="auth-book-leaf-stage">
          <div className="auth-book-page-content">
            <form
              className={`auth-liquid-form${register ? " is-signup" : ""}`}
              noValidate
              onSubmit={(e) => void submit(e)}
            >
              <div className="auth-field-stack">
                {register && (
                  <div className="auth-field-group">
                    <label htmlFor={nameId} className="auth-field-label">
                      {t("name")}
                      <input
                        id={nameId}
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={80}
                        aria-invalid={fieldInvalid.name || undefined}
                        aria-describedby={fieldInvalid.name ? nameErrorId : undefined}
                        value={name}
                        placeholder={
                          locale === "vi"
                            ? "Tên hiển thị của bạn"
                            : locale === "zh"
                              ? "您的显示名称"
                              : "Your display name"
                        }
                        onChange={(e) => {
                          setName(e.target.value);
                          if (fieldError === "INVALID_NAME") setFieldError(null);
                        }}
                      />
                    </label>
                    {fieldInvalid.name && (
                      <div id={nameErrorId} role="alert" className="auth-inline-error">
                        <AppIcon name="warning" tone="rose" size={14} />
                        <span>{errorMessage("INVALID_NAME", locale)}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="auth-field-group">
                  <label htmlFor={emailId} className="auth-field-label">
                    {t("email")}
                    <input
                      id={emailId}
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      aria-invalid={fieldInvalid.email || undefined}
                      aria-describedby={fieldInvalid.email ? emailErrorId : undefined}
                      value={email}
                      placeholder="name@example.com"
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldError === "INVALID_EMAIL") setFieldError(null);
                      }}
                    />
                  </label>
                  {fieldInvalid.email && (
                    <div id={emailErrorId} role="alert" className="auth-inline-error">
                      <AppIcon name="warning" tone="rose" size={14} />
                      <span>{errorMessage("INVALID_EMAIL", locale)}</span>
                    </div>
                  )}
                </div>
                <div className={register ? "auth-signup-row" : undefined}>
                  <div className="auth-field-group">
                    <label htmlFor={passwordId} className="auth-field-label">
                      {t("password")}
                    </label>
                    <div className="auth-password-field">
                      <input
                        id={passwordId}
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={register ? "new-password" : "current-password"}
                        required
                        minLength={10}
                        maxLength={256}
                        aria-invalid={fieldInvalid.password || undefined}
                        aria-describedby={fieldInvalid.password ? passwordErrorId : undefined}
                        value={password}
                        placeholder={
                          locale === "vi"
                            ? "Tối thiểu 10 ký tự"
                            : locale === "zh"
                              ? "至少10个字符"
                              : "At least 10 characters"
                        }
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldError === "INVALID_PASSWORD") setFieldError(null);
                        }}
                      />
                      <button
                        type="button"
                        className="auth-password-toggle"
                        aria-label={t(showPassword ? "hidePassword" : "showPassword")}
                        title={t(showPassword ? "hidePassword" : "showPassword")}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        <AppIcon name={showPassword ? "eye-off" : "eye"} size={18} />
                      </button>
                    </div>
                    {fieldInvalid.password && (
                      <div id={passwordErrorId} role="alert" className="auth-inline-error">
                        <AppIcon name="warning" tone="rose" size={14} />
                        <span>{errorMessage("INVALID_PASSWORD", locale)}</span>
                      </div>
                    )}
                  </div>
                  {register && (
                    <div className="auth-field-group">
                      <label htmlFor={confirmPasswordId} className="auth-field-label">
                        {t("confirmPassword")}
                      </label>
                      <div className="auth-password-field">
                        <input
                          id={confirmPasswordId}
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          minLength={10}
                          maxLength={256}
                          aria-invalid={fieldInvalid.confirmPassword || undefined}
                          aria-describedby={fieldInvalid.confirmPassword ? confirmErrorId : undefined}
                          value={confirmPassword}
                          placeholder={t("confirmPasswordPlaceholder")}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          onBlur={() => setConfirmBlurred(true)}
                        />
                        <button
                          type="button"
                          className="auth-password-toggle"
                          aria-label={t(showConfirmPassword ? "hidePassword" : "showPassword")}
                          title={t(showConfirmPassword ? "hidePassword" : "showPassword")}
                          aria-pressed={showConfirmPassword}
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                        >
                          <AppIcon name={showConfirmPassword ? "eye-off" : "eye"} size={18} />
                        </button>
                      </div>
                      {fieldInvalid.confirmPassword && (
                        <div
                          id={confirmErrorId}
                          role={error || fieldError ? undefined : "alert"}
                          className="auth-inline-error"
                        >
                          <AppIcon name="warning" tone="rose" size={14} />
                          <span>{t("passwordMismatch")}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {register && (
                  <div className="auth-field-group">
                    <label htmlFor={dobId} className="auth-field-label auth-dob-label">
                      {t("dateOfBirth")}
                      <input
                        id={dobId}
                        name="dateOfBirth"
                        type="date"
                        data-empty={dateOfBirth ? "false" : "true"}
                        required
                        min={birthDateBounds.min}
                        max={birthDateBounds.max}
                        aria-invalid={fieldInvalid.dateOfBirth || undefined}
                        aria-describedby={fieldInvalid.dateOfBirth ? dobErrorId : undefined}
                        value={dateOfBirth}
                        onChange={(e) => {
                          setDateOfBirth(e.target.value);
                          if (fieldError === "INVALID_BIRTH_DATE") setFieldError(null);
                        }}
                      />
                    </label>
                    <small className="muted auth-dob-hint" data-testid="auth-dob-hint">
                      {t("dobAgeRangeHint")}
                    </small>
                    {fieldInvalid.dateOfBirth && (
                      <div id={dobErrorId} role="alert" className="auth-inline-error">
                        <AppIcon name="warning" tone="rose" size={14} />
                        <span>{errorMessage("INVALID_BIRTH_DATE", locale)}</span>
                      </div>
                    )}
                  </div>
                )}
                {!register && mfaRequired && (
                  <div className="auth-field-group" data-testid="auth-mfa-group">
                    <label htmlFor={mfaInputId} className="auth-field-label">
                      {t("mfaCodeLabel")}
                    </label>
                    <input
                      id={mfaInputId}
                      name="totpCode"
                      ref={mfaInputRef}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      aria-invalid={mfaError !== null || undefined}
                      aria-describedby={mfaError ? mfaErrorId : undefined}
                      data-testid="auth-mfa-code"
                      value={totpCode}
                      placeholder={t("mfaCodePlaceholder")}
                      onChange={(e) => {
                        setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                        if (mfaError) setMfaError(null);
                      }}
                    />
                    <small className="muted">{t("mfaCodeHint")}</small>
                    {mfaError && (
                      <div id={mfaErrorId} role="alert" className="auth-inline-error">
                        <AppIcon name="warning" tone="rose" size={14} />
                        <span>
                          {t(mfaError === "INVALID_MFA_CODE" ? "mfaCodeInvalid" : "mfaCodeRequired")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
                {register && activeTurnstileSiteKey && (
                  <div className="auth-field-group" data-testid="auth-turnstile-group">
                    <div
                      className="cf-turnstile"
                      data-sitekey={activeTurnstileSiteKey}
                      ref={turnstileRef}
                    />
                    <label htmlFor={turnstileInputId} className="auth-field-label">
                      {t("turnstileLabel")}
                      <input
                        id={turnstileInputId}
                        name="turnstileToken"
                        type="text"
                        autoComplete="off"
                        data-testid="auth-turnstile-token"
                        value={turnstileToken}
                        placeholder={t("turnstilePlaceholder")}
                        onChange={(e) => setTurnstileToken(e.target.value)}
                      />
                    </label>
                  </div>
                )}
                <div id={errorId} className="auth-error-slot" aria-live="polite">
                  <Alert locale={locale}>{error}</Alert>
                </div>
                {register && (
                  <div className="auth-field-group auth-signup-legal-group">
                    <div className="auth-signup-legal-row" data-testid="auth-signup-legal-notice">
                      <input
                        ref={legalCheckboxRef}
                        type="checkbox"
                        id="auth-signup-legal-consent"
                        name="legalConsent"
                        className="auth-signup-legal-checkbox"
                        data-testid="auth-signup-legal-checkbox"
                        checked={legalAccepted}
                        aria-invalid={legalConsentError || undefined}
                        aria-describedby={legalConsentError ? legalErrorId : undefined}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setLegalAccepted(checked);
                          if (checked) setLegalConsentError(false);
                        }}
                      />
                      <label htmlFor="auth-signup-legal-consent" className="auth-signup-legal-label">
                        {t("signupLegalPrefix")}
                        <a
                          href="#terms"
                          className="auth-signup-legal-link"
                          data-testid="auth-signup-terms-link"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setLegalModalTab("terms");
                          }}
                        >
                          {t("signupLegalTerms")}
                        </a>
                        {t("signupLegalAnd")}
                        <a
                          href="#privacy"
                          className="auth-signup-legal-link"
                          data-testid="auth-signup-privacy-link"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setLegalModalTab("privacy");
                          }}
                        >
                          {t("signupLegalPrivacy")}
                        </a>
                        {t("signupLegalSuffix")}
                      </label>
                    </div>
                    {legalConsentError && (
                      <div
                        id={legalErrorId}
                        role="alert"
                        className="auth-inline-error"
                        data-testid="auth-signup-legal-error"
                      >
                        <AppIcon name="warning" tone="rose" size={14} />
                        <span>{t("signupLegalRequiredError")}</span>
                      </div>
                    )}
                  </div>
                )}
                <button type="submit" className="primary auth-submit-btn" disabled={busy}>
                  <span className="auth-submit-label">
                    {busy ? t("loading") : t(register ? "register" : "login")}
                  </span>
                  <span className="auth-submit-badge" aria-hidden="true">
                    <AppIcon name="arrow-right" size={14} />
                  </span>
                </button>
                {onTryGuest && (
                  <div className="auth-cinematic-guest-footer">
                    <button
                      type="button"
                      className="auth-guest-inline-btn"
                      data-testid="auth-guest-cta"
                      onClick={onTryGuest}
                    >
                      <span>{GUEST_CTA_COPY[locale]}</span>
                      <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
                    </button>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
      {legalModalTab !== null && (
        <Suspense fallback={null}>
          <LazyAuthLegalModal
            open
            locale={locale}
            activeTab={legalModalTab}
            onTabChange={setLegalModalTab}
            onAccept={() => {
              setLegalAccepted(true);
              setLegalConsentError(false);
              setLegalModalTab(null);
            }}
            onClose={() => setLegalModalTab(null)}
          />
        </Suspense>
      )}
    </>
  );
}
