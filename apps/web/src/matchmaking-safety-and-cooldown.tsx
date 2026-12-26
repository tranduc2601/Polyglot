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

const MATCHMAKING_LOCALES = {
  vi: {
    cooldownTitle: "Tạm Khóa Ghép Trận (Anti-Churn Cooldown)",
    cooldownBadge: "BẢO VỆ FAIR-PLAY",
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
    btnOpenReportModal: "Báo cáo vi phạm hoặc Rút quyền Camera",
    reportModalTitle: "Báo Cáo Vi Phạm & Thoát Phòng An Toàn",
    reportReasonLabel: "Lý do báo cáo:",
    reasonHarassment: "Hành vi không phù hợp / Quấy rối trong phiên",
    reasonCameraWithdrawal: "Tắt/Rút quyền Camera tức thì (Camera Withdrawal)",
    reasonSpam: "Phá hoại phiên học / Spam tín hiệu",
    reportDetailsPlaceholder: "Mô tả ngắn gọn sự việc (tùy chọn)...",
    reportActionGuaranteeTitle: "Cam kết Minh bạch & Bảo mật:",
    reportGuarantee1: "Đóng băng tức thì bản chụp sự kiện máy chủ bất biến.",
    reportGuarantee2: "Ngắt kết nối tức thì cả 2 phiên truyền tín hiệu.",
    reportGuarantee3: "Khóa cách ly chỉ riêng cặp người dùng này để không ghép lại nhau.",
    reportGuarantee4: "KHÔNG ghi âm/ghi hình lén. KHÔNG tự động ban tài khoản.",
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
    cooldownBadge: "FAIR-PLAY PROTECTION",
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
    btnOpenReportModal: "Report Violation or Withdraw Camera",
    reportModalTitle: "Safety Report & Immediate Disconnect",
    reportReasonLabel: "Reason for report:",
    reasonHarassment: "Inappropriate behavior / Harassment during session",
    reasonCameraWithdrawal: "Immediate Camera Withdrawal",
    reasonSpam: "Session disruption / Signal spam",
    reportDetailsPlaceholder: "Brief description of the issue (optional)...",
    reportActionGuaranteeTitle: "Privacy & Fair-Play Guarantees:",
    reportGuarantee1: "Instantly freezes an immutable server-event snapshot.",
    reportGuarantee2: "Immediately closes signaling sessions for both peers.",
    reportGuarantee3: "Locks only this peer pair to prevent future matching.",
    reportGuarantee4: "NO covert audio/video recording and NO automatic account bans.",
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
    cooldownBadge: "公平匹配守护",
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
    btnOpenReportModal: "违规举报或撤回摄像头权限",
    reportModalTitle: "安全举报与安全退出房间",
    reportReasonLabel: "举报原因：",
    reasonHarassment: "房间内不当言行 / 骚扰违规",
    reasonCameraWithdrawal: "立即撤回摄像头权限并断开 (Camera Withdrawal)",
    reasonSpam: "恶意中断对局 / 信令刷屏",
    reportDetailsPlaceholder: "简要补充说明情况 (可选)...",
    reportActionGuaranteeTitle: "透明度与隐私保障：",
    reportGuarantee1: "立即冻结不可变的服务端事件快照。",
    reportGuarantee2: "立即双向关闭双方的信令会话通道。",
    reportGuarantee3: "仅隔离锁定此用户对，避免今后再次配对。",
    reportGuarantee4: "绝无秘密音视频录制或监听，未经复核绝不自动封号。",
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
