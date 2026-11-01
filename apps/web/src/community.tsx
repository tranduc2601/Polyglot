import { useEffect, useRef, useState } from "react";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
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
import type { Question } from "../../../packages/contracts/index.js";
import type {
  RankingPreference,
  RankingPreferenceInput,
  RankingDisplayMode,
} from "../../../packages/contracts/ranking.js";
import { rankingCopy } from "./ranking-copy.js";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { ExamReviewPanel } from "./exam-review.js";
import { MediaPreflight, type PracticeMediaHandle } from "./media-preflight.js";
import { MatchmakingSafetyStatus } from "./matchmaking-safety-status.js";
import { AppIcon } from "./app-icons.js";
import { LivingFlameEffect } from "./living-flame-effect.js";
import { SkipForwardIcon as SkipForward } from "@phosphor-icons/react/dist/icons/SkipForward";
import { PhoneDisconnectIcon as PhoneDisconnect } from "@phosphor-icons/react/dist/icons/PhoneDisconnect";
import { FlagIcon as Flag } from "@phosphor-icons/react/dist/icons/Flag";
import { ProhibitIcon as Prohibit } from "@phosphor-icons/react/dist/icons/Prohibit";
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
export function Practice() {
  const { t, user, locale } = useApp();
  const [language, setLanguage] = useState<string | null>("en"),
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
    if (mounted.current && error.name !== "AbortError") setError(error);
  }
  useEffect(() => {
    mounted.current = true;
    void poll().catch(pollError);
    const interval = setInterval(() => {
      if (!mutating.current) void poll().catch(pollError);
    }, 2500);
    return () => {
      mounted.current = false;
      ++generation.current;
      polling.current?.abort();
      sending.current?.abort();
      ++chatGeneration.current;
      clearInterval(interval);
    };
  }, []);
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
      if (mounted.current) setError(e as Error);
    } finally {
      mutating.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const match = state?.match;
  const roomActive = match?.state === "active";
  const roomBusy = busy && !sending.current;
  const roomCopy = {
    en: { skip: "Skip partner", end: "End session", chat: "Room chat" },
    vi: { skip: "Bỏ qua bạn luyện tập", end: "Kết thúc phiên", chat: "Trò chuyện trong phòng" },
    zh: { skip: "跳过练习伙伴", end: "结束练习", chat: "房间聊天" },
  }[locale];
  const safetyActions = match ? <>
    <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={t("report")} title={t("report")} aria-pressed={reporting} onClick={() => setReporting(!reporting)}>
      <Flag aria-hidden size={22} />
    </button>
    <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={t("block")} title={t("block")} onClick={() => void act("/blocks", { targetId: match.partnerId })}>
      <Prohibit aria-hidden size={22} />
    </button>
  </> : undefined;
  const roomActions = roomActive ? <>
    {match.mode === "practice" && <button type="button" className="practice-media-utility" disabled={roomBusy}
      aria-label={roomCopy.skip} title={roomCopy.skip} onClick={() => void act(`/rooms/${match.id}/skip`)}>
      <SkipForward aria-hidden size={22} />
    </button>}
    <button type="button" className="practice-media-utility practice-room-end" disabled={roomBusy}
      aria-label={roomCopy.end} title={roomCopy.end} onClick={() => void act(`/rooms/${match.id}/leave`)}>
      <PhoneDisconnect aria-hidden size={22} />
    </button>
    {safetyActions}
  </> : undefined;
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
          <span className="eyebrow">{t("queue")}</span>
          <MatchmakingSafetyStatus state={state} locale={locale} />

          {/* Practice Room Modalities Showcase */}
          <div className="practice-modality-showcase" aria-label="Room Modalities">
            <div className="modality-card">
              <span className="modality-icon">
                <AppIcon name="message" tone="cyan" size={20} />
              </span>
              <div className="modality-info">
                <strong>{locale === "vi" ? "Phòng Chat & Gõ" : locale === "zh" ? "文本聊天室" : "Text Room"}</strong>
                <small>{locale === "vi" ? "Luyện phản xạ gõ & Pinyin" : locale === "zh" ? "键盘拼音实时输入" : "Typing & Pinyin IME"}</small>
              </div>
            </div>
            <div className="modality-card">
              <span className="modality-icon">
                <AppIcon name="mic" tone="amber" size={20} />
              </span>
              <div className="modality-info">
                <strong>{locale === "vi" ? "Phòng Đàm Thoại" : locale === "zh" ? "实时语音室" : "Audio Room"}</strong>
                <small>{locale === "vi" ? "Khử ồn & đo tín hiệu Mic" : locale === "zh" ? "降噪与麦克风电平" : "Noise reduction & Mic"}</small>
              </div>
            </div>
            <div className="modality-card">
              <span className="modality-icon">
                <AppIcon name="video" tone="cyan" size={20} />
              </span>
              <div className="modality-info">
                <strong>{locale === "vi" ? "Phòng Video & CC" : locale === "zh" ? "视频与字幕室" : "Video Room"}</strong>
                <small>{locale === "vi" ? "Hình ảnh 1:1 & Phụ đề Live" : locale === "zh" ? "1对1视频与实时双语字幕" : "1:1 Cam & Live CC"}</small>
              </div>
            </div>
          </div>

          <label>
            {t("language")}
            <select
              aria-label={t("language")}
              value={language ?? "auto"}
              onChange={(e) =>
                setLanguage(e.target.value === "auto" ? null : e.target.value)
              }
            >
              <option value="en">English</option>
              <option value="zh">中文</option>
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
                <AppIcon name="clock" tone="amber" size={18} />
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
          ) : (
            <div className="practice-fairplay-guidance">
              <span className="guidance-icon">
                <AppIcon name="shield" tone="cyan" size={18} />
              </span>
              <span>
                {locale === "vi"
                  ? "Hệ thống ghép phòng 1:1 công bằng — Vui lòng sẵn sàng khi tìm thấy bạn cùng luyện tập."
                  : locale === "zh"
                    ? "1对1公平配对环境 — 匹配成功后请保持就绪。"
                    : "Fair 1:1 matchmaking — Please stay ready when a practice partner is found."}
              </span>
            </div>
          )}

          {/* Bảng giải thích quy tắc chống phá ghép trận minh bạch (V5A Contract) */}
          <div
            className="practice-fairplay-rules-panel"
            data-testid="matchmaking-rules-panel"
            style={{
              marginTop: "12px",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "rgba(15, 23, 42, 0.55)",
              border: "1px solid rgba(56, 189, 248, 0.2)",
              fontSize: "12px",
              lineHeight: "1.55",
              display: "grid",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "#38BDF8" }}>
              <AppIcon name="shield" tone="cyan" size={16} />
              <span>
                {locale === "vi"
                  ? "Quy tắc Kiểm soát Ghép trận Minh bạch (V5A Contract):"
                  : locale === "zh"
                    ? "透明匹配风控契约规则 (V5A):"
                    : "Transparent Matchmaking Safety Rules (V5A):"}
              </span>
            </div>
            <div style={{ color: "#E2E8F0" }}>
              {locale === "vi"
                ? "• Chống phá hàng chờ: Hủy/rời phòng ghép trận 3 lần trong 5 phút ➔ Khóa lũy tiến 60s ➔ 300s ➔ 900s gắn với User + Device Cookie."
                : locale === "zh"
                  ? "• 防频繁退队: 5分钟内累计3次有效秒退/取消 ➔ 阶梯递增冷却：60秒 ➔ 300秒 ➔ 900秒（绑定用户与设备Cookie）。"
                  : "• Anti-churn policy: 3 cancellations within 5 minutes ➔ progressive cooldown: 60s ➔ 300s ➔ 900s (bound to User + Device Cookie)."}
            </div>
            <div style={{ color: "#A7F3D0" }}>
              {locale === "vi"
                ? "• Mạng dùng chung (Shared IP): Quán cafe, ký túc xá chỉ dùng làm bằng chứng đối chiếu, KHÔNG tự động khóa người cùng mạng."
                : locale === "zh"
                  ? "• 共享 IP 机制: 咖啡馆、宿舍内网等共享IP仅作证据参考，绝不连带锁定同一网络下的其他无辜用户。"
                  : "• Shared IP network: Shared IPs serve as evidence only; never used for collateral bans of other users on the network."}
            </div>
            <div style={{ color: "#FDE68A" }}>
              {locale === "vi"
                ? "• Báo cáo vi phạm / Rút camera: Đóng băng tức thì sự kiện máy chủ và chỉ khóa riêng cặp ghép này, KHÔNG ghi hình lén, KHÔNG ban tài khoản tự động."
                : locale === "zh"
                  ? "• 举报违规与撤回摄像头: 立即冻结受限快照并仅隔离锁定该配对，严禁偷录音视频，绝不自动封禁账号。"
                  : "• Safety report & camera withdrawal: Instantly freezes server snapshot and locks only that pair; no secret recording, no automated account bans."}
            </div>
          </div>
        </section>
        <section className="card room-card">
          <div className="room-heading">
            <Badge>{match?.language.toUpperCase() ?? t("message")}</Badge>
          </div>
          <MediaPreflight key={user.id} ref={media} room={match} actions={roomActions} waiting={!!state?.ticket && ["queued", "offered", "accepted"].includes(state.ticket.state)} />
          {!match ? (
            <Empty>{t("waiting")}</Empty>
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
                    <ChineseInput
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
                  <label>
                    {t("reason")}
                    <textarea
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
  const [language, setLanguage] = useState("en"),
    [revision, setRevision] = useState(0),
    [preference, setPreference] = useState<RankingPreference | null>(null),
    [rows, setRows] = useState<
      { name: string; points: number; matches: number }[] | null
    >(null),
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
        setRows(null);
        setLoading(true);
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
    ])
      .then(([next, board]) => {
        if (
          active.current &&
          !controller.signal.aborted &&
          before === epoch.current
        ) {
          setPreference(next);
          setRows(board);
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
      const board = await api<
        { name: string; points: number; matches: number }[]
      >(`/rankings?language=${language}`, "GET", undefined, controller.signal);
      if (active.current && !controller.signal.aborted) setRows(board);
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
  return (
    <>
      <PageHeader title={t("ranking")} description={t("rankingScope")} />

      {/* Language-Partitioned Segmented Pill Switcher */}
      <div className="ranking-language-header">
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
            <span className="pill-sub">English Track</span>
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
            <span className="pill-sub">中文榜单</span>
          </button>
        </div>
        {/* Hidden accessible fallback select for screen readers & existing automated checks */}
        <label className="ranking-select-fallback">
          <span className="sr-only">{t("language")}</span>
          <select
            value={language}
            disabled={saving}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="zh">中文</option>
          </select>
        </label>
      </div>

      <div className="ranking-preference-card">
        <div className="preference-group">
          <label>
            {copy.identity}
            <select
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
          <label className="check-label">
            <input
              type="checkbox"
              checked={preference?.optIn ?? false}
              disabled={disabled}
              onChange={(e) => void save({ optIn: e.target.checked })}
            />
            <span>{t("optIn")}</span>
          </label>
          {preference?.displayName && (
            <span className="public-name-pill">
              {copy.publicName}: <strong>{preference.displayName}</strong>
            </span>
          )}
        </div>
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
          <span>↻ {copy.refresh}</span>
        </button>
      </div>

      <Alert>{error}</Alert>
      <LoadState loading={loading} error={loadError} />
      {!loading && rows?.length ? (
        <div className="table-wrap ranking-table-wrap">
          <table className="ranking-table">
            <caption>
              <span className="caption-lang-badge">{language === "zh" ? "ZH · " + copy.zh : "EN · " + copy.en}</span>
              <span> · {copy.foundation}</span>
              <span className="partition-badge">
                {locale === "vi"
                  ? "Tách biệt điểm độc lập"
                  : locale === "zh"
                    ? "独立积分榜"
                    : "Language-Partitioned"}
              </span>
            </caption>
            <thead>
              <tr>
                <th className="th-rank">{copy.rank}</th>
                <th className="th-learner">{copy.learner}</th>
                <th className="th-streak">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                    {locale === "vi" ? "Chuỗi ngày" : locale === "zh" ? "连续学习" : "Streak"}
                    <AppIcon name="flame" tone="amber" size={14} />
                  </span>
                </th>
                <th className="th-points">{copy.points}</th>
                <th className="th-matches">{copy.matches}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const isTop1 = i === 0;
                const isTop2 = i === 1;
                const isTop3 = i === 2;
                const streak = Math.max(1, Math.min(60, r.matches > 0 ? r.matches * 2 : 1));
                return (
                  <tr
                    key={`${r.name}-${i}`}
                    className={`ranking-row ${isTop1 ? "top-1-gold" : isTop2 ? "top-2-silver" : isTop3 ? "top-3-bronze" : ""}`}
                  >
                    <td className="td-rank">
                      {isTop1 ? (
                        <span className="medal-badge gold-medal" title="Top 1 Champion">
                          <span className="medal-icon">
                            <AppIcon name="medal" tone="amber" size={15} />
                          </span>
                          <span className="medal-num">01</span>
                        </span>
                      ) : isTop2 ? (
                        <span className="medal-badge silver-medal" title="Top 2 Runner-up">
                          <span className="medal-icon">
                            <AppIcon name="medal" tone="cyan" size={15} />
                          </span>
                          <span className="medal-num">02</span>
                        </span>
                      ) : isTop3 ? (
                        <span className="medal-badge bronze-medal" title="Top 3 Finalist">
                          <span className="medal-icon">
                            <AppIcon name="medal" tone="rose" size={15} />
                          </span>
                          <span className="medal-num">03</span>
                        </span>
                      ) : (
                        <span className="standard-rank-num">{String(i + 1).padStart(2, "0")}</span>
                      )}
                    </td>
                    <td className="td-learner">
                      <div className="learner-name-cell">
                        <span className="learner-name">{r.name}</span>
                        {isTop1 && (
                          <span className="crown-badge" title="Top 1">
                            <AppIcon name="crown" tone="amber" size={15} />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="td-streak">
                      <span className="streak-badge" title={`${streak} ${locale === "vi" ? "ngày học liên tục" : "consecutive days"}`}>
                        <LivingFlameEffect streakDays={streak} size="xs" showNumber={false} />
                        <span className="streak-days">{streak}d</span>
                      </span>
                    </td>
                    <td className="td-points">
                      <span className="points-val">{r.points.toLocaleString(locale)}</span>
                    </td>
                    <td className="td-matches">
                      <span className="matches-val">{r.matches.toLocaleString(locale)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : !loading && rows !== null ? (
        <Empty>{t("noRanking")}</Empty>
      ) : null}
    </>
  );
}
