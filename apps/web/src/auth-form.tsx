import React, { useEffect, useId, useRef, useState } from "react";
import type { Locale, User } from "../../../packages/contracts/index.js";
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
import { AuthAmbientBackdrop } from "./shell/AuthAmbientBackdrop.js";

export type AuthFieldErrorCode =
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

export const CONFIRM_MISMATCH_DEBOUNCE_MS = 350;

export function isAuthFieldErrorCode(code: string): code is AuthFieldErrorCode {
  return AUTH_FIELD_ERROR_CODES.has(code);
}

export function getAuthFieldInvalidState(
  fieldErrorCode: string | null | undefined,
  showPasswordMismatch: boolean,
): {
  name: boolean;
  email: boolean;
  password: boolean;
  confirmPassword: boolean;
  dateOfBirth: boolean;
} {
  return {
    name: fieldErrorCode === "INVALID_NAME",
    email: fieldErrorCode === "INVALID_EMAIL",
    password: fieldErrorCode === "INVALID_PASSWORD",
    confirmPassword: showPasswordMismatch,
    dateOfBirth: fieldErrorCode === "INVALID_BIRTH_DATE",
  };
}

let authDraft = {
  register: false,
  name: "",
  email: "",
  dateOfBirth: "",
};

export function shouldShowPasswordMismatch({
  register,
  password,
  confirmPassword,
  confirmTouched,
  submitted,
}: {
  register: boolean;
  password: string;
  confirmPassword: string;
  confirmTouched: boolean;
  submitted: boolean;
}): boolean {
  return (
    register &&
    (confirmTouched || submitted) &&
    confirmPassword !== password
  );
}

export function getAuthSubmitValidationError({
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
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.trim().length > 254
  ) {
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

export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  remove?: (id: string) => void;
}

type TurnstileWindow = {
  turnstile?: TurnstileApi;
};

type TurnstileScriptLike = {
  src: string;
  async: boolean;
  defer: boolean;
  addEventListener: (
    event: "load" | "error",
    handler: () => void,
    options?: { once?: boolean },
  ) => void;
};

type TurnstileDocumentLike = {
  head?: { appendChild: (node: unknown) => unknown } | null;
  documentElement?: { appendChild: (node: unknown) => unknown } | null;
  querySelector?: (selector: string) => TurnstileScriptLike | null;
  createElement: (tag: string) => TurnstileScriptLike;
};

const turnstileLoadPromises = new WeakMap<object, Promise<TurnstileApi | null>>();

export function ensureTurnstileScript(
  doc: TurnstileDocumentLike,
  win: TurnstileWindow,
): Promise<TurnstileApi | null> {
  if (win.turnstile) return Promise.resolve(win.turnstile);
  const existingPromise = turnstileLoadPromises.get(doc);
  if (existingPromise) return existingPromise;
  const loader = new Promise<TurnstileApi | null>((resolve) => {
    const onLoad = () => {
      if (win.turnstile) {
        resolve(win.turnstile);
      } else {
        turnstileLoadPromises.delete(doc);
        resolve(null);
      }
    };
    const onError = () => {
      turnstileLoadPromises.delete(doc);
      resolve(null);
    };
    const existingTag = doc.querySelector?.(
      `script[src="${TURNSTILE_SCRIPT_URL}"]`,
    );
    if (existingTag) {
      existingTag.addEventListener("load", onLoad, { once: true });
      existingTag.addEventListener("error", onError, { once: true });
      return;
    }
    const parent = doc.head ?? doc.documentElement;
    if (!parent) {
      turnstileLoadPromises.delete(doc);
      resolve(null);
      return;
    }
    const scriptEl = doc.createElement("script");
    scriptEl.src = TURNSTILE_SCRIPT_URL;
    scriptEl.async = true;
    scriptEl.defer = true;
    scriptEl.addEventListener("load", onLoad, { once: true });
    scriptEl.addEventListener("error", onError, { once: true });
    parent.appendChild(scriptEl);
  });
  turnstileLoadPromises.set(doc, loader);
  return loader;
}

export function mountTurnstileWidget(params: {
  siteKey: string;
  container: HTMLElement | null;
  onToken: (token: string) => void;
  win?: TurnstileWindow;
  doc?: TurnstileDocumentLike;
}): () => void {
  const key = params.siteKey.trim();
  if (!key || !params.container) return () => {};
  const targetWin =
    params.win ??
    (typeof window !== "undefined" ? (window as unknown as TurnstileWindow) : undefined);
  const targetDoc =
    params.doc ??
    (typeof document !== "undefined"
      ? (document as unknown as TurnstileDocumentLike)
      : undefined);
  if (!targetWin || !targetDoc) return () => {};
  let disposed = false;
  let widgetId: string | null = null;
  let activeApi: TurnstileApi | null = null;
  const renderWith = (api: TurnstileApi | null) => {
    if (disposed || !api || !params.container) return;
    activeApi = api;
    widgetId = api.render(params.container, {
      sitekey: key,
      callback: (token) => {
        if (!disposed) params.onToken(token);
      },
      "expired-callback": () => {
        if (!disposed) params.onToken("");
      },
      "error-callback": () => {
        if (!disposed) params.onToken("");
      },
    });
  };
  if (targetWin.turnstile) {
    renderWith(targetWin.turnstile);
  } else {
    void ensureTurnstileScript(targetDoc, targetWin).then(renderWith);
  }
  return () => {
    disposed = true;
    if (activeApi && widgetId !== null) {
      activeApi.remove?.(widgetId);
      widgetId = null;
    }
  };
}

export function resolveTurnstileSiteKey(override?: string): string {
  if (typeof override === "string") return override.trim();
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return typeof env?.VITE_TURNSTILE_SITE_KEY === "string"
    ? env.VITE_TURNSTILE_SITE_KEY.trim()
    : "";
}

export function Auth({
  locale,
  onUser,
  initialRegister,
  initialMfaRequired,
  turnstileSiteKey,
}: {
  locale: Locale;
  onUser: (u: User) => void;
  initialRegister?: boolean;
  initialMfaRequired?: boolean;
  turnstileSiteKey?: string;
}) {
  const t = translator(locale);
  const errorId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const confirmPasswordId = useId();
  const confirmErrorId = useId();
  const dobErrorId = useId();
  const mfaInputId = useId();
  const mfaErrorId = useId();
  const [register, setRegister] = useState(initialRegister ?? authDraft.register);
  const [name, setName] = useState(authDraft.name);
  const [email, setEmail] = useState(authDraft.email);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmBlurred, setConfirmBlurred] = useState(false);
  const [confirmMismatchReady, setConfirmMismatchReady] = useState(false);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mfaInputRef = useRef<HTMLInputElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState(authDraft.dateOfBirth);
  const [mfaRequired, setMfaRequired] = useState(Boolean(initialMfaRequired));
  const [totpCode, setTotpCode] = useState("");
  const [mfaError, setMfaError] = useState<"MFA_REQUIRED" | "INVALID_MFA_CODE" | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [fieldError, setFieldError] = useState<AuthFieldErrorCode | null>(null);
  const [error, setError] = useState<DisplayError>("");
  const [busy, setBusy] = useState(false);
  const activeTurnstileSiteKey = resolveTurnstileSiteKey(turnstileSiteKey);

  const clearConfirmTimer = () => {
    if (confirmTimerRef.current !== null) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  };

  useEffect(() => clearConfirmTimer, []);
  useEffect(() => {
    if (!register && mfaRequired) {
      mfaInputRef.current?.focus();
    }
  }, [register, mfaRequired]);
  useEffect(() => {
    if (!register || !activeTurnstileSiteKey) return;
    return mountTurnstileWidget({
      siteKey: activeTurnstileSiteKey,
      container: turnstileRef.current,
      onToken: setTurnstileToken,
    });
  }, [register, activeTurnstileSiteKey]);

  const scheduleMismatchCheck = (
    nextPassword: string,
    nextConfirm: string,
    blurredOrSubmitted: boolean,
  ) => {
    clearConfirmTimer();
    if (nextConfirm === nextPassword) {
      setConfirmMismatchReady(false);
      return;
    }
    if (!blurredOrSubmitted) {
      setConfirmMismatchReady(false);
      return;
    }
    setConfirmMismatchReady(false);
    confirmTimerRef.current = setTimeout(() => {
      confirmTimerRef.current = null;
      setConfirmMismatchReady(true);
    }, CONFIRM_MISMATCH_DEBOUNCE_MS);
  };

  const showPasswordMismatch = shouldShowPasswordMismatch({
    register,
    password,
    confirmPassword,
    confirmTouched: confirmMismatchReady,
    submitted,
  });

  const fieldInvalid = getAuthFieldInvalidState(fieldError, showPasswordMismatch);
  const birthDateBounds = getBirthDateBounds();

  const updateField = <K extends keyof typeof authDraft>(
    key: K,
    val: (typeof authDraft)[K],
  ) => {
    authDraft[key] = val;
    if (key === "register") setRegister(val as boolean);
    if (key === "name") {
      setName(val as string);
      if (fieldError === "INVALID_NAME") setFieldError(null);
    }
    if (key === "email") {
      setEmail(val as string);
      if (fieldError === "INVALID_EMAIL") setFieldError(null);
    }
    if (key === "dateOfBirth") {
      setDateOfBirth(val as string);
      if (fieldError === "INVALID_BIRTH_DATE") setFieldError(null);
    }
  };

  const switchMode = (nextRegister: boolean) => {
    clearConfirmTimer();
    updateField("register", nextRegister);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setConfirmBlurred(false);
    setConfirmMismatchReady(false);
    setSubmitted(false);
    setMfaRequired(false);
    setTotpCode("");
    setMfaError(null);
    setTurnstileToken("");
    setFieldError(null);
    setError("");
  };

  return (
    <div className="auth-form auth-card-liquid">
      <AuthAmbientBackdrop />
      <div className="auth-header">
        <h2>{t(register ? "createAccount" : "login")}</h2>
      </div>
      <div className="tabs auth-tabs-glass" role="tablist">
        <button
          type="button"
          aria-pressed={!register}
          className={!register ? "selected" : ""}
          onClick={() => switchMode(false)}
        >
          <AppIcon name="user" size={15} />
          <span>{t("login")}</span>
        </button>
        <button
          type="button"
          aria-pressed={register}
          className={register ? "selected" : ""}
          onClick={() => switchMode(true)}
        >
          <AppIcon name="shield" size={15} />
          <span>{t("createAccount")}</span>
        </button>
      </div>
      <form
        noValidate
        className="auth-liquid-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          setSubmitted(true);
          const invalid = getAuthSubmitValidationError({
            register,
            name,
            email,
            password,
            confirmPassword,
            dateOfBirth,
          });
          if (invalid === "PASSWORD_MISMATCH") {
            clearConfirmTimer();
            setConfirmMismatchReady(true);
            setFieldError(null);
            setError("");
            return;
          }
          if (invalid) {
            setFieldError(invalid);
            setError("");
            return;
          }
          setBusy(true);
          setFieldError(null);
          setMfaError(null);
          setError("");
          const trimmedTurnstile = turnstileToken.trim() || undefined;
          const trimmedTotp = mfaRequired ? totpCode.trim() || undefined : undefined;
          const payload = register
            ? {
                name,
                email: email.trim(),
                password,
                uiLocale: locale,
                dateOfBirth,
                turnstileToken: trimmedTurnstile,
              }
            : {
                email: email.trim(),
                password,
                totpCode: trimmedTotp,
              };
          const request =
            typeof payload.dateOfBirth === "string"
              ? registerAccount(payload)
              : loginAccount(payload);
          request
            .then((r) => {
              clearConfirmTimer();
              authDraft = {
                register: false,
                name: "",
                email: "",
                dateOfBirth: "",
              };
              setPassword("");
              setConfirmPassword("");
              setShowPassword(false);
              setShowConfirmPassword(false);
              setConfirmBlurred(false);
              setConfirmMismatchReady(false);
              setSubmitted(false);
              setMfaRequired(false);
              setTotpCode("");
              setMfaError(null);
              setTurnstileToken("");
              setFieldError(null);
              onUser(r.user);
            })
            .catch((err) => {
              if (
                !register &&
                err instanceof ApiError &&
                (err.code === "MFA_REQUIRED" || err.code === "INVALID_MFA_CODE")
              ) {
                setMfaRequired(true);
                setMfaError(err.code);
                if (err.code === "INVALID_MFA_CODE") setTotpCode("");
                setFieldError(null);
                setError("");
              } else if (err instanceof ApiError && isAuthFieldErrorCode(err.code)) {
                setFieldError(err.code);
                setError("");
              } else {
                setFieldError(null);
                setError(err);
              }
            })
            .finally(() => setBusy(false));
        }}
      >
        {register && (
          <div className="auth-field-group">
            <label className="auth-field-label">
              {t("name")}
              <input
                autoComplete="name"
                required
                maxLength={80}
                aria-invalid={fieldInvalid.name || undefined}
                aria-describedby={fieldInvalid.name ? nameErrorId : undefined}
                value={name}
                placeholder={
                  locale === "vi"
                    ? "Ví dụ: Nguyễn Văn An"
                    : locale === "zh"
                      ? "例如：张伟"
                      : "e.g. Alex Morgan"
                }
                onChange={(e) => updateField("name", e.target.value)}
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
          <label className="auth-field-label">
            {t("email")}
            <input
              type="email"
              autoComplete="email"
              required
              aria-invalid={fieldInvalid.email || undefined}
              aria-describedby={fieldInvalid.email ? emailErrorId : undefined}
              value={email}
              placeholder={locale === "vi" ? "ten@vi-du.com" : "name@example.com"}
              onChange={(e) => updateField("email", e.target.value)}
            />
          </label>
          {fieldInvalid.email && (
            <div id={emailErrorId} role="alert" className="auth-inline-error">
              <AppIcon name="warning" tone="rose" size={14} />
              <span>{errorMessage("INVALID_EMAIL", locale)}</span>
            </div>
          )}
        </div>
        <div className="auth-field-group">
          <label htmlFor={passwordId} className="auth-field-label">
            {t("password")}
          </label>
          <div className="auth-password-field">
            <input
              id={passwordId}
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
                const nextPassword = e.target.value;
                setPassword(nextPassword);
                if (fieldError === "INVALID_PASSWORD") setFieldError(null);
                if (register) {
                  scheduleMismatchCheck(
                    nextPassword,
                    confirmPassword,
                    confirmBlurred || submitted,
                  );
                }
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
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={256}
                aria-invalid={fieldInvalid.confirmPassword || undefined}
                aria-describedby={fieldInvalid.confirmPassword ? confirmErrorId : undefined}
                value={confirmPassword}
                placeholder={t("confirmPasswordPlaceholder")}
                onChange={(e) => {
                  const nextConfirm = e.target.value;
                  setConfirmPassword(nextConfirm);
                  scheduleMismatchCheck(
                    password,
                    nextConfirm,
                    confirmBlurred || submitted,
                  );
                }}
                onBlur={() => {
                  setConfirmBlurred(true);
                  clearConfirmTimer();
                  setConfirmMismatchReady(
                    Boolean(confirmPassword.length > 0 && confirmPassword !== password),
                  );
                }}
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={t(
                  showConfirmPassword ? "hidePassword" : "showPassword",
                )}
                title={t(
                  showConfirmPassword ? "hidePassword" : "showPassword",
                )}
                aria-pressed={showConfirmPassword}
                onClick={() => setShowConfirmPassword((prev) => !prev)}
              >
                <AppIcon
                  name={showConfirmPassword ? "eye-off" : "eye"}
                  size={18}
                />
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
        {register && (
          <div className="auth-field-group">
            <label className="auth-field-label auth-dob-label">
              {t("dateOfBirth")}
              <input
                type="date"
                required
                min={birthDateBounds.min}
                max={birthDateBounds.max}
                aria-invalid={fieldInvalid.dateOfBirth || undefined}
                aria-describedby={fieldInvalid.dateOfBirth ? dobErrorId : undefined}
                value={dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
              />
            </label>
            <small className="muted auth-dob-hint">{t("dobAgeRangeHint")}</small>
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
            <label className="auth-field-label">
              {t("turnstileLabel")}
              <input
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
        <button
          type="submit"
          className="primary auth-submit-btn"
          disabled={busy}
        >
          <AppIcon name={register ? "user" : "arrow-right"} size={16} />
          <span>{busy ? t("loading") : t(register ? "register" : "login")}</span>
        </button>
      </form>
      {register && <p className="muted auth-age-notice">{t("ageNotice")}</p>}
    </div>
  );
}
