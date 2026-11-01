import React, { useState, useEffect, useMemo, useCallback } from "react";

export type SecurityLanguage = "vi" | "en" | "zh";

/**
 * V5A_VERIFIED_CONTRACTS: Matchmaking Safety & Cooldown Specification
 * 
 * 1. Churn Threshold: 3 effective churns / 5 minutes (hủy / rời phòng ghép trận 3 lần trong 5 phút).
 * 2. Progressive Penalty: 60s (level 1) -> 300s (level 2) -> 900s (level 3).
 * 3. Identity Binding: Bound to User + Server-HMAC signed-device cookie.
 * 4. Error Contract: HTTP 429 with error code 'MATCHMAKING_COOLDOWN', { cooldownUntil, reason, retryAfterSeconds }.
 * 5. Shared IP Policy: Shared IP is EVIDENCE ONLY; no collateral account locking or automatic ban for users on same network.
 * 6. Report / Camera Withdrawal: Freezes immutable bounded server-event snapshot, closes both signaling sessions,
 *    and locks only that pair to prevent rematching. No covert recording/wiretapping, no automatic account ban.
 * 7. Fail-Closed Callback Handling: When callbacks (onReportPair / onWithdrawCamera) are absent or throw/reject,
 *    UI MUST fail closed (status: 'error', code: 'CALLBACK_UNAVAILABLE' / 'OPERATION_FAILED') with a Retry option.
 *    NEVER display synthetic success when an action has not succeeded.
 * 8. Monotonic Countdown Timer:
 *    - With valid cooldownUntil: remaining = Math.max(0, Math.ceil((Date.parse(cooldownUntil) - nowMs) / 1000)).
 *    - Without cooldownUntil but retryAfterSeconds > 0: remaining = Math.max(0, retryAfterSeconds - Math.floor((nowMs - receivedAtMs) / 1000)).
 *    - Invalid/missing inputs (NaN, <=0, invalid dates) safely resolve to 0s (no ghost lock).
 */

export interface MatchmakingCooldownPayload {
  error: "MATCHMAKING_COOLDOWN";
  reason: string;
  cooldownUntil: string; // ISO 8601 UTC string
  retryAfterSeconds: number; // 60 | 300 | 900
  churnCount?: number; // e.g. 3
  windowMinutes?: number; // 5
}

export interface MatchmakingSafetyProps {
  cooldownUntil?: string | number | null;
  serverTime?: string | number | null;
  retryAfterSeconds?: number | null;
  receivedAtMs?: number | null;
  nowMs?: number | null;
  language?: SecurityLanguage;
  churnCount?: number;
  onCooldownExpired?: () => void;
  onRetryMatch?: () => void;
  // Support both canonical and legacy prop names
  onReportPair?: (reason: string, details: string) => Promise<{ success: boolean; snapshotFrozen?: boolean; pairLocked?: boolean }> | { success: boolean; snapshotFrozen?: boolean; pairLocked?: boolean };
  onReportViolation?: (reason: string, details: string) => Promise<{ success: boolean; snapshotFrozen?: boolean; pairLocked?: boolean }> | { success: boolean; snapshotFrozen?: boolean; pairLocked?: boolean };
  onWithdrawCamera?: () => Promise<{ success: boolean; sessionsClosed?: boolean; pairLocked?: boolean }> | { success: boolean; sessionsClosed?: boolean; pairLocked?: boolean };
  onCameraWithdrawal?: () => Promise<{ success: boolean; sessionsClosed?: boolean; pairLocked?: boolean }> | { success: boolean; sessionsClosed?: boolean; pairLocked?: boolean };
}

export const ESCALATION_TIERS = [
  { level: 1, seconds: 60, label: "60s" },
  { level: 2, seconds: 300, label: "300s (5 phút / 5 min)" },
  { level: 3, seconds: 900, label: "900s (15 phút / 15 min)" },
] as const;

export const MATCHMAKING_LOCALES = {
  vi: {
    cooldownTitle: "Tạm Khóa Ghép Trận (Anti-Churn Cooldown)",
    cooldownBadge: "BẢO VỆ FAIR-PLAY (V5A CONTRACT)",
    cooldownActiveLevel: (lvl: number, sec: number) => `Phạt lũy tiến Mức ${lvl}: Khóa ${sec} giây`,
    cooldownDescription: (churns: number) =>
      `Hệ thống ghi nhận ${churns} lần hủy/rời phòng ghép trận hiệu lực trong 5 phút (3 effective churns / 5 min). Áp dụng hình phạt khóa lũy tiến gắn với Tài khoản & Cookie Thiết bị đã ký (signed-device cookie).`,
    remainingTimeLabel: "Thời gian chờ mở khóa còn lại:",
    expiredTitle: "Đã hết thời gian phạt cooldown",
    expiredDesc: "Bạn có thể tiếp tục tìm trận. Hãy hoàn thành các phiên ghép đôi để bảo vệ môi trường học tập văn minh.",
    btnRetryMatch: "Tiếp tục tìm trận",
    btnLocked: "Đang bị khóa ghép trận",
    rulesHeader: "Quy tắc Kiểm soát Ghép trận Chuẩn Backend:",
    ruleChurnLimit: "• 3 lần hủy/rời trận hiệu lực trong 5 phút ➔ Phạt lũy tiến: 60s ➔ 300s ➔ 900s.",
    ruleDeviceBinding: "• Khóa đồng thời Tài khoản (User ID) và Cookie Thiết bị (signed-device cookie).",
    ruleSharedIp: "• Địa chỉ IP dùng chung (quán cafe, ký túc xá) CHỈ dùng làm bằng chứng đối chiếu, KHÔNG tự động khóa tài khoản người cùng mạng.",
    ruleSafetyReport: "• Báo cáo vi phạm hoặc Rút quyền Camera: Đóng băng tức thì bản chụp sự kiện máy chủ (server-event snapshot), đóng cả 2 phiên truyền tín hiệu (signaling sessions) và chỉ khóa cặp người dùng đó, KHÔNG ghi âm/ghi hình lén, KHÔNG tự động ban tài khoản.",
    btnOpenReportModal: "⚠️ Báo cáo vi phạm hoặc Rút quyền Camera",
    reportModalTitle: "Báo Cáo Vi Phạm & Thoát Phòng An Toàn",
    reportReasonLabel: "Lý do báo cáo:",
    reasonHarassment: "Hành vi không phù hợp / Quấy rối trong phiên",
    reasonCameraWithdrawal: "Tắt/Rút quyền Camera tức thì (Camera Withdrawal)",
    reasonSpam: "Phá hoại phiên học / Spam tín hiệu",
    reportDetailsPlaceholder: "Mô tả ngắn gọn sự việc (tùy chọn)...",
    reportActionGuaranteeTitle: "Cam kết Minh bạch & Bảo mật theo Hợp đồng V5A:",
    reportGuarantee1: "✓ Đóng băng tức thì bản chụp sự kiện máy chủ bất biến (immutable bounded server-event snapshot).",
    reportGuarantee2: "✓ Ngắt kết nối tức thì cả 2 phiên truyền tín hiệu (signaling sessions).",
    reportGuarantee3: "✓ Khóa cách ly chỉ riêng cặp người dùng này (lock only that pair) để không bao giờ ghép lại nhau.",
    reportGuarantee4: "🛡️ KHÔNG ghi âm, KHÔNG ghi hình lén luồng video/audio cá nhân. KHÔNG tự động ban tài khoản khi chưa qua thẩm định.",
    btnConfirmReport: "Xác nhận gửi báo cáo & Thoát",
    btnCameraWithdrawalImmediate: "Rút quyền Camera & Ngắt kết nối tức thì",
    btnCloseModal: "Hủy bỏ",
    submitting: "Đang xử lý...",
    reportSuccessNotice: "Đã đóng băng sự kiện máy chủ và ngắt kết nối an toàn.",
    reportSubmittedNotice: "Đã gửi yêu cầu lên máy chủ",
    errorCallbackUnavailable: "Chức năng không khả dụng (CALLBACK_UNAVAILABLE). Không thể gửi yêu cầu máy chủ.",
    errorOperationFailed: "Thao tác thất bại. Không thể đóng băng snapshot hoặc khóa cặp.",
    btnRetryAction: "Thử lại (Retry)",
  },
  en: {
    cooldownTitle: "Matchmaking Cooldown Active (Anti-Churn Guard)",
    cooldownBadge: "FAIR-PLAY PROTECTION (V5A CONTRACT)",
    cooldownActiveLevel: (lvl: number, sec: number) => `Progressive Tier ${lvl}: ${sec}s penalty`,
    cooldownDescription: (churns: number) =>
      `Detected ${churns} effective cancellations/leaves within 5 minutes (3 effective churns / 5 min). Progressive cooldown enforced, strictly bound to User ID and signed-device cookie.`,
    remainingTimeLabel: "Cooldown time remaining:",
    expiredTitle: "Cooldown period expired",
    expiredDesc: "Matchmaking access is restored. Please complete your learning sessions to maintain community fair-play integrity.",
    btnRetryMatch: "Resume Matchmaking",
    btnLocked: "Matchmaking Queue Locked",
    rulesHeader: "Backend-Established Matchmaking Rules:",
    ruleChurnLimit: "• 3 effective churns / 5 min ➔ Progressive penalty: 60s ➔ 300s ➔ 900s.",
    ruleDeviceBinding: "• Bound strictly to User ID and Server-HMAC signed-device cookie.",
    ruleSharedIp: "• Shared IP is EVIDENCE ONLY; no automatic collateral bans or locks for other users on the same network.",
    ruleSafetyReport: "• Reporting or Camera Withdrawal freezes an immutable bounded server-event snapshot, closes both signaling sessions, and locks only that pair. NO covert recording/wiretapping, NO automatic account ban.",
    btnOpenReportModal: "⚠️ Report Violation or Withdraw Camera",
    reportModalTitle: "Safety Report & Immediate Disconnect",
    reportReasonLabel: "Reason for report:",
    reasonHarassment: "Inappropriate behavior / Harassment during session",
    reasonCameraWithdrawal: "Immediate Camera Withdrawal",
    reasonSpam: "Session disruption / Signal spam",
    reportDetailsPlaceholder: "Brief description of the issue (optional)...",
    reportActionGuaranteeTitle: "V5A Contract Privacy & Enforcement Guarantees:",
    reportGuarantee1: "✓ Instantly freezes immutable bounded server-event snapshot.",
    reportGuarantee2: "✓ Immediately closes both signaling sessions for both peers.",
    reportGuarantee3: "✓ Locks only that peer pair to prevent future matching.",
    reportGuarantee4: "🛡️ NO secret audio/video recording. NO automatic account ban without human verification.",
    btnConfirmReport: "Submit Report & Disconnect",
    btnCameraWithdrawalImmediate: "Withdraw Camera & Disconnect Now",
    btnCloseModal: "Cancel",
    submitting: "Processing...",
    reportSuccessNotice: "Server-event snapshot frozen and sessions closed safely.",
    reportSubmittedNotice: "Request submitted to server",
    errorCallbackUnavailable: "Callback unavailable (CALLBACK_UNAVAILABLE). Server request could not be dispatched.",
    errorOperationFailed: "Operation failed. Unable to freeze snapshot or lock pair.",
    btnRetryAction: "Retry",
  },
  zh: {
    cooldownTitle: "匹配冷却惩罚已激活 (Anti-Churn 防频退机制)",
    cooldownBadge: "公平匹配守护 (V5A 契约)",
    cooldownActiveLevel: (lvl: number, sec: number) => `阶梯惩罚 第${lvl}级: 锁定 ${sec} 秒`,
    cooldownDescription: (churns: number) =>
      `系统在 5 分钟内检测到 ${churns} 次有效取消/提前退出 (3 effective churns / 5 min)。惩罚已严格绑定至用户账号与签名设备 Cookie (signed-device cookie)。`,
    remainingTimeLabel: "距离解除限制还剩：",
    expiredTitle: "冷却惩罚已结束",
    expiredDesc: "您已恢复匹配权限。请在配对会话中保持正常学习交流，维护健康互助氛围。",
    btnRetryMatch: "重新开始匹配",
    btnLocked: "匹配队列暂时锁定",
    rulesHeader: "后端确立的真实匹配风控规则：",
    ruleChurnLimit: "• 5 分钟内累计 3 次有效秒退/取消 ➔ 阶梯递增冷却：60秒 ➔ 300秒 ➔ 900秒。",
    ruleDeviceBinding: "• 严格联合绑定用户账户 (User ID) 与 HMAC 签名设备 Cookie (signed-device cookie)。",
    ruleSharedIp: "• 共享 IP (咖啡馆、宿舍内网) 仅作为证据参考，绝不连带封禁同一网络下的其他无辜用户。",
    ruleSafetyReport: "• 举报违规或撤回摄像头权限时：立即冻结不可变的受限服务端事件快照，双向关闭对端信令会话，且仅锁定该配对关系，严禁偷录音视频，绝不自动封号。",
    btnOpenReportModal: "⚠️ 违规举报或撤回摄像头权限",
    reportModalTitle: "安全举报与安全退出房间",
    reportReasonLabel: "举报原因：",
    reasonHarassment: "房间内不当言行 / 骚扰违规",
    reasonCameraWithdrawal: "立即撤回摄像头权限并断开 (Camera Withdrawal)",
    reasonSpam: "恶意中断对局 / 信令刷屏",
    reportDetailsPlaceholder: "简要补充说明情况 (可选)...",
    reportActionGuaranteeTitle: "V5A 契约透明度与隐私保障：",
    reportGuarantee1: "✓ 立即冻结不可变的受限服务端事件快照 (immutable bounded server-event snapshot)。",
    reportGuarantee2: "✓ 立即彻底双向关闭双方的信令会话通道 (signaling sessions)。",
    reportGuarantee3: "✓ 仅锁定隔离此用户对 (lock only that pair)，避免今后再次配对。",
    reportGuarantee4: "🛡️ 绝无秘密音视频录制或后台监听。未经人工复核绝不自动封禁账号。",
    btnConfirmReport: "提交举报并安全离开",
    btnCameraWithdrawalImmediate: "立即撤回摄像头并断开",
    btnCloseModal: "取消",
    submitting: "正在处理...",
    reportSuccessNotice: "服务端事件快照已冻结，会话已安全关闭。",
    reportSubmittedNotice: "已向服务器提交请求",
    errorCallbackUnavailable: "回调函数不可用 (CALLBACK_UNAVAILABLE)。无法向服务器发送请求。",
    errorOperationFailed: "操作失败。未能冻结快照或锁定对局配对。",
    btnRetryAction: "重试 (Retry)",
  },
} as const;

/**
 * Format remaining seconds into MM:SS format
 */
export function formatCooldownDisplay(secondsRemaining: number): string {
  if (typeof secondsRemaining !== "number" || isNaN(secondsRemaining) || !isFinite(secondsRemaining) || secondsRemaining <= 0) {
    return "00:00";
  }
  const m = Math.floor(secondsRemaining / 60);
  const s = Math.floor(secondsRemaining % 60);
  const mm = m.toString().padStart(2, "0");
  const ss = s.toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

/**
 * Determine progressive penalty tier level (1, 2, or 3) from seconds
 */
export function getCooldownTierLevel(seconds: number): number {
  if (typeof seconds !== "number" || isNaN(seconds) || seconds <= 0) return 1;
  if (seconds > 300) return 3;
  if (seconds > 60) return 2;
  return 1;
}

export interface CooldownCalculationOptions {
  cooldownUntil?: string | number | null;
  retryAfterSeconds?: number | null;
  receivedAtMs?: number | null;
  nowMs?: number | null;
  serverTime?: string | number | null;
}

/**
 * Monotonic Countdown Timer Calculation:
 * - With valid cooldownUntil & serverTime:
 *     elapsedMs = Math.max(0, currentClientMs - baseReceivedMs)
 *     baseNowMs = Date.parse(serverTime) + elapsedMs
 *     remaining = Math.max(0, Math.ceil((Date.parse(cooldownUntil) - baseNowMs) / 1000))
 * - With valid cooldownUntil without serverTime:
 *     remaining = Math.max(0, Math.ceil((Date.parse(cooldownUntil) - currentClientMs) / 1000))
 * - Without cooldownUntil but retryAfterSeconds > 0:
 *     remaining = Math.max(0, Math.ceil(retryAfterSeconds - elapsedMs / 1000))
 * - When missing or invalid: strictly returns 0 (no ghost lock).
 */
export function computeMonotonicCooldownRemaining(input: CooldownCalculationOptions): number {
  const currentClientMs =
    typeof input.nowMs === "number" && Number.isFinite(input.nowMs)
      ? input.nowMs
      : Date.now();
  const baseReceivedMs =
    typeof input.receivedAtMs === "number" && Number.isFinite(input.receivedAtMs)
      ? input.receivedAtMs
      : currentClientMs;
  const elapsedMs = Math.max(0, currentClientMs - baseReceivedMs);

  // 1. Process cooldownUntil if present
  if (input.cooldownUntil != null && input.cooldownUntil !== "") {
    let targetMs: number = NaN;
    if (typeof input.cooldownUntil === "number") {
      targetMs = input.cooldownUntil;
    } else if (typeof input.cooldownUntil === "string") {
      targetMs = Date.parse(input.cooldownUntil);
    }

    if (Number.isFinite(targetMs) && targetMs > 0) {
      if (input.serverTime != null && input.serverTime !== "") {
        const serverMs =
          typeof input.serverTime === "number"
            ? input.serverTime
            : Date.parse(input.serverTime);
        if (Number.isFinite(serverMs)) {
          const baseNowMs = serverMs + elapsedMs;
          return Math.max(0, Math.ceil((targetMs - baseNowMs) / 1000));
        }
      }
      return Math.max(0, Math.ceil((targetMs - currentClientMs) / 1000));
    }
  }

  // 2. Monotonic degradation for retryAfterSeconds when cooldownUntil is absent/invalid
  if (
    typeof input.retryAfterSeconds === "number" &&
    Number.isFinite(input.retryAfterSeconds) &&
    input.retryAfterSeconds > 0
  ) {
    return Math.max(0, Math.ceil(input.retryAfterSeconds - elapsedMs / 1000));
  }

  // 3. Fallback: missing or invalid parameters return 0
  return 0;
}

export interface SafetyActionResult {
  action?: "report" | "withdraw-camera";
  success: boolean;
  status: "success" | "error";
  code: string;
  successNotice: string | null;
  errorNotice: string | null;
  snapshotFrozen: boolean;
  pairLocked: boolean;
  sessionsClosed: boolean;
  canRetry: boolean;
}

/**
 * Fail-Closed Safety Action Executor:
 * - If callback is undefined: returns status 'error' and code 'CALLBACK_UNAVAILABLE'
 * - If callback throws or rejects: catches error, returns status 'error', canRetry true, snapshotFrozen false
 * - When callback returns, flags strictly check === true (no ?? true or !== false synthetic defaults)
 * - Populates action field to prevent TS2339 on retry
 */
export async function executeSafetyActionHandler(params: {
  action: "report" | "camera-withdrawal" | "withdraw-camera";
  callback?: ((...args: any[]) => Promise<any> | any) | undefined;
  args?: any[];
  language?: SecurityLanguage;
}): Promise<SafetyActionResult> {
  const t = MATCHMAKING_LOCALES[params.language || "en"] || MATCHMAKING_LOCALES.en;
  const canonicalAction: "report" | "withdraw-camera" =
    params.action === "report" ? "report" : "withdraw-camera";

  if (!params.callback) {
    return {
      action: canonicalAction,
      success: false,
      status: "error",
      code: "CALLBACK_UNAVAILABLE",
      successNotice: null,
      errorNotice: `${t.errorCallbackUnavailable} (CALLBACK_UNAVAILABLE)`,
      snapshotFrozen: false,
      pairLocked: false,
      sessionsClosed: false,
      canRetry: true,
    };
  }

  try {
    const rawResult = await Promise.resolve().then(() => params.callback!(...(params.args || [])));

    if (rawResult && typeof rawResult === "object" && rawResult.success === false) {
      return {
        action: canonicalAction,
        success: false,
        status: "error",
        code: "OPERATION_FAILED",
        successNotice: null,
        errorNotice: `${t.errorOperationFailed}: action rejected by server`,
        snapshotFrozen: rawResult?.snapshotFrozen === true,
        pairLocked: rawResult?.pairLocked === true,
        sessionsClosed: rawResult?.sessionsClosed === true,
        canRetry: true,
      };
    }

    const isFrozen = rawResult?.snapshotFrozen === true;
    const isLocked = rawResult?.pairLocked === true;
    const isClosed = rawResult?.sessionsClosed === true;

    return {
      action: canonicalAction,
      success: true,
      status: "success",
      code: "OK",
      successNotice: isFrozen
        ? t.reportSuccessNotice
        : t.reportSubmittedNotice,
      errorNotice: null,
      snapshotFrozen: isFrozen,
      pairLocked: isLocked,
      sessionsClosed: isClosed,
      canRetry: false,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      action: canonicalAction,
      success: false,
      status: "error",
      code: "OPERATION_FAILED",
      successNotice: null,
      errorNotice: `${t.errorOperationFailed}: ${errMsg}`,
      snapshotFrozen: false,
      pairLocked: false,
      sessionsClosed: false,
      canRetry: true,
    };
  }
}

export function MatchmakingSafetyAndCooldown({
  cooldownUntil,
  serverTime,
  retryAfterSeconds,
  receivedAtMs,
  nowMs,
  language = "en",
  churnCount = 3,
  onCooldownExpired,
  onRetryMatch,
  onReportPair,
  onReportViolation,
  onWithdrawCamera,
  onCameraWithdrawal,
}: MatchmakingSafetyProps) {
  const t = MATCHMAKING_LOCALES[language] || MATCHMAKING_LOCALES.en;

  // Resolve active callbacks from either prop naming convention
  const activeReportCb = onReportPair ?? onReportViolation;
  const activeCameraCb = onWithdrawCamera ?? onCameraWithdrawal;

  // Record received timestamp once on mount or when passed as prop
  const [initialReceivedAtMs] = useState<number>(() => {
    if (typeof receivedAtMs === "number" && !isNaN(receivedAtMs) && isFinite(receivedAtMs)) {
      return receivedAtMs;
    }
    return typeof nowMs === "number" && !isNaN(nowMs) ? nowMs : Date.now();
  });

  const calculateCurrentRemaining = useCallback(
    (overrideNow?: number) => {
      return computeMonotonicCooldownRemaining({
        cooldownUntil,
        retryAfterSeconds,
        receivedAtMs: initialReceivedAtMs,
        nowMs: overrideNow ?? (nowMs ?? Date.now()),
        serverTime,
      });
    },
    [cooldownUntil, retryAfterSeconds, initialReceivedAtMs, nowMs, serverTime]
  );

  const [secondsLeft, setSecondsLeft] = useState<number>(() => calculateCurrentRemaining());
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>("harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  const [actionResult, setActionResult] = useState<SafetyActionResult | null>(null);

  useEffect(() => {
    const remaining = calculateCurrentRemaining();
    setSecondsLeft(remaining);

    if (remaining <= 0) return;

    const interval = setInterval(() => {
      const updated = calculateCurrentRemaining();
      setSecondsLeft(updated);
      if (updated <= 0) {
        clearInterval(interval);
        if (onCooldownExpired) {
          onCooldownExpired();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [calculateCurrentRemaining, onCooldownExpired]);

  const isLocked = secondsLeft > 0;
  const tierLevel = getCooldownTierLevel(retryAfterSeconds ?? secondsLeft);
  const tierTotalSeconds = tierLevel === 3 ? 900 : tierLevel === 2 ? 300 : 60;

  const handleReportSubmit = async () => {
    if (submittingAction) return;
    setSubmittingAction(true);
    setActionResult(null);

    const result = await executeSafetyActionHandler({
      action: "report",
      callback: activeReportCb,
      args: [selectedReason, reportDetails],
      language,
    });

    setActionResult(result);
    setSubmittingAction(false);

    if (result.success) {
      setTimeout(() => {
        setReportModalOpen(false);
        setActionResult(null);
      }, 1500);
    }
  };

  const handleImmediateCameraWithdrawal = async () => {
    if (submittingAction) return;
    setSubmittingAction(true);
    setActionResult(null);

    const result = await executeSafetyActionHandler({
      action: "camera-withdrawal",
      callback: activeCameraCb,
      args: [],
      language,
    });

    setActionResult(result);
    setSubmittingAction(false);

    if (result.success) {
      setTimeout(() => {
        setReportModalOpen(false);
        setActionResult(null);
      }, 1500);
    }
  };

  return (
    <section
      data-testid="matchmaking-safety-cooldown-panel"
      style={{
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        background: "linear-gradient(135deg, rgba(15, 23, 42, 0.88), rgba(30, 41, 59, 0.78))",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: isLocked ? "1px solid rgba(245, 158, 11, 0.45)" : "1px solid rgba(56, 189, 248, 0.25)",
        borderRadius: "16px",
        padding: "20px",
        color: "#F8FAFC",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif",
        display: "grid",
        gap: "16px",
        boxShadow: isLocked
          ? "0 12px 32px -4px rgba(245, 158, 11, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.12)"
          : "0 12px 32px -4px rgba(2, 6, 23, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        overflowWrap: "anywhere",
      }}
    >
      {/* Header & Badges */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-block",
                padding: "3px 10px",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                borderRadius: "20px",
                background: isLocked ? "rgba(245, 158, 11, 0.2)" : "rgba(16, 185, 129, 0.2)",
                color: isLocked ? "#F59E0B" : "#10B981",
                border: isLocked ? "1px solid rgba(245, 158, 11, 0.5)" : "1px solid rgba(16, 185, 129, 0.4)",
              }}
            >
              {t.cooldownBadge}
            </span>
            {isLocked && (
              <span
                style={{
                  display: "inline-block",
                  padding: "3px 10px",
                  fontSize: "11px",
                  fontWeight: 600,
                  borderRadius: "20px",
                  background: "rgba(244, 63, 94, 0.2)",
                  color: "#FDA4AF",
                  border: "1px solid rgba(244, 63, 94, 0.4)",
                }}
              >
                {t.cooldownActiveLevel(tierLevel, tierTotalSeconds)}
              </span>
            )}
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 700, margin: "8px 0 2px 0", color: "#F8FAFC" }}>
            {isLocked ? t.cooldownTitle : t.expiredTitle}
          </h2>
        </div>

        <button
          type="button"
          data-testid="open-report-modal-btn"
          onClick={() => {
            setReportModalOpen(true);
            setActionResult(null);
          }}
          style={{
            padding: "8px 14px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "10px",
            background: "rgba(244, 63, 94, 0.15)",
            color: "#FDA4AF",
            border: "1px solid rgba(244, 63, 94, 0.4)",
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          {t.btnOpenReportModal}
        </button>
      </div>

      {/* Description */}
      <p style={{ margin: 0, fontSize: "13px", lineHeight: "1.6", color: "#CBD5E1" }}>
        {isLocked ? t.cooldownDescription(churnCount) : t.expiredDesc}
      </p>

      {/* Countdown Card */}
      {isLocked && (
        <div
          data-testid="cooldown-timer-box"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            padding: "14px 18px",
            background: "rgba(15, 23, 42, 0.6)",
            border: "1px solid rgba(245, 158, 11, 0.3)",
            borderRadius: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "#94A3B8", marginBottom: "4px" }}>
              {t.remainingTimeLabel}
            </div>
            <div
              data-testid="cooldown-timer-display"
              style={{
                fontSize: "28px",
                fontWeight: 800,
                letterSpacing: "0.04em",
                color: "#F59E0B",
                fontFamily: "monospace",
              }}
            >
              {formatCooldownDisplay(secondsLeft)}
            </div>
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {ESCALATION_TIERS.map((tier) => (
              <span
                key={tier.level}
                style={{
                  fontSize: "11px",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  background: tierLevel === tier.level ? "rgba(245, 158, 11, 0.25)" : "rgba(51, 65, 85, 0.4)",
                  color: tierLevel === tier.level ? "#F59E0B" : "#64748B",
                  border: tierLevel === tier.level ? "1px solid rgba(245, 158, 11, 0.5)" : "1px solid transparent",
                  fontWeight: tierLevel === tier.level ? 700 : 500,
                }}
              >
                T{tier.level}: {tier.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Backend Rule Clarity Matrix */}
      <div
        data-testid="backend-rules-box"
        style={{
          padding: "14px",
          borderRadius: "12px",
          background: "rgba(2, 6, 23, 0.45)",
          border: "1px solid rgba(148, 163, 184, 0.15)",
          display: "grid",
          gap: "8px",
        }}
      >
        <div style={{ fontSize: "12px", fontWeight: 700, color: "#38BDF8", letterSpacing: "0.02em" }}>
          {t.rulesHeader}
        </div>
        <div style={{ fontSize: "12px", lineHeight: "1.5", color: "#E2E8F0" }}>{t.ruleChurnLimit}</div>
        <div style={{ fontSize: "12px", lineHeight: "1.5", color: "#E2E8F0" }}>{t.ruleDeviceBinding}</div>
        <div style={{ fontSize: "12px", lineHeight: "1.5", color: "#A7F3D0" }}>{t.ruleSharedIp}</div>
        <div style={{ fontSize: "12px", lineHeight: "1.5", color: "#FDE68A" }}>{t.ruleSafetyReport}</div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        <button
          type="button"
          data-testid="retry-match-btn"
          disabled={isLocked}
          onClick={onRetryMatch}
          style={{
            padding: "10px 18px",
            fontSize: "13px",
            fontWeight: 700,
            borderRadius: "10px",
            background: isLocked ? "rgba(51, 65, 85, 0.5)" : "linear-gradient(135deg, #0284C7, #0369A1)",
            color: isLocked ? "#64748B" : "#FFFFFF",
            border: isLocked ? "1px solid rgba(71, 85, 105, 0.3)" : "1px solid rgba(56, 189, 248, 0.4)",
            cursor: isLocked ? "not-allowed" : "pointer",
            transition: "all 0.2s ease",
          }}
        >
          {isLocked ? t.btnLocked : t.btnRetryMatch}
        </button>
      </div>

      {/* Report & Camera Withdrawal Modal */}
      {reportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          data-testid="report-violation-modal"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(2, 6, 23, 0.8)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "520px",
              boxSizing: "border-box",
              background: "linear-gradient(135deg, #0F172A, #1E293B)",
              borderRadius: "18px",
              border: "1px solid rgba(244, 63, 94, 0.4)",
              padding: "24px",
              color: "#F8FAFC",
              display: "grid",
              gap: "16px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 id="report-modal-title" style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#FDA4AF" }}>
                {t.reportModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94A3B8",
                  fontSize: "18px",
                  cursor: "pointer",
                  padding: "4px 8px",
                }}
              >
                ✕
              </button>
            </div>

            {/* Select Reason */}
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#CBD5E1", marginBottom: "6px" }}>
                {t.reportReasonLabel}
              </label>
              <select
                data-testid="report-reason-select"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  fontSize: "13px",
                  borderRadius: "8px",
                  background: "#0B1120",
                  color: "#F8FAFC",
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                }}
              >
                <option value="harassment">{t.reasonHarassment}</option>
                <option value="camera-withdrawal">{t.reasonCameraWithdrawal}</option>
                <option value="spam">{t.reasonSpam}</option>
              </select>
            </div>

            {/* Text details */}
            <div>
              <textarea
                data-testid="report-details-input"
                rows={3}
                placeholder={t.reportDetailsPlaceholder}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px 12px",
                  fontSize: "13px",
                  borderRadius: "8px",
                  background: "#0B1120",
                  color: "#F8FAFC",
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  resize: "vertical",
                }}
              />
            </div>

            {/* Transparency Guarantees */}
            <div
              style={{
                padding: "12px",
                borderRadius: "10px",
                background: "rgba(2, 6, 23, 0.6)",
                border: "1px solid rgba(56, 189, 248, 0.2)",
                fontSize: "11px",
                lineHeight: "1.6",
                display: "grid",
                gap: "4px",
              }}
            >
              <div style={{ fontWeight: 700, color: "#38BDF8", marginBottom: "2px" }}>
                {t.reportActionGuaranteeTitle}
              </div>
              <div style={{ color: "#CBD5E1" }}>{t.reportGuarantee1}</div>
              <div style={{ color: "#CBD5E1" }}>{t.reportGuarantee2}</div>
              <div style={{ color: "#CBD5E1" }}>{t.reportGuarantee3}</div>
              <div style={{ color: "#34D399", fontWeight: 600 }}>{t.reportGuarantee4}</div>
            </div>

            {/* Notice Section: Honest Success or Honest Fail-Closed Error with Retry */}
            {actionResult?.status === "success" && (
              <div
                data-testid="report-status-message"
                data-status="success"
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "rgba(16, 185, 129, 0.2)",
                  color: "#A7F3D0",
                  fontSize: "12px",
                  textAlign: "center",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                }}
              >
                {actionResult.successNotice}
              </div>
            )}

            {actionResult?.status === "error" && (
              <div
                data-testid="report-error-message"
                data-status="error"
                data-error-code={actionResult.code}
                style={{
                  padding: "12px 14px",
                  borderRadius: "8px",
                  background: "rgba(244, 63, 94, 0.18)",
                  color: "#FDA4AF",
                  fontSize: "12px",
                  border: "1px solid rgba(244, 63, 94, 0.45)",
                  display: "grid",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "14px" }}>⚠️</span>
                  <span>{actionResult.errorNotice}</span>
                </div>
                {actionResult.canRetry && (
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      data-testid="safety-action-retry-btn"
                      onClick={() => {
                        if (actionResult.action === "report") {
                          handleReportSubmit();
                        } else {
                          handleImmediateCameraWithdrawal();
                        }
                      }}
                      style={{
                        padding: "4px 10px",
                        fontSize: "11px",
                        fontWeight: 700,
                        borderRadius: "6px",
                        background: "rgba(244, 63, 94, 0.3)",
                        color: "#FFFFFF",
                        border: "1px solid rgba(244, 63, 94, 0.6)",
                        cursor: "pointer",
                      }}
                    >
                      {t.btnRetryAction}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                disabled={submittingAction}
                style={{
                  padding: "8px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  background: "transparent",
                  color: "#94A3B8",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  cursor: "pointer",
                }}
              >
                {t.btnCloseModal}
              </button>

              <button
                type="button"
                data-testid="camera-withdrawal-btn"
                onClick={handleImmediateCameraWithdrawal}
                disabled={submittingAction}
                style={{
                  padding: "8px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "8px",
                  background: "rgba(245, 158, 11, 0.2)",
                  color: "#FDE68A",
                  border: "1px solid rgba(245, 158, 11, 0.4)",
                  cursor: submittingAction ? "not-allowed" : "pointer",
                }}
              >
                {submittingAction ? t.submitting : t.btnCameraWithdrawalImmediate}
              </button>

              <button
                type="button"
                data-testid="confirm-report-btn"
                onClick={handleReportSubmit}
                disabled={submittingAction}
                style={{
                  padding: "8px 14px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  background: "linear-gradient(135deg, #E11D48, #BE123C)",
                  color: "#FFFFFF",
                  border: "none",
                  cursor: submittingAction ? "not-allowed" : "pointer",
                }}
              >
                {submittingAction ? t.submitting : t.btnConfirmReport}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
