import React, { useId, useState } from "react";
import type { User } from "../../../packages/contracts/index.js";
import { api, ApiError } from "./api.js";
import { AppIcon } from "./app-icons.js";

export interface TimezoneSettingsProps {
  user: User;
  locale: "vi" | "en" | "zh";
  onUpdateUser?: (updated: User) => void;
  serverTime?: string;
}

export const CANONICAL_TIMEZONES = [
  { value: "Asia/Ho_Chi_Minh", label: "Asia/Ho_Chi_Minh (UTC+07:00 · Hà Nội, TP.HCM)" },
  { value: "Asia/Bangkok", label: "Asia/Bangkok (UTC+07:00 · Bangkok, Vientiane)" },
  { value: "Asia/Shanghai", label: "Asia/Shanghai (UTC+08:00 · 北京 / 上海 / 广州)" },
  { value: "Asia/Hong_Kong", label: "Asia/Hong_Kong (UTC+08:00 · 香港)" },
  { value: "Asia/Taipei", label: "Asia/Taipei (UTC+08:00 · 台北)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (UTC+09:00 · Tokyo)" },
  { value: "Asia/Seoul", label: "Asia/Seoul (UTC+09:00 · Seoul)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (UTC+08:00 · Singapore)" },
  { value: "Europe/London", label: "Europe/London (UTC+00:00 / +01:00 DST · London)" },
  { value: "Europe/Paris", label: "Europe/Paris (UTC+01:00 / +02:00 DST · Paris, Berlin)" },
  { value: "America/New_York", label: "America/New_York (UTC-05:00 / -04:00 DST · New York)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (UTC-08:00 / -07:00 DST · Los Angeles)" },
  { value: "UTC", label: "UTC (Coordinated Universal Time · Chuẩn quốc tế)" },
] as const;

export const TIMEZONE_TEXT = {
  vi: {
    title: "Múi giờ & Chuỗi ngày học (Streak)",
    subtitle: "Đồng bộ ngày học theo giờ máy chủ UTC để ghi nhận chuỗi ngày học chính xác.",
    currentLabel: "Múi giờ IANA hiện tại:",
    selectLabel: "Chọn múi giờ IANA mới:",
    btnSave: "Lưu múi giờ mới",
    btnIdempotent: "Xác nhận múi giờ hiện tại",
    btnSaving: "Đang lưu...",
    successUpdated: "Đã cập nhật múi giờ thành công!",
    successIdempotent: "Đã xác nhận múi giờ hiện tại (không tốn lượt đổi 30 ngày).",
    cooldownWarningTitle: "Quy tắc đổi múi giờ (30 ngày / lần):",
    cooldownWarningDesc:
      "Mỗi tài khoản chỉ được đổi sang múi giờ khác 1 lần mỗi 30 ngày (720 giờ theo giờ máy chủ).",
    cooldownActiveBadge: "Đang trong thời gian chờ đổi múi giờ (30 ngày)",
    cooldownActiveMsg: (unlockAt: string) =>
      `Tài khoản đang tạm khóa đổi múi giờ. Có thể đổi lại lúc: ${unlockAt}.`,
    streakTitle: "4 hoạt động được tính Streak theo giờ máy chủ:",
    streakSubtitle: "Chuỗi ngày học dựa trên ngày địa phương quy đổi từ giờ máy chủ UTC.",
    condLesson: "1. Hoàn thành bài học (completed lesson)",
    condSrs: "2. Ôn tập thẻ từ vựng SRS đến hạn (due SRS)",
    condMock: "3. Hoàn thành bài thi thử (complete mock)",
    condCheckpoint: "4. Hoàn thành mốc kiểm tra khóa học (checkpoint)",
    disqualifiedTitle: "Không tính Streak:",
    disqualifiedDesc:
      "New-card self-rating (tự đánh giá thẻ mới), làm lại biên lai cũ, điểm xếp hạng thi đấu hoặc đổi giờ thiết bị.",
  },
  en: {
    title: "Timezone & Daily Streak Settings",
    subtitle: "Anchors your daily calendar to server UTC so your study streak stays accurate across devices.",
    currentLabel: "Current IANA Timezone:",
    selectLabel: "Select new IANA timezone:",
    btnSave: "Save New Timezone",
    btnIdempotent: "Confirm Current Timezone",
    btnSaving: "Saving...",
    successUpdated: "Timezone updated successfully!",
    successIdempotent: "Current timezone confirmed (30-day change quota preserved).",
    cooldownWarningTitle: "Timezone change limit (once every 30 days):",
    cooldownWarningDesc:
      "Each account may switch to a different timezone once every 30 days (720 server hours).",
    cooldownActiveBadge: "Timezone Change Cooldown Active (30-day lock)",
    cooldownActiveMsg: (unlockAt: string) =>
      `Timezone change is currently locked. Next change allowed at: ${unlockAt}.`,
    streakTitle: "4 activities that count toward your daily streak:",
    streakSubtitle: "Streak credit is calculated from server UTC converted to your anchored local calendar date.",
    condLesson: "1. Completing a lesson",
    condSrs: "2. Reviewing due SRS flashcards",
    condMock: "3. Completing a mock test",
    condCheckpoint: "4. Completing a course checkpoint",
    disqualifiedTitle: "Not counted toward streak:",
    disqualifiedDesc:
      "New-card self-rating, replaying old receipts, ranked match points, and device clock changes.",
  },
  zh: {
    title: "时区设置与连续学习记录",
    subtitle: "以服务端 UTC 校准您的学习日历，确保连续打卡记录准确无误。",
    currentLabel: "当前 IANA 时区:",
    selectLabel: "选择新 IANA 时区:",
    btnSave: "保存新时区",
    btnIdempotent: "确认当前时区",
    btnSaving: "正在保存...",
    successUpdated: "时区已成功更新！",
    successIdempotent: "当前时区已确认（不消耗 30 天修改额度）。",
    cooldownWarningTitle: "时区更改限制（每 30 天一次）:",
    cooldownWarningDesc:
      "每个账号每 30 天（720 小时）仅允许更改 1 次时区。",
    cooldownActiveBadge: "时区更改冷却中 (30 天)",
    cooldownActiveMsg: (unlockAt: string) =>
      `当前账号处于时区更改冷却期。下次可更改时间: ${unlockAt}。`,
    streakTitle: "计入连续打卡的 4 项学习活动:",
    streakSubtitle: "打卡按服务端 UTC 转换至您锁定的本地日期计算。",
    condLesson: "1. 完成课程学习",
    condSrs: "2. 复习到期的 SRS 记忆卡片",
    condMock: "3. 完成模拟考试",
    condCheckpoint: "4. 完成课程阶段评估",
    disqualifiedTitle: "不计入打卡记录:",
    disqualifiedDesc:
      "新卡片自评、重放旧凭据、排位积分或修改本地设备时钟。",
  },
} as const;

export function TimezoneSettings({ user, locale, onUpdateUser }: TimezoneSettingsProps) {
  const tzSelectId = useId();
  const t = TIMEZONE_TEXT[locale] || TIMEZONE_TEXT.en;
  const currentTimezone = user.ianaTimezone || user.timezone || "Asia/Ho_Chi_Minh";
  const [selectedZone, setSelectedZone] = useState<string>(currentTimezone);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const [cooldownAllowedAt, setCooldownAllowedAt] = useState<string | null>(
    user.timezoneChangeAllowedAt ?? null
  );

  const isCurrentZone = selectedZone === currentTimezone;
  const isCooldownActive =
    !!cooldownAllowedAt && Date.parse(cooldownAllowedAt) > Date.now();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (isCurrentZone) {
      setFeedback({ type: "info", message: t.successIdempotent });
      return;
    }

    if (isCooldownActive) {
      setFeedback({
        type: "error",
        message: t.cooldownActiveMsg(new Date(cooldownAllowedAt!).toLocaleString()),
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const updatedUser = await api<User>("/me/preferences", "PATCH", {
        ianaTimezone: selectedZone,
        timezone: selectedZone,
      });

      setFeedback({ type: "success", message: t.successUpdated });
      if (updatedUser.timezoneChangeAllowedAt) {
        setCooldownAllowedAt(updatedUser.timezoneChangeAllowedAt);
      }
      if (onUpdateUser) {
        onUpdateUser(updatedUser);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 429) {
        const allowedAt = user.timezoneChangeAllowedAt;
        if (allowedAt) {
          setCooldownAllowedAt(allowedAt);
          setFeedback({
            type: "error",
            message: t.cooldownActiveMsg(new Date(allowedAt).toLocaleString()),
          });
        } else {
          setFeedback({ type: "error", message: err.message });
        }
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        setFeedback({ type: "error", message: msg });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="timezone-settings-section"
      data-testid="timezone-settings-section"
      style={{
        display: "grid",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <AppIcon name="clock" tone="sapphire" size={20} />
        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "var(--ink)" }}>
          {t.title}
        </h3>
      </div>
      <p style={{ margin: 0, fontSize: "12.5px", lineHeight: "1.5", color: "var(--muted)" }}>
        {t.subtitle}
      </p>

      {/* Current timezone display */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", fontSize: "13px" }}>
        <span style={{ color: "var(--muted)" }}>{t.currentLabel}</span>
        <strong data-testid="current-timezone-value" style={{ color: "var(--accent-2)", fontFamily: "monospace" }}>
          {currentTimezone}
        </strong>
      </div>

      <form onSubmit={handleSave} style={{ display: "grid", gap: "10px" }}>
        <label htmlFor={tzSelectId} style={{ display: "grid", gap: "4px", fontSize: "12.5px", color: "var(--ink)" }}>
          {t.selectLabel}
          <select
            id={tzSelectId}
            name="ianaTimezone"
            data-testid="timezone-select"
            value={selectedZone}
            onChange={(e) => {
              setSelectedZone(e.target.value);
              setFeedback(null);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "12px",
              background: "var(--input-bg)",
              color: "var(--ink)",
              border: "1px solid var(--border-strong)",
              fontSize: "13px",
            }}
          >
            {CANONICAL_TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="submit"
            className="primary timezone-save-btn"
            data-testid="save-timezone-btn"
            disabled={saving || (isCooldownActive && !isCurrentZone)}
            style={{
              padding: "10px 18px",
              minHeight: "40px",
              fontSize: "0.875rem",
              lineHeight: 1.4,
              letterSpacing: "0.01em",
              fontWeight: 600,
              borderRadius: "10px",
              cursor: saving || (isCooldownActive && !isCurrentZone) ? "not-allowed" : "pointer",
            }}
          >
            {saving ? t.btnSaving : isCurrentZone ? t.btnIdempotent : t.btnSave}
          </button>
        </div>
      </form>

      {/* Feedback message */}
      {feedback && (
        <div
          data-testid="timezone-feedback-message"
          role={feedback.type === "error" ? "alert" : "status"}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            fontSize: "12px",
            background:
              feedback.type === "error"
                ? "rgba(244, 63, 94, 0.18)"
                : feedback.type === "info"
                  ? "rgba(56, 189, 248, 0.18)"
                  : "rgba(16, 185, 129, 0.18)",
            color:
              feedback.type === "error"
                ? "#FDA4AF"
                : feedback.type === "info"
                  ? "#7DD3FC"
                  : "#A7F3D0",
            border: `1px solid ${
              feedback.type === "error"
                ? "rgba(244, 63, 94, 0.4)"
                : feedback.type === "info"
                  ? "rgba(56, 189, 248, 0.4)"
                  : "rgba(16, 185, 129, 0.4)"
            }`,
          }}
        >
          {feedback.message}
        </div>
      )}

      {/* Cooldown notice if locked */}
      {isCooldownActive && (
        <div
          data-testid="timezone-cooldown-badge"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            background: "rgba(244, 63, 94, 0.14)",
            border: "1px solid rgba(244, 63, 94, 0.4)",
            fontSize: "12px",
            lineHeight: "1.5",
            color: "var(--accent-text)",
            display: "grid",
            gap: "4px",
          }}
        >
          <strong>{t.cooldownActiveBadge}</strong>
          <span>{t.cooldownActiveMsg(new Date(cooldownAllowedAt!).toLocaleString())}</span>
        </div>
      )}

      {/* Compact status chips + collapsible policy */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <span className="icon-chip">
          <AppIcon name="clock" tone="sapphire" size={14} />
          <span>{locale === "vi" ? "Chuẩn giờ UTC" : locale === "zh" ? "UTC 校准" : "Server UTC Sync"}</span>
        </span>
        <span className="icon-chip">
          <AppIcon name="shield" tone="rose" size={14} />
          <span>{locale === "vi" ? "Đổi 1 lần / 30 ngày" : locale === "zh" ? "每 30 天限改 1 次" : "30-Day Change Limit"}</span>
        </span>
      </div>

      <details className="timezone-rules-details">
        <summary className="clean-details-summary" style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--muted)" }}>
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <span>
            {locale === "vi" ? "Quy tắc Streak & khóa múi giờ" : locale === "zh" ? "打卡与时区锁定规则详情" : "Streak & timezone policy details"}
          </span>
        </summary>
        <div
          className="timezone-rules-card"
          data-testid="timezone-rules-card"
          style={{ marginTop: "8px" }}
        >
          <div className="timezone-rules-warning-title">
            {t.cooldownWarningTitle}
          </div>
          <div className="timezone-rules-desc">
            {t.cooldownWarningDesc}
          </div>

          <div className="timezone-rules-streak-title">
            {t.streakTitle}
          </div>
          <p className="timezone-rules-subtitle">
            {t.streakSubtitle}
          </p>
          <ul className="timezone-rules-list">
            <li>{t.condLesson}</li>
            <li>{t.condSrs}</li>
            <li>{t.condMock}</li>
            <li>{t.condCheckpoint}</li>
          </ul>

          <div className="timezone-rules-disqualified">
            <strong>{t.disqualifiedTitle}</strong> {t.disqualifiedDesc}
          </div>
        </div>
      </details>
    </div>
  );
}
