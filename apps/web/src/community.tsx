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
          {state?.cooldownUntil && (
            <p>{new Date(state.cooldownUntil).toLocaleTimeString()}</p>
          )}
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
      <label>
        {t("language")}
        <select
          value={language}
          disabled={saving}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="zh">中文</option>
        </select>
      </label>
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
        {t("optIn")}
      </label>
      {preference?.displayName && (
        <p>
          {copy.publicName}: <strong>{preference.displayName}</strong>
        </p>
      )}
      <button
        disabled={loading || saving}
        onClick={() => {
          setRows(null);
          setLoading(true);
          setRevision((n) => n + 1);
        }}
      >
        {copy.refresh}
      </button>
      <Alert>{error}</Alert>
      <LoadState loading={loading} error={loadError} />
      {!loading && rows?.length ? (
        <div className="table-wrap">
          <table className="ranking-table">
            <caption>
              {language === "zh" ? copy.zh : copy.en} · {copy.foundation}
            </caption>
            <thead>
              <tr>
                <th>{copy.rank}</th>
                <th>{copy.learner}</th>
                <th>{copy.points}</th>
                <th>{copy.matches}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.name}-${i}`}>
                  <td>{String(i + 1).padStart(2, "0")}</td>
                  <td>{r.name}</td>
                  <td>{r.points.toLocaleString(locale)}</td>
                  <td>{r.matches.toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !loading && rows !== null ? (
        <Empty>{t("noRanking")}</Empty>
      ) : null}
    </>
  );
}
