import React, { useEffect, useId, useRef, useState } from "react";
import { api, ApiError, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { isEligibleForCommunity } from "../../../packages/contracts/age.js";
import {
  PageHeader,
  Alert,
  Badge,
  Empty,
  LoadState,
  ValidatedForm,
} from "./ui.js";
import { AttemptForm } from "./lesson.js";
import { ChineseInput } from "./chinese-input.js";
import type { Question, Locale } from "../../../packages/contracts/index.js";
import type {
  RankingPreference,
  RankingPreferenceInput,
  RankingDisplayMode,
} from "../../../packages/contracts/ranking.js";
import type {
  RankingInsightsResponse,
  RankingInsightEntry,
} from "../../../packages/contracts/ranking-engine.js";
import { rankingCopy } from "./ranking-copy.js";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { ExamReviewPanel } from "./exam-review.js";
import { MediaPreflight, type PracticeMediaHandle } from "./media-preflight.js";
import { MatchmakingSafetyStatus } from "./matchmaking-safety-status.js";
import { CommunityCueCards } from "./community-cue-cards.js";
import { AppIcon } from "./app-icons.js";
import { SkipForwardIcon as SkipForward } from "@phosphor-icons/react/dist/icons/SkipForward";
import { PhoneDisconnectIcon as PhoneDisconnect } from "@phosphor-icons/react/dist/icons/PhoneDisconnect";
import { FlagIcon as Flag } from "@phosphor-icons/react/dist/icons/Flag";
import { ProhibitIcon as Prohibit } from "@phosphor-icons/react/dist/icons/Prohibit";
function localizeFormChip(flag: string, locale: Locale): string {
  const norm = flag.trim().toUpperCase();
  if (locale === "vi") {
    if (norm === "W") return "T";
    if (norm === "D") return "H";
    if (norm === "L") return "B";
  } else if (locale === "zh") {
    if (norm === "W") return "胜";
    if (norm === "D") return "平";
    if (norm === "L") return "负";
  }
  return flag;
}

type Match = {
  id: string;
  mode: string;
  language: string;
  state: string;
  deadline: string;
  questions: Question[];
  partnerId: string;
  yourSubmitted?: boolean;
  results?: { user_id: string; score: number }[];
};
type QueueState = {
  ticket: { state: string } | null;
  match: Match | null;
  cooldownUntil: string | null;
  serverTime?: string;
  sampledAt: number;
};
type Message = { id: string; userId: string; text: string; createdAt: string };
function RankMedalSvg({ rank }: { rank: 1 | 2 | 3 }) {
  const strokeColor =
    rank === 1 ? "#8C7438" : rank === 2 ? "#64748B" : "#7C563D";
  const fillColor =
    rank === 1 ? "#E2CE94" : rank === 2 ? "#DDE4EC" : "#CFA68A";
  return (
    <svg
      className="medal-svg-icon"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8 3h8l-2 6h-4L8 3Z" fill={strokeColor} opacity="0.88" />
      <circle cx="12" cy="14.5" r="6.5" fill={fillColor} stroke={strokeColor} strokeWidth="1.8" />
      <circle cx="12" cy="14.5" r="4" stroke={strokeColor} strokeWidth="1.1" opacity="0.7" />
    </svg>
  );
}

export function Practice() {
  const { t, user, locale, activeCourseLanguage, go, setExamMode } = useApp();
  const practiceLangId = useId();
  const practiceChatInputId = useId();
  const practiceReportReasonId = useId();
  const ageEligible = user.role === "admin" || isEligibleForCommunity(user.dateOfBirth);
  const [ageRestricted, setAgeRestricted] = useState(!ageEligible);
  const [language, setLanguage] = useState<string | null>(() =>
    activeCourseLanguage === "zh" ? "zh" : "en",
  ),
    [mode, setMode] = useState("practice"),
    [state, setState] = useState<QueueState | null>(null),
    [messages, setMessages] = useState<Message[]>([]),
    [message, setMessage] = useState(""),
    [reason, setReason] = useState(""),
    [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false),
    [reporting, setReporting] = useState(false),
    [notice, setNotice] = useState("");
  const polling = useRef<AbortController | null>(null),
    sending = useRef<AbortController | null>(null),
    chatRoom = useRef<string | null>(null),
    chatGeneration = useRef(0),
    media = useRef<PracticeMediaHandle | null>(null),
    messageComposing = useRef(false),
    generation = useRef(0),
    mounted = useRef(false),
    mutating = useRef(false);
  const rankedExamActive = Boolean(
    state?.match?.mode === "ranked" &&
      state.match.state === "active" &&
      !state.match.yourSubmitted,
  );
  useEffect(() => {
    setExamMode?.(rankedExamActive);
    return () => setExamMode?.(false);
  }, [rankedExamActive, setExamMode]);
  function clearChat(nextRoom: string | null = null) {
    ++chatGeneration.current;
    sending.current?.abort();
    sending.current = null;
    chatRoom.current = nextRoom;
    messageComposing.current = false;
    setMessages([]);
    setMessage("");
    setReporting(false);
    setReason("");
    if (!mutating.current) setBusy(false);
  }
  async function poll() {
    polling.current?.abort();
    const controller = new AbortController(),
      current = ++generation.current;
    polling.current = controller;
    const queue = await api<QueueState>(
      "/matchmaking",
      "GET",
      undefined,
      controller.signal,
    );
    queue.sampledAt = performance.now();
    let nextMessages: Message[] = [];
    if (queue.match) {
      const match = await api<Match>(
        `/matches/${queue.match.id}`,
        "GET",
        undefined,
        controller.signal,
      );
      queue.match = match;
      if (match.state === "active")
        nextMessages = await api<Message[]>(
          `/rooms/${match.id}/messages`,
          "GET",
          undefined,
          controller.signal,
        );
    }
    if (
      mounted.current &&
      !controller.signal.aborted &&
      current === generation.current
    ) {
      const nextRoom = queue.match?.state === "active" ? queue.match.id : null;
      if (chatRoom.current !== nextRoom) clearChat(nextRoom);
      setMessages(nextMessages);
      setState(queue);
    }
  }
  function pollError(error: Error) {
    if (!mounted.current || error.name === "AbortError") return;
    if (error instanceof ApiError && error.code === "COMMUNITY_AGE_RESTRICTED") {
      setAgeRestricted(true);
      setError("");
      return;
    }
    setError(error);
  }
  useEffect(() => {
    setAgeRestricted(!ageEligible);
  }, [ageEligible]);
  useEffect(() => {
    if (!ageEligible || ageRestricted) return;
    mounted.current = true;
    void poll().catch(pollError);
    const interval = setInterval(() => {
      if (!mutating.current && (typeof document === "undefined" || !document.hidden)) {
        void poll().catch(pollError);
      }
    }, 2500);
    const onVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden && !mutating.current) {
        void poll().catch(pollError);
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      mounted.current = false;
      ++generation.current;
      polling.current?.abort();
      sending.current?.abort();
      ++chatGeneration.current;
      clearInterval(interval);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, [ageEligible, ageRestricted]);
  async function act(path: string, body: unknown = {}) {
    if (mutating.current) return;
    mutating.current = true;
    ++generation.current;
    polling.current?.abort();
    setBusy(true);
    setError("");
    if (path.endsWith("/leave") || path.endsWith("/skip") || path === "/blocks") {
      media.current?.stop();
      clearChat();
      setState((previous) => previous?.match ? {
        ...previous, match: { ...previous.match, state: "finished" },
      } : previous);
    }
    try {
      let enteredForReady = false;
      if (path.endsWith("/ready") && state?.match?.mode === "ranked") {
        const alreadyFullscreen =
          document.fullscreenElement === document.documentElement;
        await requestExamFullscreen();
        enteredForReady = !alreadyFullscreen;
      }
      if (
        (path === "/matchmaking" || path.endsWith("/ready")) &&
        media.current &&
        !(await media.current.beforeMatch())
      ) {
        if (
          enteredForReady &&
          document.fullscreenElement === document.documentElement
        )
          await document.exitFullscreen?.().catch(() => {});
        return;
      }
      if (!mounted.current) return;
      await api(path, "POST", body);
      await poll();
    } catch (e) {
      if (mounted.current) {
        if (e instanceof ApiError && e.code === "COMMUNITY_AGE_RESTRICTED") {
          setAgeRestricted(true);
          setError("");
        } else {
          setError(e as Error);
        }
      }
    } finally {
      mutating.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const match = state?.match;
  const roomActive = match?.state === "active";
  const roomBusy = busy && !sending.current;
  const roomCopy = {
    en: { skip: "Skip partner", end: "End session", chat: "Room chat", skipShort: "Skip", endShort: "End", reportShort: "Report", blockShort: "Block" },
    vi: { skip: "Bỏ qua bạn luyện tập", end: "Kết thúc phiên", chat: "Trò chuyện trong phòng", skipShort: "Đổi bạn", endShort: "Kết thúc", reportShort: "Báo cáo", blockShort: "Chặn" },
    zh: { skip: "跳过练习伙伴", end: "结束练习", chat: "房间聊天", skipShort: "换人", endShort: "结束", reportShort: "举报", blockShort: "屏蔽" },
  }[locale];
  const safetyActions = match ? <>
    <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={t("report")} title={t("report")} aria-pressed={reporting} onClick={() => setReporting(!reporting)}>
      <Flag aria-hidden size={20} />
      <span className="media-btn-caption" aria-hidden="true">{roomCopy.reportShort}</span>
    </button>
    <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={t("block")} title={t("block")} onClick={() => void act("/blocks", { targetId: match.partnerId })}>
      <Prohibit aria-hidden size={20} />
      <span className="media-btn-caption" aria-hidden="true">{roomCopy.blockShort}</span>
    </button>
  </> : undefined;
  const roomActions = roomActive ? <>
    {match.mode === "practice" && <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={roomCopy.skip} title={roomCopy.skip} onClick={() => void act(`/rooms/${match.id}/skip`)}>
      <SkipForward aria-hidden size={20} />
      <span className="media-btn-caption" aria-hidden="true">{roomCopy.skipShort}</span>
    </button>}
    <button type="button" className="practice-media-utility practice-room-end" disabled={roomBusy}
      aria-label={roomCopy.end} title={roomCopy.end} onClick={() => void act(`/rooms/${match.id}/leave`)}>
      <PhoneDisconnect aria-hidden size={20} />
      <span className="media-btn-caption" aria-hidden="true">{roomCopy.endShort}</span>
    </button>
    {safetyActions}
  </> : undefined;
  if (ageRestricted) {
    return (
      <>
        <PageHeader title={t("practice")} />
        <section
          className="card"
          role="region"
          aria-live="polite"
          data-testid="community-age-restricted"
          style={{
            display: "grid",
            gap: "14px",
            maxWidth: "680px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
          }}
        >
          <h2 style={{ display: "flex", alignItems: "center", gap: "10px", margin: 0, color: "var(--ink)" }}>
            <span
              aria-hidden="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "34px",
                height: "34px",
                borderRadius: "10px",
                background: "rgba(3, 105, 161, 0.12)",
                color: "var(--accent-text, #0369A1)",
                flexShrink: 0,
              }}
            >
              <AppIcon name="shield" tone="sapphire" size={18} />
            </span>
            <span>{t("communityAgeRestrictedTitle")}</span>
          </h2>
          <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
            {t("communityAgeRestrictedBody")}
          </p>
          <div className="action-row" style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button type="button" className="primary" onClick={() => go("courses")}>
              {t("communityGoCourses")}
            </button>
            <button type="button" onClick={() => go("library")}>
              {t("communityGoVault")}
            </button>
            <button type="button" onClick={() => go("srs")}>
              {t("communityGoSrs")}
            </button>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <PageHeader title={t("practice")} />
      <Alert>{error}</Alert>
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
      <div className={`practice-layout${roomActive ? " practice-room-active" : ""}`}>
        <section className="card practice-queue-card" hidden={roomActive}>
          <h2 style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
            <AppIcon name="swords" tone="crimson" size={19} />
            <span>{t("queue")}</span>
          </h2>
          <MatchmakingSafetyStatus state={state} locale={locale} />

          <label htmlFor={practiceLangId}>
            {t("language")}
            <select
              id={practiceLangId}
              name="practiceLanguage"
              aria-label={t("language")}
              value={language ?? "auto"}
              onChange={(e) =>
                setLanguage(e.target.value === "auto" ? null : e.target.value)
              }
            >
              <option value="en">
                {locale === "vi" ? "Tiếng Anh (English)" : locale === "zh" ? "英语 (English)" : "English"}
              </option>
              <option value="zh">
                {locale === "vi" ? "Tiếng Trung (中文)" : locale === "zh" ? "中文" : "Chinese (中文)"}
              </option>
              <option value="auto">{t("randomLanguage")}</option>
            </select>
          </label>
          <div className="tabs">
            <button
              className={mode === "practice" ? "selected" : ""}
              onClick={() => setMode("practice")}
            >
              {t("practice")}
            </button>
            <button
              className={mode === "ranked" ? "selected" : ""}
              onClick={() => {
                setMode("ranked");
                if (!language) setLanguage("en");
              }}
            >
              {t("exam")}
            </button>
          </div>
          {match?.state === "active" ? (
            <p>{t("active")}</p>
          ) : state?.ticket &&
            ["queued", "offered", "accepted"].includes(state.ticket.state) ? (
            <>
              <p>
                {state.ticket.state === "queued" ? t("waiting") : t("offered")}
              </p>
              <button
                disabled={busy}
                onClick={() => void act("/matchmaking/cancel")}
              >
                {t("cancel")}
              </button>
            </>
          ) : (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                void act("/matchmaking", {
                  mode,
                  language: mode === "ranked" ? (language ?? "en") : language,
                })
              }
            >
              {t(mode === "ranked" ? "rankedQueue" : "queue")}
            </button>
          )}
          {state?.cooldownUntil ? (
            <div className="practice-fairplay-notice alert-cooldown" role="alert">
              <span className="notice-icon">
                <AppIcon name="clock" tone="rose" size={18} />
              </span>
              <div className="notice-text">
                <strong>
                  {locale === "vi"
                    ? "Đang áp dụng thời gian chờ (Fair-Play Policy):"
                    : locale === "zh"
                      ? "冷却保护生效中 (Fair-Play):"
                      : "Fair-Play Cooldown Active:"}
                </strong>
                <p>
                  {locale === "vi"
                    ? `Hệ thống tạm khóa hàng chờ nhằm tránh hành vi tham gia rồi hủy liên tục. Bạn có thể ghép trận lại lúc ${new Date(state.cooldownUntil).toLocaleTimeString()}.`
                    : locale === "zh"
                      ? `为防止频繁取消，系统启用了匹配冷却保护。可在 ${new Date(state.cooldownUntil).toLocaleTimeString()} 重新排队。`
                      : `Cooldown active to prevent frequent queue churning. You may rejoin at ${new Date(state.cooldownUntil).toLocaleTimeString()}.`}
                </p>
              </div>
            </div>
          ) : null}

          <div
            className="practice-fairplay-rules-panel"
            data-testid="matchmaking-rules-panel"
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
              <span className="icon-chip">
                <AppIcon name="shield" tone="sapphire" size={14} />
                <span>{locale === "vi" ? "Ghép 1:1 công bằng" : locale === "zh" ? "公平 1 对 1" : "Fair-Play Guard"}</span>
              </span>
              <span className="icon-chip practice-anti-churn-pill" data-testid="practice-anti-churn-pill">
                <AppIcon name="clock" tone="inherit" size={14} />
                <span>{locale === "vi" ? "Chờ 60s–900s khi hủy liên tiếp" : locale === "zh" ? "防频退保护" : "60s–900s Anti-Churn"}</span>
              </span>
              <span className="icon-chip">
                <AppIcon name="globe" tone="emerald" size={14} />
                <span>{locale === "vi" ? "An toàn mạng dùng chung" : locale === "zh" ? "共享网络豁免" : "Shared network safe"}</span>
              </span>
            </div>
            <details style={{ fontSize: "12.5px", lineHeight: "1.55" }}>
              <summary className="clean-details-summary" style={{ fontWeight: 600, color: "var(--muted)" }}>
                <AppIcon name="chevron-right" size={14} className="details-chevron" />
                <span>
                  {locale === "vi" ? "Quy tắc an toàn & ghép phòng" : locale === "zh" ? "安全与匹配规则" : "Matchmaking & safety policy"}
                </span>
              </summary>
              <div style={{ display: "grid", gap: "6px", marginTop: "8px" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", color: "var(--text)" }}>
                  <AppIcon name="clock" tone="rose" size={14} style={{ marginTop: "3px" }} />
                  <span>
                    {locale === "vi"
                      ? "Hủy hoặc rời phòng 3 lần trong 5 phút sẽ áp dụng thời gian chờ 60 giây, 300 giây hoặc 900 giây theo tài khoản và thiết bị."
                      : locale === "zh"
                        ? "5分钟内累计3次退队触发 60秒 / 300秒 / 900秒 阶梯冷却（绑定用户与设备）。"
                        : "Anti-churn: 3 cancellations in 5 min trigger progressive 60s / 300s / 900s cooldowns."}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", color: "var(--success)" }}>
                  <AppIcon name="globe" tone="emerald" size={14} style={{ marginTop: "3px" }} />
                  <span>
                    {locale === "vi"
                      ? "Mạng dùng chung (Wi-Fi quán hoặc trường học) chỉ dùng để đối chiếu, không khóa nhầm học viên khác cùng mạng."
                      : locale === "zh"
                        ? "共享网络仅作证据参考，不连带锁定同网络其他学员。"
                        : "Shared networks are used as evidence only, never for collateral locks."}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", color: "var(--accent-text)" }}>
                  <AppIcon name="check-circle" tone="crimson" size={14} style={{ marginTop: "3px" }} />
                  <span>
                    {locale === "vi"
                      ? "Khi báo cáo vi phạm hoặc tắt quyền camera, hệ thống lưu bản ghi sự kiện ngay và chỉ chặn ghép lại cặp hiện tại, không khóa tài khoản tự động."
                      : locale === "zh"
                        ? "举报或撤回摄像头立即冻结事件快照并仅隔离当前配对，绝不自动封号。"
                        : "Safety report & camera withdrawal freeze server state and lock only that pair."}
                  </span>
                </div>
              </div>
            </details>
          </div>
        </section>
        <section className="card room-card">
          {match && (
            <div className="room-heading">
              <Badge>{match.language.toUpperCase()}</Badge>
            </div>
          )}
          <MediaPreflight key={user.id} ref={media} room={match} actions={roomActions} waiting={!!state?.ticket && ["queued", "offered", "accepted"].includes(state.ticket.state)} />
          {!match ? (
            <Empty>
              {state?.ticket &&
              ["queued", "offered", "accepted"].includes(state.ticket.state)
                ? t("waiting")
                : locale === "vi"
                  ? "Chọn ngôn ngữ & chế độ bên trái, rồi bấm 'Tìm người luyện' để ghép phòng 1:1."
                  : locale === "zh"
                    ? "在左侧选择语言和模式并点击“寻找练习伙伴”开始 1 对 1 匹配。"
                    : "Choose a mode on the left and click 'Find practice partner' to join a 1:1 session."}
            </Empty>
          ) : (
            <>
              <h2>
                {t(
                  match.state === "active"
                    ? "active"
                    : match.state === "offered"
                      ? "offered"
                      : "finished",
                )}
              </h2>
              {match.state === "offered" && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void act(`/matches/${match.id}/ready`)}
                >
                  {t("ready")}
                </button>
              )}
              {match.state === "active" && (
                <section className="practice-chat-card" aria-label={roomCopy.chat} key={match.id}>
                  <h3>{roomCopy.chat}</h3>
                  <div className="messages" role="log" aria-live="polite">
                    {messages.map((m) => (
                      <div
                        className={
                          m.userId === user.id ? "message own" : "message"
                        }
                        key={m.id}
                      >
                        <small>
                          {m.userId === user.id
                            ? user.name
                            : locale === "vi"
                              ? "Bạn luyện tập"
                              : locale === "zh"
                                ? "练习伙伴"
                                : "Partner"}{" "}
                          · {new Date(m.createdAt).toLocaleTimeString()}
                        </small>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                  <CommunityCueCards
                    language={match.language === "zh" ? "zh" : match.language === "vi" ? "vi" : "en"}
                    roomId={match.id}
                    locale={locale}
                    onInsertReply={(replyText) => setMessage(replyText)}
                  />
                  <ValidatedForm
                    className="message-compose"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!message.trim() || messageComposing.current || busy || mutating.current || chatRoom.current !== match.id) return;
                      const text = message;
                      const controller = new AbortController(), current = chatGeneration.current;
                      sending.current?.abort();
                      sending.current = controller;
                      setBusy(true);
                      api(`/rooms/${match.id}/messages`, "POST", {
                        clientId: crypto.randomUUID(),
                        text,
                      }, controller.signal)
                        .then(() => {
                          if (!mounted.current || controller.signal.aborted || current !== chatGeneration.current) return;
                          setMessage("");
                          return poll();
                        })
                        .catch((e) => {
                          if (mounted.current && !controller.signal.aborted && current === chatGeneration.current) setError(e);
                        })
                        .finally(() => {
                          if (mounted.current && current === chatGeneration.current) {
                            sending.current = null;
                            setBusy(false);
                          }
                        });
                    }}
                  >
                    <label htmlFor={practiceChatInputId} className="visually-hidden">
                      {t("message")}
                    </label>
                    <ChineseInput
                      id={practiceChatInputId}
                      name="practiceMessage"
                      key={match.id}
                      enabled={match.language === "zh"}
                      locale={locale}
                      onCompositionStart={() => {
                        messageComposing.current = true;
                      }}
                      onCompositionEnd={() => {
                        messageComposing.current = false;
                      }}
                      aria-label={t("message")}
                      value={message}
                      maxLength={2000}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                    <button className="primary" disabled={busy}>
                      {t("send")}
                    </button>
                  </ValidatedForm>
                </section>
              )}
              {!roomActive && <div className="action-row practice-room-safety">
                {match.state === "offered" && <button disabled={busy} onClick={() => void act(`/rooms/${match.id}/leave`)}>{t("leave")}</button>}
                {safetyActions}
              </div>}
              {reporting && (
                <ValidatedForm
                  onSubmit={(e) => {
                    e.preventDefault();
                    api("/reports", "POST", {
                      targetId: match.partnerId,
                      matchId: match.id,
                      reason,
                    })
                      .then(() => {
                        setReporting(false);
                        setNotice(t("report"));
                      })
                      .catch((e) => setError(e));
                  }}
                >
                  <label htmlFor={practiceReportReasonId}>
                    {t("reason")}
                    <textarea
                      id={practiceReportReasonId}
                      name="reportReason"
                      minLength={5}
                      required
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <button>{t("send")}</button>
                </ValidatedForm>
              )}
              {match.results?.map((r) => (
                <p key={r.user_id}>
                  {r.user_id === user.id ? user.name : "PARTNER"}: {r.score}%
                </p>
              ))}
              {match.mode === "ranked" && match.yourSubmitted && (
                <ExamReviewPanel resourceId={match.id} prefix="matches" />
              )}
              {match.mode === "ranked" && match.yourSubmitted && (
                <ExamObservationSummary
                  key={`${user.id}:${match.id}`}
                  resourceId={match.id}
                  prefix="matches"
                />
              )}
            </>
          )}
        </section>
      </div>
      {match?.state === "active" &&
        match.mode === "ranked" &&
        !match.yourSubmitted && (
          <AttemptForm
            observationPrefix="matches"
            attempt={{
              id: match.id,
              language: match.language,
              lessonId: "ranked",
              mode: "exam",
              questions: match.questions,
              expiresAt: match.deadline,
            }}
            draftKey={`${user.id}:${match.id}`}
            onSubmit={async (answers) => {
              await api(`/matches/${match.id}/submit`, "POST", { answers });
              await poll();
            }}
            onCancel={async () => {
              await act(`/rooms/${match.id}/leave`);
            }}
          />
        )}
    </>
  );
}
export function Rankings() {
  const { t, user, locale } = useApp(),
    copy = rankingCopy(locale);
  const rankLangFallbackId = useId();
  const rankIdentityId = useId();
  const rankOptInId = useId();
  const [language, setLanguage] = useState("en"),
    [revision, setRevision] = useState(0),
    [preference, setPreference] = useState<RankingPreference | null>(null),
    [rows, setRows] = useState<
      { name: string; points: number; matches: number }[] | null
    >(null),
    [insights, setInsights] = useState<RankingInsightsResponse | null>(null),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [loadError, setLoadError] = useState<DisplayError>("");
  const active = useRef(true),
    epoch = useRef(0),
    busy = useRef(false),
    request = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    const refresh = () => {
      if (!busy.current) {
        setRevision((n) => n + 1);
      }
    };
    window.addEventListener("focus", refresh);
    return () => {
      active.current = false;
      request.current?.abort();
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController(),
      before = ++epoch.current;
    request.current = controller;
    setLoading(true);
    setRows(null);
    setLoadError("");
    void Promise.all([
      api<RankingPreference>(
        "/rankings/preferences",
        "GET",
        undefined,
        controller.signal,
      ),
      api<{ name: string; points: number; matches: number }[]>(
        `/rankings?language=${language}`,
        "GET",
        undefined,
        controller.signal,
      ),
      api<RankingInsightsResponse>(
        `/rankings/insights?language=${language}`,
        "GET",
        undefined,
        controller.signal,
      ).catch(() => null),
    ])
      .then(([next, board, nextInsights]) => {
        if (
          active.current &&
          !controller.signal.aborted &&
          before === epoch.current
        ) {
          setPreference(next);
          setRows(board);
          setInsights(nextInsights);
        }
      })
      .catch((e) => {
        if (
          active.current &&
          !controller.signal.aborted &&
          before === epoch.current
        )
          setLoadError(e);
      })
      .finally(() => {
        if (
          active.current &&
          !controller.signal.aborted &&
          before === epoch.current
        )
          setLoading(false);
      });
    return () => controller.abort();
  }, [user.id, language, revision]);
  async function save(
    change: Pick<RankingPreferenceInput, "optIn" | "displayMode">,
  ) {
    if (busy.current || loading || !preference) return;
    busy.current = true;
    epoch.current++;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    setLoading(true);
    setRows(null);
    setError("");
    const mode = change.displayMode ?? preference.displayMode;
    const displayName =
      preference.displayMode === "named"
        ? preference.displayName
        : [...user.name.normalize("NFC").trim()].slice(0, 60).join("");
    try {
      const next = await api<RankingPreference>(
        "/rankings/preferences",
        "PUT",
        {
          optIn: change.optIn,
          displayMode: mode,
          expectedRevision: preference.revision,
          ...(mode === "named" ? { displayName } : {}),
        },
        controller.signal,
      );
      if (!active.current || controller.signal.aborted) return;
      setPreference(next);
      const [board, nextInsights] = await Promise.all([
        api<{ name: string; points: number; matches: number }[]>(
          `/rankings?language=${language}`,
          "GET",
          undefined,
          controller.signal,
        ),
        api<RankingInsightsResponse>(
          `/rankings/insights?language=${language}`,
          "GET",
          undefined,
          controller.signal,
        ).catch(() => null),
      ]);
      if (active.current && !controller.signal.aborted) {
        setRows(board);
        setInsights(nextInsights);
      }
    } catch (e) {
      if (active.current && !controller.signal.aborted) {
        setError(e as Error);
        setRevision((n) => n + 1);
      }
    } finally {
      if (active.current && request.current === controller) {
        busy.current = false;
        setSaving(false);
        setLoading(false);
      }
    }
  }
  const disabled = loading || saving || !preference;
  const personal = insights?.personal;
  const displayPairs: Array<{
    row: { name: string; points: number; matches: number };
    ins?: RankingInsightEntry;
  }> = (() => {
    if (!rows?.length) return [];
    const standings = insights?.standings ?? [];
    if (standings.length === rows.length && standings.length > 0) {
      const bag = new Map<string, number>();
      for (const r of rows) {
        const k = `${r.name}\0${r.points}\0${r.matches}`;
        bag.set(k, (bag.get(k) ?? 0) + 1);
      }
      let sameSnapshot = true;
      for (const s of standings) {
        const k = `${s.name}\0${s.points}\0${s.matches}`;
        const rem = bag.get(k) ?? 0;
        if (rem <= 0) {
          sameSnapshot = false;
          break;
        }
        bag.set(k, rem - 1);
      }
      if (sameSnapshot) {
        return standings.map((s) => ({
          row: { name: s.name, points: s.points, matches: s.matches },
          ins: s,
        }));
      }
    }
    const byExact = new Map<string, RankingInsightEntry[]>();
    const byName = new Map<string, RankingInsightEntry[]>();
    for (const s of standings) {
      const ek = `${s.name}\0${s.points}\0${s.matches}`;
      const arr = byExact.get(ek) ?? [];
      arr.push(s);
      byExact.set(ek, arr);
      const narr = byName.get(s.name) ?? [];
      narr.push(s);
      byName.set(s.name, narr);
    }
    return rows.map((r) => {
      const ek = `${r.name}\0${r.points}\0${r.matches}`;
      const ins = byExact.get(ek)?.shift() ?? byName.get(r.name)?.shift();
      return { row: r, ins };
    });
  })();
  return (
    <div className="rankings-page-shell">
      <PageHeader title={t("ranking")} />

      <div className="focus-toolbar-bar ranking-focus-toolbar ranking-preference-card" data-testid="ranking-focus-toolbar">
        <div className="ranking-toolbar-left">
          <div className="segmented-ranking-pills" role="tablist" aria-label={t("language")}>
            <button
              type="button"
              role="tab"
              aria-selected={language === "en"}
              className={`ranking-pill-btn ${language === "en" ? "active" : ""}`}
              disabled={saving || loading}
              onClick={() => setLanguage("en")}
            >
              <span className="pill-flag">EN</span>
              <span className="pill-title">{copy.en}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={language === "zh"}
              className={`ranking-pill-btn ${language === "zh" ? "active" : ""}`}
              disabled={saving || loading}
              onClick={() => setLanguage("zh")}
            >
              <span className="pill-flag">ZH</span>
              <span className="pill-title">{copy.zh}</span>
            </button>
          </div>
          <label className="ranking-select-fallback" htmlFor={rankLangFallbackId}>
            <span className="sr-only">{t("language")}</span>
            <select
              id={rankLangFallbackId}
              name="rankingLanguage"
              tabIndex={-1}
              value={language}
              disabled={saving}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="zh">中文</option>
            </select>
          </label>
        </div>

        <div className="preference-group ranking-toolbar-controls">
          <label htmlFor={rankIdentityId} className="ranking-inline-field">
            <span className="sr-only">{copy.identity}</span>
            <select
              id={rankIdentityId}
              name="rankingDisplayMode"
              aria-label={copy.identity}
              disabled={disabled}
              value={preference?.displayMode ?? "anonymous"}
              onChange={(e) =>
                void save({
                  optIn: preference!.optIn,
                  displayMode: e.target.value as RankingDisplayMode,
                })
              }
            >
              <option value="anonymous">{copy.anonymous}</option>
              <option value="named">{copy.named}</option>
            </select>
          </label>
        </div>

        <div className="ranking-toolbar-right">
          {personal && (
            <div className="ranking-inline-elo" data-testid="personal-rank-strip">
              <span className="tier-badge" data-tier={personal.tier}>
                <AppIcon name="award" size={13} />
                <span>{personal.tierLabel}</span>
              </span>
              <strong className="ranking-inline-elo-num">{personal.rating} Elo</strong>
              {personal.rank !== null && <small className="ranking-inline-rank">#{personal.rank}</small>}
              <span className="ranking-inline-record">
                {locale === "vi"
                  ? `${personal.wins}T/${personal.draws}H/${personal.losses}B`
                  : locale === "zh"
                    ? `${personal.wins}胜/${personal.draws}平/${personal.losses}负`
                    : `${personal.wins}W/${personal.draws}D/${personal.losses}L`}
              </span>
            </div>
          )}
          <button
            type="button"
            className="ranking-refresh-btn"
            disabled={loading || saving}
            onClick={() => {
              setRows(null);
              setLoading(true);
              setRevision((n) => n + 1);
            }}
          >
            <AppIcon name="refresh" size={15} />
            <span>{copy.refresh}</span>
          </button>
        </div>

        <div className="ranking-optin-row">
          <label className="check-label" htmlFor={rankOptInId}>
            <input
              id={rankOptInId}
              name="rankingOptIn"
              type="checkbox"
              checked={preference?.optIn ?? false}
              disabled={disabled}
              onChange={(e) => void save({ optIn: e.target.checked })}
            />
            <span>{t("optIn")}</span>
          </label>
        </div>
      </div>

      <Alert>{error}</Alert>
      <LoadState loading={loading} error={loadError} />
      {!loading && displayPairs.length ? (
        <div className="table-wrap ranking-table-wrap">
          <div className="ranking-table-header">
            <span className="caption-lang-badge">{language === "zh" ? "ZH · " + copy.zh : "EN · " + copy.en}</span>
            <span>{copy.foundation}</span>
          </div>
          <table className="ranking-table">
            <caption className="sr-only">
              {language === "zh" ? copy.zh : copy.en} · {copy.foundation}
            </caption>
            <thead>
              <tr>
                <th className="th-rank">{copy.rank}</th>
                <th className="th-learner">{copy.learner}</th>
                <th className="th-points">{copy.points}</th>
                <th className="th-matches">{copy.matches}</th>
                <th className="th-tier">Elo</th>
                <th className="th-streak">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    {locale === "vi" ? "Chuỗi" : locale === "zh" ? "连胜" : "Streak"}
                    <AppIcon name="flame" tone="rose" size={14} />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {displayPairs.map(({ row: r, ins }, i) => {
                const isTop1 = i === 0;
                const isTop2 = i === 1;
                const isTop3 = i === 2;
                const streak = ins?.winStreak ?? 0;
                return (
                  <tr
                    key={`${r.name}-${i}`}
                    className={`ranking-row ${isTop1 ? "top-1-gold" : isTop2 ? "top-2-silver" : isTop3 ? "top-3-bronze" : ""}`}
                  >
                    <td className="td-rank">
                      {isTop1 ? (
                        <span className="medal-badge gold-medal" title={locale === "vi" ? "Hạng 1" : locale === "zh" ? "第 1 名" : "1st Place"}>
                          <RankMedalSvg rank={1} />
                          <span className="medal-num">1</span>
                        </span>
                      ) : isTop2 ? (
                        <span className="medal-badge silver-medal" title={locale === "vi" ? "Hạng 2" : locale === "zh" ? "第 2 名" : "2nd Place"}>
                          <RankMedalSvg rank={2} />
                          <span className="medal-num">2</span>
                        </span>
                      ) : isTop3 ? (
                        <span className="medal-badge bronze-medal" title={locale === "vi" ? "Hạng 3" : locale === "zh" ? "第 3 名" : "3rd Place"}>
                          <RankMedalSvg rank={3} />
                          <span className="medal-num">3</span>
                        </span>
                      ) : (
                        <span className="standard-rank-num">{String(i + 1).padStart(2, "0")}</span>
                      )}
                    </td>
                    <td className="td-learner">
                      <div className="learner-name-cell">
                        <span className="learner-name">{r.name}</span>
                      </div>
                    </td>
                    <td className="td-points">
                      <span className="points-val">{r.points.toLocaleString(locale)}</span>
                    </td>
                    <td className="td-matches">
                      <span className="matches-val">{r.matches.toLocaleString(locale)}</span>
                    </td>
                    <td className="td-tier">
                      <div className="ranking-elo-cell">
                        <span className="ranking-elo-value">{ins ? ins.rating : 1200}</span>
                        {ins?.tierLabel && (
                          <span className="ranking-tier-tag" data-tier={ins.tier}>
                            {ins.tierLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="td-streak">
                      <span className="streak-badge">
                        <AppIcon name="flame" tone="crimson" size={14} />
                        <span className="streak-days">{streak}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : !loading && rows !== null ? (
        <div className="card rankings-empty-card">
          <Empty>{t("noRanking")}</Empty>
        </div>
      ) : null}
    </div>
  );
}
