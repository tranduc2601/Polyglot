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
    messageComposing = useRef(false),
    generation = useRef(0),
    mounted = useRef(false),
    mutating = useRef(false);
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
    try {
      await api(path, "POST", body);
      await poll();
    } catch (e) {
      setError(e as Error);
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  }
  const match = state?.match;
  return (
    <>
      <PageHeader title={t("practice")} description={t("textOnly")} />
      <Alert>{error}</Alert>
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
      <div className="practice-layout">
        <section className="card">
          <span className="eyebrow">01 / FIND A PARTNER</span>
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
          {state?.ticket &&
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
            <Badge>{match?.language.toUpperCase() ?? "TEXT"}</Badge>
            <span>CAM OFF · MIC OFF · NO RECORDING</span>
          </div>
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
                <>
                  <div className="messages" role="log" aria-live="polite">
                    {messages.map((m) => (
                      <div
                        className={
                          m.userId === user.id ? "message own" : "message"
                        }
                        key={m.id}
                      >
                        <small>
                          {m.userId === user.id ? user.name : "PARTNER"} ·{" "}
                          {new Date(m.createdAt).toLocaleTimeString()}
                        </small>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                  <ValidatedForm
                    className="message-compose"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!message.trim() || messageComposing.current) return;
                      const text = message;
                      setBusy(true);
                      api(`/rooms/${match.id}/messages`, "POST", {
                        clientId: crypto.randomUUID(),
                        text,
                      })
                        .then(() => {
                          setMessage("");
                          return poll();
                        })
                        .catch((e) => setError(e))
                        .finally(() => setBusy(false));
                    }}
                  >
                    <ChineseInput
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
                </>
              )}
              <div className="action-row">
                <button onClick={() => void act(`/rooms/${match.id}/leave`)}>
                  {t("leave")}
                </button>
                <button onClick={() => setReporting(!reporting)}>
                  {t("report")}
                </button>
                <button
                  onClick={() =>
                    void act("/blocks", { targetId: match.partnerId })
                  }
                >
                  {t("block")}
                </button>
              </div>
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
            </>
          )}
        </section>
      </div>
      {match?.state === "active" &&
        match.mode === "ranked" &&
        !match.yourSubmitted && (
          <AttemptForm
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
  const { t, user } = useApp();
  const [language, setLanguage] = useState("en"),
    [revision, setRevision] = useState(0),
    [optIn, setOptIn] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const state = useData<{ name: string; points: number; matches: number }[]>(
    `/rankings?language=${language}`,
    revision,
  );
  const preference = useData<{ optIn: boolean; displayName: string }>(
    "/rankings/preferences",
    revision,
  );
  useEffect(() => {
    if (preference.data) setOptIn(preference.data.optIn);
  }, [preference.data]);
  return (
    <>
      <PageHeader
        title={t("ranking")}
        description={`${language.toUpperCase()} / FOUNDATION V1`}
      />
      <label>
        {t("language")}
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="en">English</option>
          <option value="zh">中文</option>
        </select>
      </label>
      <label className="check-label">
        <input
          type="checkbox"
          checked={optIn}
          disabled={!preference.data || saving}
          onChange={(e) => {
            const next = e.target.checked;
            setSaving(true);
            setError("");
            api("/rankings/preferences", "PUT", {
              optIn: next,
              displayName: user.name,
            })
              .then(() => {
                setOptIn(next);
                setRevision((n) => n + 1);
              })
              .catch((e) => setError(e))
              .finally(() => setSaving(false));
          }}
        />
        {t("optIn")}
      </label>
      <Alert>{error}</Alert>
      <LoadState {...preference} />
      <LoadState {...state} />
      {state.data?.length ? (
        <div className="table-wrap">
          <table>
            <tbody>
              {state.data.map((r, i) => (
                <tr key={`${r.name}-${i}`}>
                  <td>{String(i + 1).padStart(2, "0")}</td>
                  <td>{r.name}</td>
                  <td>{r.points} points</td>
                  <td>{r.matches} matches</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{t("noRanking")}</Empty>
      )}
    </>
  );
}
