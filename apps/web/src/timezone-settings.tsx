import React, { useState } from "react";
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
    title: "Thiết Lập Múi Giờ & Chuỗi Học Streak (V5A Contract)",
    subtitle: "Cố định múi giờ học tập chuẩn UTC để bảo đảm tính trung thực của chuỗi học tập (Streak Integrity).",
    currentLabel: "Múi giờ IANA hiện tại:",
    selectLabel: "Chọn múi giờ IANA mới:",
    btnSave: "Xác nhận đổi múi giờ (Khóa 720h)",
    btnIdempotent: "Lưu xác nhận (Giữ nguyên múi giờ)",
    btnSaving: "Đang lưu...",
    successUpdated: "Đã cập nhật múi giờ thành công!",
    successIdempotent: "Đã xác nhận múi giờ hiện tại (Idempotent - không tốn lượt 30 ngày).",
    cooldownWarningTitle: "Quy tắc khóa đổi múi giờ 30 ngày (720 giờ):",
    cooldownWarningDesc:
      "Mỗi tài khoản CHỈ được phép đổi sang múi giờ khác 1 lần mỗi 30 ngày (720 giờ chính xác bất kể DST). Mọi thay đổi đều được ghi sổ vĩnh viễn trên máy chủ.",
    cooldownActiveBadge: "Đang trong thời gian khóa đổi múi giờ (30 ngày)",
    cooldownActiveMsg: (unlockAt: string) =>
      `Tài khoản đang bị khóa đổi múi giờ. Thời điểm được phép đổi lại: ${unlockAt}.`,
    streakTitle: "4 Điều Kiện Duy Nhất Được Tính Streak Theo Giờ Server UTC:",
    streakSubtitle: "Hệ thống chỉ ghi nhận Streak dựa trên giờ Server UTC quy đổi sang ngày địa phương đã đóng băng. Giờ máy cá nhân (Client Clock) hoàn toàn không có giá trị can thiệp.",
    condLesson: "1. Hoàn thành bài học hợp lệ (completed lesson)",
    condSrs: "2. Ôn tập thẻ từ vựng SRS đến hạn trong ngày (due SRS)",
    condMock: "3. Hoàn thành đề thi thử tiêu chuẩn (complete mock)",
    condCheckpoint: "4. Lưu mốc tiến độ đã được server chấp thuận (checkpoint)",
    disqualifiedTitle: "Hoạt động không tính Streak:",
    disqualifiedDesc:
      "Tự đánh giá thẻ mới (New-card self-rating), làm lại biên lai cũ (Receipt replay), điểm Ranked thi đấu, và chỉnh giờ hệ điều hành (Client clock spoofing bị loại bỏ 100%).",
  },
  en: {
    title: "Timezone Preferences & Server Streak Settings (V5A Contract)",
    subtitle: "Anchors learning progress to server-UTC frozen local dates to ensure total streak integrity.",
    currentLabel: "Current IANA Timezone:",
    selectLabel: "Select new IANA timezone:",
    btnSave: "Confirm Timezone Change (Lock 720h)",
    btnIdempotent: "Confirm Current Timezone (Idempotent)",
    btnSaving: "Saving...",
    successUpdated: "Timezone updated successfully!",
    successIdempotent: "Current timezone confirmed (Idempotent - 30-day quota preserved).",
    cooldownWarningTitle: "30-Day (720-Hour) Lock Warning:",
    cooldownWarningDesc:
      "Users are strictly allowed only 1 semantic timezone change every 30 days (720 hours exactly regardless of DST). All adjustments are immutably logged on the server.",
    cooldownActiveBadge: "Timezone Change Cooldown Active (30-day lock)",
    cooldownActiveMsg: (unlockAt: string) =>
      `Timezone change is currently locked. Next change allowed at: ${unlockAt}.`,
    streakTitle: "4 Qualifying Activities Counted for Streak Under Server UTC:",
    streakSubtitle: "Streak credit is determined exclusively by Server UTC converted to your frozen local calendar date. Client device clocks are untrusted.",
    condLesson: "1. Completing a validated lesson (completed lesson)",
    condSrs: "2. Reviewing due spaced-repetition cards (due SRS)",
    condMock: "3. Finishing and submitting a full mock exam (complete mock)",
    condCheckpoint: "4. Saving a server-accepted progress milestone (checkpoint)",
    disqualifiedTitle: "Disqualified activities (Zero streak credit):",
    disqualifiedDesc:
      "New-card self-rating, receipt replay, ranked match points, and client device clock manipulation (100% ignored).",
  },
  zh: {
    title: "时区设置与连续学习记录 (V5A 契约)",
    subtitle: "以服务端 UTC 转换的冻结本地日期为基准，确保学习连续打卡 (Streak) 的绝对真实性。",
    currentLabel: "当前 IANA 时区:",
    selectLabel: "选择新 IANA 时区:",
    btnSave: "确认修改时区 (锁定720小时)",
    btnIdempotent: "确认当前时区 (幂等保存)",
    btnSaving: "正在保存...",
    successUpdated: "时区已成功更新！",
    successIdempotent: "当前时区已确认 (幂等操作 - 不消耗30天限额)。",
    cooldownWarningTitle: "30天 (720小时) 锁定规则警告:",
    cooldownWarningDesc:
      "每个账号每30天（720小时）仅允许修改1次时区（不受夏令时DST影响）。所有调整均在服务端永久不可篡改记账。",
    cooldownActiveBadge: "时区修改冷却锁定中 (30天)",
    cooldownActiveMsg: (unlockAt: string) =>
      `当前账号处于时区修改冷却期。下次允许修改时间: ${unlockAt}。`,
    streakTitle: "服务端 UTC 唯一认可的 4 项有效 Streak 活动:",
    streakSubtitle: "打卡判定完全由服务端 UTC 转换至冻结的本地日历日。客户端设备时钟完全不可干预。",
    condLesson: "1. 完成正式课程单元 (completed lesson)",
    condSrs: "2. 完成到期的 SRS 记忆复习 (due SRS)",
    condMock: "3. 完成全套模拟考试并提交 (complete mock)",
    condCheckpoint: "4. 记录被服务端接受的学习检查点 (checkpoint)",
    disqualifiedTitle: "不计入打卡记录:",
    disqualifiedDesc:
      "新卡片自我评级、重放旧学习凭据、对局排位积分以及客户端修改本地时间作弊（完全被忽略）。",
  },
} as const;

export function TimezoneSettings({ user, locale, onUpdateUser }: TimezoneSettingsProps) {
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
        marginTop: "16px",
        padding: "16px 18px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.65)",
        border: "1px solid rgba(56, 189, 248, 0.25)",
        display: "grid",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <AppIcon name="clock" tone="cyan" size={20} />
        <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#F8FAFC" }}>
          {t.title}
        </h4>
      </div>
      <p style={{ margin: 0, fontSize: "12px", lineHeight: "1.5", color: "#94A3B8" }}>
        {t.subtitle}
      </p>

      {/* Current timezone display */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", fontSize: "13px" }}>
        <span style={{ color: "#CBD5E1" }}>{t.currentLabel}</span>
        <strong data-testid="current-timezone-value" style={{ color: "#38BDF8", fontFamily: "monospace" }}>
          {currentTimezone}
        </strong>
      </div>

      {/* Form to update timezone */}
      <form onSubmit={handleSave} style={{ display: "grid", gap: "10px" }}>
        <label style={{ display: "grid", gap: "4px", fontSize: "12px", color: "#CBD5E1" }}>
          {t.selectLabel}
          <select
            data-testid="timezone-select"
            value={selectedZone}
            onChange={(e) => {
              setSelectedZone(e.target.value);
              setFeedback(null);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              background: "#0B1120",
              color: "#F8FAFC",
              border: "1px solid rgba(148, 163, 184, 0.3)",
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
            className="primary"
            data-testid="save-timezone-btn"
            disabled={saving || (isCooldownActive && !isCurrentZone)}
            style={{
              padding: "8px 16px",
              fontSize: "12px",
              fontWeight: 700,
              borderRadius: "8px",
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
            background: "rgba(245, 158, 11, 0.15)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            fontSize: "12px",
            lineHeight: "1.5",
            color: "#FDE68A",
            display: "grid",
            gap: "4px",
          }}
        >
          <strong>{t.cooldownActiveBadge}</strong>
          <span>{t.cooldownActiveMsg(new Date(cooldownAllowedAt!).toLocaleString())}</span>
        </div>
      )}

      {/* 30-Day Rate Limit Explanation */}
      <div
        data-testid="timezone-rules-card"
        style={{
          padding: "12px 14px",
          borderRadius: "10px",
          background: "rgba(2, 6, 23, 0.5)",
          border: "1px solid rgba(148, 163, 184, 0.15)",
          fontSize: "12px",
          lineHeight: "1.55",
          display: "grid",
          gap: "8px",
        }}
      >
        <div style={{ fontWeight: 700, color: "#F59E0B" }}>
          {t.cooldownWarningTitle}
        </div>
        <div style={{ color: "#CBD5E1" }}>
          {t.cooldownWarningDesc}
        </div>

        {/* 4 Streak Conditions under Server UTC */}
        <div style={{ marginTop: "4px", fontWeight: 700, color: "#38BDF8" }}>
          {t.streakTitle}
        </div>
        <p style={{ margin: 0, fontSize: "11px", color: "#94A3B8" }}>
          {t.streakSubtitle}
        </p>
        <ul style={{ margin: "2px 0 0 0", paddingLeft: "18px", color: "#A7F3D0", fontSize: "11px", lineHeight: "1.6" }}>
          <li>{t.condLesson}</li>
          <li>{t.condSrs}</li>
          <li>{t.condMock}</li>
          <li>{t.condCheckpoint}</li>
        </ul>

        {/* Disqualified items */}
        <div style={{ fontSize: "11px", color: "#FDA4AF", lineHeight: "1.5" }}>
          <strong>{t.disqualifiedTitle}</strong> {t.disqualifiedDesc}
        </div>
      </div>
    </div>
  );
}
