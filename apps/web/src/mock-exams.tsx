import { useEffect, useState } from "react";
import { useApp } from "./context.js";
import { Alert, PageHeader } from "./ui.js";
import { SafeMarkdown } from "./safe-markdown.js";
import {
  listMockExams,
  listMockAttempts,
  issueMockExam,
  getMockRubric,
  type MockExamPage,
} from "./mock-exam-api.js";
import { mockExamCopy } from "./mock-exam-copy.js";
import { useMockExamState } from "./mock-exam-state.js";
import { MockSubjectiveFeedback } from "./mock-subjective-feedback.js";
import type { MockRubricFeedback } from "../../../packages/contracts/mock-rubric.js";

const stack = {
  display: "grid",
  gap: 16,
  minWidth: 0,
  overflowWrap: "anywhere",
} as const;
export function MockExamCatalog({
  sourcePath: encoded,
}: {
  sourcePath?: string;
}) {
  const { locale, go } = useApp(),
    c = mockExamCopy(locale);
  let sourcePath = encoded;
  try {
    if (encoded) sourcePath = decodeURIComponent(encoded);
  } catch {}
  const [draftQ, setDraftQ] = useState(""),
    [q, setQ] = useState(""),
    [language, setLanguage] = useState(""),
    [page, setPage] = useState(1);
  const [data, setData] = useState<MockExamPage | null>(null),
    [history, setHistory] = useState<Awaited<
      ReturnType<typeof listMockAttempts>
    > | null>(null),
    [error, setError] = useState<Error | null>(null),
    [busy, setBusy] = useState(false),
    [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    setData(null);
    void Promise.all([
      listMockExams(
        { q, language, sourcePath, page, pageSize: 12 },
        controller.signal,
      ),
      listMockAttempts(controller.signal),
    ])
      .then(([catalog, attempts]) => {
        if (!controller.signal.aborted) {
          setData(catalog);
          setHistory(attempts);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause);
      });
    return () => controller.abort();
  }, [q, language, sourcePath, page, reload]);
  async function start(id: string, revision: string) {
    setBusy(true);
    setError(null);
    try {
      const attempt = await issueMockExam(id, {
        requestId: crypto.randomUUID(),
        revision,
      });
      go("mock-attempt/" + attempt.id);
    } catch (cause) {
      setError(cause as Error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mock-exam-catalog" style={stack}>
      <PageHeader title={c.title} description={c.intro} eyebrow={c.practice}>
        <button onClick={() => go("library")}>{c.source}</button>
      </PageHeader>
      {sourcePath && (
        <p style={{ overflowWrap: "anywhere" }}>
          {c.source}: {sourcePath}
        </p>
      )}
      <form
        className="card"
        style={{ ...stack, gridTemplateColumns: "minmax(0,1fr)" }}
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQ(draftQ.trim());
        }}
      >
        <label>
          {c.search}
          <input
            maxLength={160}
            value={draftQ}
            onChange={(event) => setDraftQ(event.target.value)}
          />
        </label>
        <label>
          {c.language}
          <select
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{c.all}</option>
            <option value="en">English</option>
            <option value="zh">中文</option>
            <option value="vi">Tiếng Việt</option>
            <option value="trilingual">EN · 中文 · VI</option>
          </select>
        </label>
        <button type="submit">{c.search}</button>
      </form>
      <Alert>{error}</Alert>
      {error && (
        <button onClick={() => setReload((value) => value + 1)}>
          {c.retry}
        </button>
      )}
      {!data && !error && <p role="status">{c.loading}</p>}
      {data && (
        <>
          <p>
            {data.total.toLocaleString(locale)} · {data.sourceCount} {c.source}
          </p>
          <div style={stack}>
            {data.items.map((form) => (
              <article
                className="card mock-exam-card"
                key={form.id}
                style={stack}
              >
                <h2 style={{ overflowWrap: "anywhere" }}>{form.title}</h2>
                <p>
                  {form.language.toUpperCase()} · {form.level} ·{" "}
                  {Math.ceil(form.durationSeconds / 60)} {c.minutes}
                </p>
                <p>
                  {form.questionCount} {c.questions}; {form.subjectiveTaskCount}{" "}
                  {c.unassessed}
                </p>
                {form.status === "partial" && (
                  <p>
                    {c.partial}
                    {form.declaredQuestionCount
                      ? ` (${form.questionCount}/${form.declaredQuestionCount})`
                      : ""}
                  </p>
                )}
                {form.status === "unavailable" ? (
                  <p>{c.unavailable}</p>
                ) : (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => void start(form.id, form.revision)}
                  >
                    {c.begin}
                  </button>
                )}
              </article>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              disabled={page === 1 || busy}
              onClick={() => setPage((value) => value - 1)}
            >
              {c.previous}
            </button>
            <span>
              {page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}
            </span>
            <button
              disabled={!data.hasNextPage || busy}
              onClick={() => setPage((value) => value + 1)}
            >
              {c.next}
            </button>
          </div>
        </>
      )}
      {!!history?.items.length && (
        <section className="card" style={stack}>
          <h2>{c.history}</h2>
          {history.items.map((item) => (
            <div key={item.id} style={stack}>
              <strong>{item.form.title}</strong>
              <span>
                {item.result
                  ? item.result.score === null
                    ? c.noScore
                    : `${item.result.score}%`
                  : c.resume}
              </span>
              <button onClick={() => go("mock-attempt/" + item.id)}>
                {c.resume}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export function MockExamWorkspace({ id }: { id: string }) {
  const { locale, user, go, setExamMode } = useApp(),
    c = mockExamCopy(locale),
    state = useMockExamState(id, user.id);
  const [index, setIndex] = useState(0),
    attempt = state.attempt,
    result = attempt?.result;
  const [legacyRubric, setLegacyRubric] = useState<MockRubricFeedback[] | null>(null);
  const [rubricError, setRubricError] = useState<Error | null>(null);
  useEffect(() => {
    setLegacyRubric(null);
    setRubricError(null);
    if (!result || result.subjectiveFeedback || !attempt?.subjectiveTasks.length) return;
    const controller = new AbortController();
    getMockRubric(id, controller.signal).then(value => {
      if (!controller.signal.aborted) setLegacyRubric(value);
    }).catch(error => { if (!controller.signal.aborted) setRubricError(error); });
    return () => controller.abort();
  }, [id, result]);
  useEffect(() => {
    setExamMode?.(Boolean(attempt && !result));
    return () => setExamMode?.(false);
  }, [Boolean(attempt && !result), setExamMode]);
  const items = attempt
      ? [...attempt.questions, ...attempt.subjectiveTasks]
      : [],
    item = items[index],
    passage = attempt?.passages.find((value) => value.id === item?.passageId);
  const time = `${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, "0")}`;
  useEffect(()=>setIndex(0),[attempt?.adaptive?.currentStage]);
  return (
    <div className="mock-exam-workspace" style={stack}>
      <PageHeader
        title={attempt?.form.title ?? c.title}
        description={c.intro}
        eyebrow={c.practice}
      >
        <button onClick={() => go("mock-exams")}>{c.back}</button>
      </PageHeader>
      <Alert>{state.error}</Alert>
      {state.error && !attempt && (
        <button onClick={() => void state.retry().catch(() => {})}>
          {c.retry}
        </button>
      )}
      {state.localUnavailable && <p role="status">{c.localUnavailable}</p>}
      {!attempt && !state.error && <p role="status">{c.loading}</p>}
      {attempt && !result && (
        <>
          <section className="card" style={stack}>
            <strong>
              {c.clock}: <output data-testid="mock-server-timer">{time}</output>
            </strong>
            <p data-testid="mock-save-status">{c[state.status]}</p>
            {attempt.adaptive&&<p data-testid="mock-adaptive-stage">{c.stage} {attempt.adaptive.currentStage}/{attempt.adaptive.totalStages} · {attempt.questions.length}/{attempt.adaptive.maximumQuestions} {c.questions}. {c.adaptivePractice}</p>}
            {state.stageMoved&&<p role="status">{c.stageMoved}</p>}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button
                disabled={state.busy || Boolean(state.conflict)}
                onClick={() => void state.save().catch(() => {})}
              >
                {c.save}
              </button>
              <button
                className="primary"
                disabled={state.busy || Boolean(state.conflict)}
                onClick={() => void (attempt.adaptive?state.advance():state.submit())}
              >
                {attempt.adaptive?c.completeStage:c.submit}
              </button>
            </div>
          </section>
          {state.conflict && (
            <section className="card" role="alert" style={stack}>
              <p>{c.conflict}</p>
              <button onClick={() => state.resolveConflict(false)}>
                {c.reloadSaved}
              </button>
              <button onClick={() => state.resolveConflict(true)}>
                {c.keepDraft}
              </button>
            </section>
          )}
          {item && (
            <section className="card" style={stack}>
              <p>
                {index + 1} / {items.length}
              </p>
              {passage && (
                <>
                  <h2>
                    {passage.kind === "text-script" ? c.transcript : c.source}
                  </h2>
                  <SafeMarkdown content={passage.text} locale={locale} />
                </>
              )}
              <fieldset
                disabled={state.busy}
                style={{
                  minWidth: 0,
                  border: 0,
                  padding: 0,
                  margin: 0,
                  display: "grid",
                  gap: 12,
                }}
              >
                <legend
                  style={{
                    maxWidth: "100%",
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    padding: 0,
                    marginBottom: 16,
                  }}
                >
                  {item.prompt}
                </legend>
                {"assessed" in item && <p>{c.unassessed}</p>}
                {item.options ? (
                  item.options.map((option) => (
                    <label
                      key={option.id}
                      style={{
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "flex-start",
                        gap: 12,
                        minWidth: 0,
                      }}
                    >
                      <input
                        type="radio"
                        name={item.id}
                        value={option.id}
                        checked={state.answers[item.id] === option.id}
                        onChange={() => state.edit(item.id, option.id)}
                        style={{ width: "auto", flexShrink: 0 }}
                      />
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        {option.id}. {option.text}
                      </span>
                    </label>
                  ))
                ) : (
                  <textarea
                    rows={6}
                    maxLength={8000}
                    aria-label={item.prompt}
                    value={state.answers[item.id] ?? ""}
                    onChange={(event) =>
                      state.edit(item.id, event.target.value)
                    }
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      minWidth: 0,
                    }}
                  />
                )}
              </fieldset>
            </section>
          )}
          <nav
            aria-label={c.questions}
            style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
          >
            <button
              disabled={index === 0}
              onClick={() => setIndex((value) => value - 1)}
            >
              {c.previous}
            </button>
            <button
              disabled={index >= items.length - 1}
              onClick={() => setIndex((value) => value + 1)}
            >
              {c.next}
            </button>
          </nav>
        </>
      )}
      {attempt && result && (
        <section className="mock-exam-result" style={stack}>
          <section className="card" style={stack}>
            <h2>{c.answers}</h2>
            <strong>
              {result.score === null
                ? c.noScore
                : `${result.score}% (${result.correct}/${result.total})`}
            </strong>
            <p>
              {result.unassessedTasks} {c.unassessed}
            </p>
            <button
              onClick={() =>
                go("mock-exams/" + encodeURIComponent(attempt.form.sourcePath))
              }
            >
              {c.retake}
            </button>
          </section>
          {result.questions.map((question) => (
            <article className="card" key={question.id} style={stack}>
              <h3>{question.prompt}</h3>
              <p>
                {c.yourAnswer}: {question.submittedOption ?? c.notAnswered}
              </p>
              <p>
                {c.correct}: {question.correctOption}.{" "}
                {
                  question.options.find(
                    (option) => option.id === question.correctOption,
                  )?.text
                }
              </p>
              {question.rationale ? (
                <SafeMarkdown content={question.rationale} locale={locale} />
              ) : (
                <p>{c.rationaleMissing}</p>
              )}
            </article>
          ))}
          <details className="card">
            <summary>{c.completeSource}</summary>
            <SafeMarkdown content={result.solutionMarkdown} locale={locale} />
          </details>
          <Alert>{rubricError}</Alert>
          {(result.subjectiveFeedback ?? legacyRubric)?.length ? <MockSubjectiveFeedback feedback={(result.subjectiveFeedback ?? legacyRubric)!} /> : null}
        </section>
      )}
    </div>
  );
}
