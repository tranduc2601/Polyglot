import React, { useId, useState } from "react";
import type { Locale, User } from "../../../packages/contracts/index.js";
import { isValidBirthDate } from "../../../packages/contracts/age.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { translator } from "./i18n.js";
import { Alert } from "./ui.js";
import { AppIcon } from "./app-icons.js";

// Preserve non-sensitive draft across Basic/Cinematic presentation switches (never retain plaintext password)
let authDraft = {
  register: false,
  name: "",
  email: "",
  dateOfBirth: "",
};

export function Auth({
  locale,
  onUser,
}: {
  locale: Locale;
  onUser: (u: User) => void;
}) {
  const t = translator(locale);
  const errorId = useId();
  const [register, setRegister] = useState(authDraft.register);
  const [name, setName] = useState(authDraft.name);
  const [email, setEmail] = useState(authDraft.email);
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState(authDraft.dateOfBirth);
  const [error, setError] = useState<DisplayError>("");
  const [busy, setBusy] = useState(false);

  const updateField = <K extends keyof typeof authDraft>(
    key: K,
    val: (typeof authDraft)[K],
  ) => {
    authDraft[key] = val;
    if (key === "register") setRegister(val as boolean);
    if (key === "name") setName(val as string);
    if (key === "email") setEmail(val as string);
    if (key === "dateOfBirth") setDateOfBirth(val as string);
  };

  return (
    <div className="auth-form auth-card-liquid">
      <div className="auth-header">
        <h2>{t(register ? "createAccount" : "login")}</h2>
      </div>
      <div className="tabs auth-tabs-glass" role="tablist">
        <button
          type="button"
          aria-pressed={!register}
          className={!register ? "selected" : ""}
          onClick={() => updateField("register", false)}
        >
          <AppIcon name="user" size={15} />
          <span>{t("login")}</span>
        </button>
        <button
          type="button"
          aria-pressed={register}
          className={register ? "selected" : ""}
          onClick={() => updateField("register", true)}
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
          const invalid =
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            email.trim().length > 254
              ? "INVALID_EMAIL"
              : password.length < 10 || password.length > 256
                ? "INVALID_PASSWORD"
                : register && (!name.trim() || name.trim().length > 80)
                  ? "INVALID_NAME"
                  : register && !isValidBirthDate(dateOfBirth)
                    ? "INVALID_BIRTH_DATE"
                    : null;
          if (invalid) {
            setError(new ApiError(400, invalid, invalid));
            return;
          }
          setBusy(true);
          setError("");
          api<{ user: User }>(
            register ? "/auth/register" : "/auth/login",
            "POST",
            register
              ? {
                  name,
                  email: email.trim(),
                  password,
                  uiLocale: locale,
                  dateOfBirth,
                }
              : { email: email.trim(), password },
          )
            .then((r) => {
              authDraft = {
                register: false,
                name: "",
                email: "",
                dateOfBirth: "",
              };
              setPassword("");
              onUser(r.user);
            })
            .catch((err) => setError(err))
            .finally(() => setBusy(false));
        }}
      >
        {register && (
          <label className="auth-field-label">
            {t("name")}
            <input
              autoComplete="name"
              required
              maxLength={80}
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
        )}
        <label className="auth-field-label">
          {t("email")}
          <input
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? errorId : undefined}
            value={email}
            placeholder={locale === "vi" ? "ten@vi-du.com" : "name@example.com"}
            onChange={(e) => updateField("email", e.target.value)}
          />
        </label>
        <label className="auth-field-label">
          {t("password")}
          <input
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={10}
            maxLength={256}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? errorId : undefined}
            value={password}
            placeholder={
              locale === "vi"
                ? "Tối thiểu 10 ký tự"
                : locale === "zh"
                  ? "至少10个字符"
                  : "At least 10 characters"
            }
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {register && (
          <label className="auth-field-label auth-dob-label">
            {t("dateOfBirth")}
            <input
              type="date"
              required
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={dateOfBirth}
              onChange={(e) => updateField("dateOfBirth", e.target.value)}
            />
          </label>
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
