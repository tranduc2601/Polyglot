import React, { useEffect, useId, useState } from "react";
import { SignOutIcon as SignOut } from "@phosphor-icons/react/dist/icons/SignOut";
import type {
  Locale,
  User,
} from "../../../../packages/contracts/index.js";
import { isValidBirthDate } from "../../../../packages/contracts/age.js";
import {
  api,
  ApiError,
  changeMyPassword,
  deleteAccount,
  disableTotpMfa,
  enableTotpMfa,
  exportMyData,
  revokeMySession,
  setupTotpMfa,
  useData,
  type DisplayError,
  type TotpSetupPayload,
} from "../api.js";
import { formatExportSummaryCsv, formatSrsAsAnkiTsv, triggerTextDownload } from "../data-export.js";
import { useApp } from "../context.js";
import { PageHeader, Alert } from "../ui.js";
import { readCursorTrailEnabled } from "../shell/StarCursorTrail.js";
import { ThemePicker } from "../theme-picker.js";
import { ThemePresetPicker } from "../theme-preset-picker.js";
import { PresentationPicker } from "../presentation-picker.js";
import { ProductFeedbackForm } from "../product-feedback.js";
import { TimezoneSettings } from "../timezone-settings.js";
import { VoiceProfilePicker } from "../voice-profile-picker.js";

export const CURSOR_TRAIL_STORAGE_KEY = "polyglot.cursor-trail";
export const CURSOR_TRAIL_CHANGE_EVENT = "polyglot:cursor-trail-change";

const CURSOR_TRAIL_COPY: Record<
  Locale,
  { label: string; description: string; on: string; off: string }
> = {
  vi: {
    label: "Hiệu ứng vệt sao con trỏ",
    description: "Hiển thị vệt sao sáng nhẹ theo con trỏ chuột khi di chuyển trên trang.",
    on: "Đang bật",
    off: "Đang tắt",
  },
  en: {
    label: "Star cursor trail",
    description: "Show a subtle stardust trail following your pointer across the page.",
    on: "On",
    off: "Off",
  },
  zh: {
    label: "鼠标星光拖尾效果",
    description: "移动鼠标时在页面上显示柔和的星光拖尾效果。",
    on: "已开启",
    off: "已关闭",
  },
};

export { readCursorTrailEnabled };

export function writeCursorTrailEnabled(enabled: boolean): boolean {
  const value = enabled ? "on" : "off";
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CURSOR_TRAIL_STORAGE_KEY, value);
    }
  } catch {}
  try {
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      window.dispatchEvent(
        new CustomEvent(CURSOR_TRAIL_CHANGE_EVENT, { detail: { enabled } }),
      );
    }
  } catch {}
  return enabled;
}

export function CursorTrailToggle({ locale }: { locale: Locale }) {
  const [enabled, setEnabled] = useState<boolean>(() => readCursorTrailEnabled());
  const copy = CURSOR_TRAIL_COPY[locale] ?? CURSOR_TRAIL_COPY.en;

  useEffect(() => {
    setEnabled(readCursorTrailEnabled());
    const onExternalChange = (event: Event) => {
      const detail = (event as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setEnabled(detail.enabled);
      } else {
        setEnabled(readCursorTrailEnabled());
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CURSOR_TRAIL_STORAGE_KEY) {
        setEnabled(readCursorTrailEnabled());
      }
    };
    window.addEventListener(CURSOR_TRAIL_CHANGE_EVENT, onExternalChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CURSOR_TRAIL_CHANGE_EVENT, onExternalChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    writeCursorTrailEnabled(next);
  };

  return (
    <div
      className="settings-cursor-trail-row"
      data-testid="settings-cursor-trail-row"
    >
      <div style={{ display: "grid", gap: "2px" }}>
        <strong style={{ fontSize: "0.95rem" }}>{copy.label}</strong>
        <small style={{ color: "var(--muted)" }}>{copy.description}</small>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={copy.label}
        data-testid="settings-cursor-trail-toggle"
        className={enabled ? "primary" : ""}
        onClick={toggle}
        style={{
          minWidth: "88px",
          flexShrink: 0,
        }}
      >
        {enabled ? copy.on : copy.off}
      </button>
    </div>
  );
}

export function AdminMfaSection({ locale }: { locale: Locale }) {
  const enableCodeId = useId();
  const disablePasswordId = useId();
  const disableCodeId = useId();
  const [setupData, setSetupData] = useState<TotpSetupPayload | null>(null);
  const [enableCode, setEnableCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [copiedField, setCopiedField] = useState<"secret" | "uri" | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<DisplayError>("");
  const copy =
    locale === "vi"
      ? {
          summary: "Xác thực 2 lớp Quản trị (Admin 2FA — TOTP)",
          hint: "Tạo khóa Base32 mới, thêm vào ứng dụng xác thực (Google Authenticator, 1Password, Bitwarden), rồi nhập mã 6 chữ số để kích hoạt.",
          setupBtn: "Tạo khóa TOTP mới",
          secretLabel: "Khóa bí mật Base32",
          uriLabel: "Liên kết otpauth://",
          copyBtn: "Sao chép",
          copiedBtn: "Đã sao chép",
          enableHeading: "Kích hoạt 2FA",
          codeLabel: "Mã xác thực 6 chữ số",
          enableBtn: "Bật 2FA",
          disableHeading: "Tắt 2FA",
          passwordLabel: "Mật khẩu hiện tại",
          disableBtn: "Tắt 2FA",
          setupOk: "Đã tạo khóa TOTP mới. Thêm vào ứng dụng xác thực rồi nhập mã 6 chữ số để bật.",
          enableOk: "Đã kích hoạt 2FA (TOTP) cho tài khoản quản trị.",
          disableOk: "Đã tắt 2FA (TOTP) cho tài khoản quản trị.",
        }
      : locale === "zh"
        ? {
            summary: "管理员两步验证（Admin 2FA — TOTP）",
            hint: "生成新的 Base32 密钥并添加到身份验证器应用，再输入 6 位验证码以启用。",
            setupBtn: "生成新 TOTP 密钥",
            secretLabel: "Base32 密钥",
            uriLabel: "otpauth:// 链接",
            copyBtn: "复制",
            copiedBtn: "已复制",
            enableHeading: "启用 2FA",
            codeLabel: "6 位验证码",
            enableBtn: "启用 2FA",
            disableHeading: "停用 2FA",
            passwordLabel: "当前密码",
            disableBtn: "停用 2FA",
            setupOk: "已生成新 TOTP 密钥。请添加到验证器应用并输入 6 位验证码以启用。",
            enableOk: "已为管理员账户启用 2FA（TOTP）。",
            disableOk: "已为管理员账户停用 2FA（TOTP）。",
          }
        : {
            summary: "Admin 2FA (TOTP)",
            hint: "Generate a Base32 secret, add it to your authenticator app, then enter a 6-digit code to enable.",
            setupBtn: "Generate TOTP secret",
            secretLabel: "Base32 secret",
            uriLabel: "otpauth:// URI",
            copyBtn: "Copy",
            copiedBtn: "Copied",
            enableHeading: "Enable 2FA",
            codeLabel: "6-digit code",
            enableBtn: "Enable 2FA",
            disableHeading: "Disable 2FA",
            passwordLabel: "Current password",
            disableBtn: "Disable 2FA",
            setupOk: "New TOTP secret generated. Add it to your authenticator app and enter a 6-digit code to enable.",
            enableOk: "Admin TOTP 2FA is now enabled.",
            disableOk: "Admin TOTP 2FA has been disabled.",
          };

  const copyValue = (field: "secret" | "uri", value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value).then(() => setCopiedField(field)).catch(() => {});
    }
  };

  return (
    <section
      className="card settings-admin-mfa"
      data-testid="settings-admin-mfa"
      style={{ marginTop: "14px" }}
    >
      <details
        className="settings-admin-mfa-disclosure"
        data-testid="settings-admin-mfa-disclosure"
      >
        <summary>{copy.summary}</summary>
        <div
          style={{
            display: "grid",
            gap: "12px",
            marginTop: "10px",
            minWidth: 0,
            maxWidth: "100%",
          }}
        >
          <p className="muted" style={{ margin: 0 }}>
            {copy.hint}
          </p>
          <div>
            <button
              type="button"
              className="primary"
              data-testid="admin-mfa-setup-btn"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setError("");
                setNotice("");
                setCopiedField(null);
                void setupTotpMfa()
                  .then((data) => {
                    setSetupData(data);
                    setNotice(copy.setupOk);
                  })
                  .catch((err) => setError(err as DisplayError))
                  .finally(() => setBusy(false));
              }}
            >
              {copy.setupBtn}
            </button>
          </div>
          {setupData && (
            <div
              data-testid="admin-mfa-setup-output"
              style={{
                display: "grid",
                gap: "8px",
                padding: "10px 12px",
                borderRadius: "var(--radius-md, 10px)",
                border: "1px solid var(--border)",
                minWidth: 0,
              }}
            >
              <div style={{ display: "grid", gap: "4px", minWidth: 0 }}>
                <strong>{copy.secretLabel}</strong>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", minWidth: 0 }}>
                  <code
                    data-testid="admin-mfa-secret"
                    style={{ overflowWrap: "anywhere", wordBreak: "break-all" }}
                  >
                    {setupData.secret}
                  </code>
                  <button
                    type="button"
                    className="mini-pill"
                    data-testid="admin-mfa-copy-secret"
                    onClick={() => copyValue("secret", setupData.secret)}
                  >
                    {copiedField === "secret" ? copy.copiedBtn : copy.copyBtn}
                  </button>
                </div>
              </div>
              <div style={{ display: "grid", gap: "4px", minWidth: 0 }}>
                <strong>{copy.uriLabel}</strong>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", minWidth: 0 }}>
                  <code
                    data-testid="admin-mfa-uri"
                    style={{ overflowWrap: "anywhere", wordBreak: "break-all", fontSize: "0.82rem" }}
                  >
                    {setupData.otpauthUri}
                  </code>
                  <button
                    type="button"
                    className="mini-pill"
                    data-testid="admin-mfa-copy-uri"
                    onClick={() => copyValue("uri", setupData.otpauthUri)}
                  >
                    {copiedField === "uri" ? copy.copiedBtn : copy.copyBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
          <form
            noValidate
            data-testid="admin-mfa-enable-form"
            style={{ display: "grid", gap: "8px", maxWidth: "420px", minWidth: 0 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (busy || enableCode.trim().length < 6) return;
              setBusy(true);
              setError("");
              setNotice("");
              void enableTotpMfa(enableCode)
                .then(() => {
                  setEnableCode("");
                  setSetupData(null);
                  setNotice(copy.enableOk);
                })
                .catch((err) => setError(err as DisplayError))
                .finally(() => setBusy(false));
            }}
          >
            <strong>{copy.enableHeading}</strong>
            <label htmlFor={enableCodeId}>
              {copy.codeLabel}
              <input
                id={enableCodeId}
                name="adminMfaEnableCode"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                maxLength={6}
                required
                disabled={busy}
                value={enableCode}
                placeholder="000000"
                data-testid="admin-mfa-enable-code"
                onChange={(e) => setEnableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            <button
              type="submit"
              data-testid="admin-mfa-enable-submit"
              disabled={busy || enableCode.length < 6}
            >
              {copy.enableBtn}
            </button>
          </form>
          <form
            noValidate
            data-testid="admin-mfa-disable-form"
            style={{ display: "grid", gap: "8px", maxWidth: "420px", minWidth: 0 }}
            onSubmit={(event) => {
              event.preventDefault();
              if (busy || !disablePassword.trim() || disableCode.length < 6) return;
              setBusy(true);
              setError("");
              setNotice("");
              void disableTotpMfa(disablePassword, disableCode)
                .then(() => {
                  setDisablePassword("");
                  setDisableCode("");
                  setSetupData(null);
                  setNotice(copy.disableOk);
                })
                .catch((err) => setError(err as DisplayError))
                .finally(() => setBusy(false));
            }}
          >
            <strong>{copy.disableHeading}</strong>
            <label htmlFor={disablePasswordId}>
              {copy.passwordLabel}
              <input
                id={disablePasswordId}
                name="adminMfaDisablePassword"
                type="password"
                autoComplete="current-password"
                required
                disabled={busy}
                value={disablePassword}
                data-testid="admin-mfa-disable-password"
                onChange={(e) => setDisablePassword(e.target.value)}
              />
            </label>
            <label htmlFor={disableCodeId}>
              {copy.codeLabel}
              <input
                id={disableCodeId}
                name="adminMfaDisableCode"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                maxLength={6}
                required
                disabled={busy}
                value={disableCode}
                placeholder="000000"
                data-testid="admin-mfa-disable-code"
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            <button
              type="submit"
              data-testid="admin-mfa-disable-submit"
              disabled={busy || !disablePassword.trim() || disableCode.length < 6}
            >
              {copy.disableBtn}
            </button>
          </form>
          {notice && (
            <p role="status" data-testid="admin-mfa-notice" style={{ margin: 0 }}>
              {notice}
            </p>
          )}
          <Alert locale={locale}>{error}</Alert>
        </div>
      </details>
    </section>
  );
}

export function AccountDeleteDisclosure({
  locale,
  onDeleted,
  embedded = false,
}: {
  locale: Locale;
  onDeleted?: () => void;
  embedded?: boolean;
}) {
  const deletePasswordId = useId();
  const deleteConfirmId = useId();
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayError>("");
  const copy =
    locale === "vi"
      ? {
          summary: "Vùng nguy hiểm — Xóa tài khoản vĩnh viễn",
          warning:
            "Hành động này không thể hoàn tác. Tài khoản, phiên đăng nhập, ghi chú, thẻ SRS, lịch sử gia sư và dữ liệu cục bộ trên thiết bị này sẽ bị xóa vĩnh viễn.",
          passwordLabel: "Nhập mật khẩu hiện tại để xác nhận",
          confirmLabel:
            "Tôi hiểu hành động xóa tài khoản là vĩnh viễn và không thể khôi phục.",
          submit: "Xóa tài khoản vĩnh viễn",
          deleting: "Đang xóa tài khoản...",
        }
      : locale === "zh"
        ? {
            summary: "危险操作 — 永久删除账户",
            warning:
              "此操作不可撤销。您的账户、登录会话、学习笔记、SRS 卡片、助教历史及本设备上的本地数据将被永久删除。",
            passwordLabel: "请输入当前密码以确认",
            confirmLabel: "我已了解删除账户为永久操作且无法恢复。",
            submit: "永久删除我的账户",
            deleting: "正在删除账户...",
          }
        : {
            summary: "Danger Zone — Permanently Delete Account",
            warning:
              "This action cannot be undone. Your account, sessions, notes, SRS cards, tutor history, and local browser data on this device will be permanently erased.",
            passwordLabel: "Enter your current password to confirm",
            confirmLabel:
              "I understand that deleting my account is permanent and cannot be undone.",
            submit: "Delete my account permanently",
            deleting: "Deleting account...",
          };
  const canSubmit = !busy && confirmed && password.trim().length > 0;
  return (
    <section
      className={embedded ? "settings-danger-zone settings-danger-zone-embedded" : "card settings-danger-zone"}
      data-testid="settings-danger-zone"
    >
      <details
        className="settings-delete-disclosure"
        data-testid="settings-delete-disclosure"
        data-no-tilt=""
      >
        <summary
          className="settings-delete-summary"
          data-testid="settings-delete-summary"
        >
          {copy.summary}
        </summary>
        <div className="settings-delete-body">
          <p className="settings-delete-warning">{copy.warning}</p>
          <form
            noValidate
            className="settings-delete-form"
            data-testid="settings-delete-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSubmit) return;
              setBusy(true);
              setError("");
              void deleteAccount(password)
                .then(() => {
                  setPassword("");
                  setConfirmed(false);
                  onDeleted?.();
                })
                .catch((err) => setError(err as DisplayError))
                .finally(() => setBusy(false));
            }}
          >
            <label className="settings-delete-field" htmlFor={deletePasswordId}>
              <span>{copy.passwordLabel}</span>
              <input
                id={deletePasswordId}
                type="password"
                name="deleteAccountPassword"
                autoComplete="current-password"
                required
                value={password}
                disabled={busy}
                onChange={(event) => setPassword(event.target.value)}
                data-testid="settings-delete-password"
              />
            </label>
            <label className="settings-delete-confirm" htmlFor={deleteConfirmId}>
              <input
                id={deleteConfirmId}
                name="deleteAccountConfirm"
                type="checkbox"
                checked={confirmed}
                disabled={busy}
                onChange={(event) => setConfirmed(event.target.checked)}
                data-testid="settings-delete-confirm-checkbox"
              />
              <span>{copy.confirmLabel}</span>
            </label>
            <div className="settings-delete-actions">
              <button
                type="submit"
                className="settings-delete-btn"
                data-testid="settings-delete-submit"
                disabled={!canSubmit}
              >
                {busy ? copy.deleting : copy.submit}
              </button>
            </div>
            <Alert>{error}</Alert>
          </form>
        </div>
      </details>
    </section>
  );
}

export function Settings({
  onLogout,
  onAccountDeleted,
}: {
  onLogout?: () => void;
  onAccountDeleted?: () => void;
} = {}) {
  const {
    t,
    user,
    updateUser,
    locale,
    themeMode,
    changeTheme,
    themePreset,
    changeThemePreset,
    presentationMode,
    changePresentationMode,
    preferencesBusy,
    savePreferences,
  } = useApp();
  const dobInputId = useId();
  const currentPasswordId = useId();
  const newPasswordId = useId();
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");
  useEffect(() => {
    setDateOfBirth(user.dateOfBirth ?? "");
  }, [user.dateOfBirth]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<DisplayError>("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [sessionRev, setSessionRev] = useState(0);
  const sessions = useData<Array<{ id: string; createdAt: string; lastSeenAt?: string; userAgent?: string; current?: boolean }>>("/me/sessions", sessionRev);
  const handleExport = async (fmt: "tsv" | "csv" | "json") => {
    if (exportBusy) return;
    setExportBusy(true);
    setMessage("");
    try {
      const data = await exportMyData();
      if (fmt === "tsv") {
        triggerTextDownload("polyglot-srs-anki.tsv", formatSrsAsAnkiTsv(data.srsCards), "text/tab-separated-values;charset=utf-8");
      } else if (fmt === "csv") {
        triggerTextDownload("polyglot-study-export.csv", formatExportSummaryCsv(data), "text/csv;charset=utf-8");
      } else {
        triggerTextDownload("polyglot-backup.json", JSON.stringify(data, null, 2), "application/json;charset=utf-8");
      }
    } catch (err) {
      setMessage(err as DisplayError);
    } finally {
      setExportBusy(false);
    }
  };
  const dobLocked = Boolean(user.dateOfBirth);
  return (
    <div className="settings-page-shell" data-testid="settings-page-shell">
      <PageHeader title={t("settings")} />
      <section className="card settings-card">
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <div className="settings-pickers">
          {themeMode && changeTheme && (
            <ThemePicker
              locale={locale}
              mode={themeMode}
              onChange={changeTheme}
              disabled={preferencesBusy}
            />
          )}
          {presentationMode && changePresentationMode && (
            <PresentationPicker
              locale={locale}
              mode={presentationMode}
              onChange={changePresentationMode}
              disabled={preferencesBusy}
            />
          )}
        </div>
        {changeThemePreset && (
          <ThemePresetPicker
            locale={locale}
            preset={themePreset ?? "noir-gold"}
            onChange={changeThemePreset}
          />
        )}
        <CursorTrailToggle locale={locale} />
        <TimezoneSettings
          user={user}
          locale={locale}
          onUpdateUser={updateUser}
        />
        <VoiceProfilePicker locale={locale} />
        <p className="settings-age-notice" data-testid="settings-age-notice">
          {t("ageNotice")}
        </p>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (saving || dobLocked) return;
            setMessage("");
            if (!isValidBirthDate(dateOfBirth)) {
              setMessage(
                new ApiError(400, "INVALID_BIRTH_DATE", "Invalid birth date"),
              );
              return;
            }
            setSaving(true);
            void (
              savePreferences
                ? savePreferences({ dateOfBirth })
                : api<User>("/me/preferences", "PATCH", { dateOfBirth }).then(
                    updateUser,
                  )
            )
              .catch((error) => setMessage(error))
              .finally(() => setSaving(false));
          }}
        >
          <label htmlFor={dobInputId}>
            {t("dateOfBirth")}
            <input
              id={dobInputId}
              name="dateOfBirth"
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={dateOfBirth}
              readOnly={dobLocked}
              aria-readonly={dobLocked}
              onChange={(event) => {
                if (!dobLocked) {
                  setDateOfBirth(event.target.value);
                }
              }}
              required
            />
          </label>
          {dobLocked && (
            <small
              data-testid="settings-dob-locked-note"
              style={{ display: "block", color: "var(--muted)", marginTop: "4px" }}
            >
              {locale === "vi"
                ? "Ngày sinh đã được ghi nhận và khóa thay đổi để bảo vệ an toàn độ tuổi."
                : locale === "zh"
                  ? "出生日期在注册后已锁定，以保障年龄安全规则。"
                  : "Date of birth is locked after registration for age-safety assurance."}
            </small>
          )}
          <div className="action-row">
            <button className="primary" disabled={saving || dobLocked}>
              {saving ? t("loading") : t("save")}
            </button>
            <button
              type="button"
              onClick={() =>
                void api("/tutor/history", "DELETE")
                  .then(() => {
                    window.dispatchEvent(new Event("polyglot.clear-assistant"));
                    setMessage(t("clearTutor"));
                  })
                  .catch((e) => setMessage(e))
              }
            >
              {t("clearTutor")}
            </button>
          </div>
        </form>
        <Alert>{message}</Alert>
      </section>
      <section className="card settings-security-card" data-testid="settings-security-section" style={{ display: "grid", gap: "12px", marginTop: "14px" }}>
        <h2>{locale === "vi" ? "Bảo mật tài khoản & Xuất dữ liệu" : locale === "zh" ? "账户安全与数据导出" : "Account Security & Data Export"}</h2>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (pwBusy || newPassword.length < 10 || !currentPassword) return;
            setPwBusy(true);
            setMessage("");
            void changeMyPassword({ currentPassword, newPassword })
              .then(() => {
                setCurrentPassword("");
                setNewPassword("");
                setMessage(locale === "vi" ? "Đã đổi mật khẩu thành công." : locale === "zh" ? "密码修改成功。" : "Password updated.");
              })
              .catch((err) => setMessage(err as DisplayError))
              .finally(() => setPwBusy(false));
          }}
          style={{ display: "grid", gap: "8px", maxWidth: "420px" }}
        >
          <label htmlFor={currentPasswordId}>
            {locale === "vi" ? "Mật khẩu hiện tại" : locale === "zh" ? "当前密码" : "Current password"}
            <input id={currentPasswordId} name="currentPassword" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </label>
          <label htmlFor={newPasswordId}>
            {locale === "vi" ? "Mật khẩu mới (tối thiểu 10 ký tự)" : locale === "zh" ? "新密码（至少10位）" : "New password (min 10 chars)"}
            <input id={newPasswordId} name="newPassword" type="password" autoComplete="new-password" required minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </label>
          <button type="submit" disabled={pwBusy || newPassword.length < 10}>
            {locale === "vi" ? "Cập nhật mật khẩu" : locale === "zh" ? "更新密码" : "Update password"}
          </button>
        </form>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }} data-testid="settings-export-bar">
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("tsv")}>
            {locale === "vi" ? "Xuất thẻ Anki (.tsv)" : locale === "zh" ? "导出 Anki 卡片 (.tsv)" : "Export Anki (.tsv)"}
          </button>
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("csv")}>
            {locale === "vi" ? "Xuất CSV" : locale === "zh" ? "导出 CSV" : "Export CSV"}
          </button>
          <button type="button" disabled={exportBusy} onClick={() => void handleExport("json")}>
            {locale === "vi" ? "Sao lưu JSON" : locale === "zh" ? "完整备份 JSON" : "Export JSON Backup"}
          </button>
        </div>
        <div data-testid="settings-sessions-list" style={{ display: "grid", gap: "6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>{locale === "vi" ? "Phiên đăng nhập hoạt động" : locale === "zh" ? "活跃登录会话" : "Active Sessions"}</strong>
            <button
              type="button"
              className="mini-pill"
              data-testid="settings-sessions-refresh"
              onClick={() => setSessionRev((n) => n + 1)}
            >
              {locale === "vi" ? "Làm mới" : locale === "zh" ? "刷新会话" : "Refresh"}
            </button>
          </div>
          {(Array.isArray(sessions.data) ? sessions.data : []).map((s) => (
            <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "0.84rem" }}>
                {s.userAgent || (locale === "vi" ? "Phiên trình duyệt" : locale === "zh" ? "浏览器会话" : "Browser session")} · {new Date(s.createdAt).toLocaleString(locale === "vi" ? "vi-VN" : locale === "zh" ? "zh-CN" : "en-US")}
                {s.current ? (locale === "vi" ? " (Phiên hiện tại)" : locale === "zh" ? "（当前会话）" : " (Current)") : ""}
              </span>
              {!s.current && (
                <button
                  type="button"
                  className="mini-pill"
                  onClick={() => void revokeMySession(s.id).then(() => setSessionRev((n) => n + 1)).catch((err) => setMessage(err as DisplayError))}
                >
                  {locale === "vi" ? "Thu hồi" : locale === "zh" ? "注销" : "Revoke"}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
      {user.role === "admin" && <AdminMfaSection locale={locale} />}
      <ProductFeedbackForm key={user.id} />
      <section
        className="card settings-account-safety-card"
        data-testid="settings-account-safety-card"
      >
        <div
          className="settings-account-actions-block"
          data-testid="settings-account-actions"
        >
          <div className="settings-account-actions-meta">
            <h2>
              {locale === "vi"
                ? "Phiên đăng nhập & Tài khoản"
                : locale === "zh"
                  ? "账户会话"
                  : "Account Session"}
            </h2>
            <p className="muted">
              {locale === "vi"
                ? `Đang đăng nhập bằng ${user.email}. Đăng xuất để đóng phiên trên thiết bị này.`
                : locale === "zh"
                  ? `当前登录账号：${user.email}。退出登录将结束当前设备会话。`
                  : `Signed in as ${user.email}. Log out to end your session on this device.`}
            </p>
          </div>
          <button
            type="button"
            className="settings-logout-btn"
            data-testid="settings-logout-btn"
            onClick={() => onLogout?.()}
          >
            <SignOut size={16} weight="bold" aria-hidden="true" />
            <span>
              {locale === "vi" ? "Đăng xuất" : locale === "zh" ? "退出登录" : "Log out"}
            </span>
          </button>
        </div>
        <AccountDeleteDisclosure
          locale={locale}
          embedded
          onDeleted={onAccountDeleted ?? onLogout}
        />
      </section>
    </div>
  );
}
