import React, { useEffect, useState } from "react";
import { SignOut } from "@phosphor-icons/react";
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
  exportMyData,
  revokeMySession,
  useData,
  type DisplayError,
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
      data-testid="settings-cursor-trail-row"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "10px 12px",
        borderRadius: "var(--radius-md, 10px)",
        border: "1px solid var(--border)",
        marginTop: "10px",
      }}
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

export function AccountDeleteDisclosure({
  locale,
  onDeleted,
}: {
  locale: Locale;
  onDeleted?: () => void;
}) {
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
      className="card settings-danger-zone"
      data-testid="settings-danger-zone"
    >
      <details
        className="settings-delete-disclosure"
        data-testid="settings-delete-disclosure"
      >
        <summary className="settings-delete-summary">{copy.summary}</summary>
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
            <label className="settings-delete-field">
              <span>{copy.passwordLabel}</span>
              <input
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
            <label className="settings-delete-confirm">
              <input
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
  return (
    <>
      <PageHeader title={t("settings")} />
      <section className="card settings-card">
        <h3>{user.name}</h3>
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
        <h3>{t("ageNotice")}</h3>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (saving) return;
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
          <label>
            {t("dateOfBirth")}
            <input
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={dateOfBirth}
              readOnly={user.ageAssurance === "verified"}
              aria-readonly={user.ageAssurance === "verified"}
              onChange={(event) => {
                if (user.ageAssurance !== "verified") {
                  setDateOfBirth(event.target.value);
                }
              }}
              required
            />
          </label>
          {user.ageAssurance === "verified" && (
            <small style={{ display: "block", color: "var(--muted)", marginTop: "4px" }}>
              {locale === "vi"
                ? "Ngày sinh đã xác minh và khóa thay đổi để bảo vệ an toàn tài khoản."
                : locale === "zh"
                  ? "已核验的出生日期已锁定，不可直接修改。"
                  : "Verified date of birth is locked for account assurance."}
            </small>
          )}
          <div className="action-row">
            <button className="primary" disabled={saving}>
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
        <h3>{locale === "vi" ? "Bảo mật tài khoản & Xuất dữ liệu" : locale === "zh" ? "账户安全与数据导出" : "Account Security & Data Export"}</h3>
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
          <label>
            {locale === "vi" ? "Mật khẩu hiện tại" : locale === "zh" ? "当前密码" : "Current password"}
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </label>
          <label>
            {locale === "vi" ? "Mật khẩu mới (tối thiểu 10 ký tự)" : locale === "zh" ? "新密码（至少10位）" : "New password (min 10 chars)"}
            <input type="password" required minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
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
            <button type="button" className="mini-pill" onClick={() => setSessionRev((n) => n + 1)}>
              {t("retry")}
            </button>
          </div>
          {(Array.isArray(sessions.data) ? sessions.data : []).map((s) => (
            <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "0.82rem" }}>
                {s.userAgent || "Session"} · {new Date(s.createdAt).toLocaleString()} {s.current ? "(Current)" : ""}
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
      <ProductFeedbackForm key={user.id} />
      <section
        className="card settings-account-actions-card"
        data-testid="settings-account-actions"
      >
        <div className="settings-account-actions-meta">
          <h3>
            {locale === "vi"
              ? "Phiên đăng nhập & Tài khoản"
              : locale === "zh"
                ? "账户会话"
                : "Account Session"}
          </h3>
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
      </section>
      <AccountDeleteDisclosure
        locale={locale}
        onDeleted={onAccountDeleted ?? onLogout}
      />
    </>
  );
}
