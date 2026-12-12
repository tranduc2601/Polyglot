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
import type { ExamMockResultObservation } from "../../../packages/contracts/exam-readiness.js";
import { ExamReadinessPanel } from "./exam-readiness-panel.js";
import { AppIcon } from "./app-icons.js";

const stack = {
  display: "grid",
  gap: 16,
  minWidth: 0,
  overflowWrap: "anywhere",
} as const;
const MOCK_SKILL_FOCUS: Record<string, readonly [string, string, string, string]> = {
  en: ["Reading & Lexis", "Academic Analysis", "Synthesis & Inference", "Applied Comprehension"],
  vi: ["Đọc hiểu & Từ vựng", "Phân tích học thuật", "Tổng hợp & Suy luận", "Đọc hiểu ứng dụng"],
  zh: ["阅读与词汇", "学术分析", "综合推理", "深度理解"],
};

function topicFromMockSource(sourcePath?: string): string {
  if (!sourcePath) return "";
  const stem = sourcePath
    .replaceAll("\\", "/")
    .split("/")
    .pop()
    ?.replace(/\.md$/i, "")
    .replace(/^testbank-/i, "")
    .replace(/-\d+-tests$/i, "")
    .replace(/-(?:suite|set)(?:-\d+q)?$/i, "")
    .replace(/-\d+q$/i, "")
    .trim();
  if (!stem) return "";
  return stem
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => {
      if (
        /^(?:ai|llm|c2|c1|b2|b1|a2|a1|hsk\d*|vstep\d*|ielts|cdw|sot|qahe|qed|adbs|dvs|qaoa|aqc|1t|mzm|fqah|eot|gabi|petm|cpe)$/i.test(
          word,
        )
      ) {
        return word.toUpperCase();
      }
      if (/^tas2$/i.test(word)) return "TaS2";
      if (/^nbse3$/i.test(word)) return "NbSe3";
      if (/^ruo2$/i.test(word)) return "RuO2";
      if (/^gral$/i.test(word)) return "GrAl";
      if (/^gan$/i.test(word)) return "GaN";
      if (/^mnbi2te4$/i.test(word)) return "MnBi2Te4";
      if (/^bi2o2se$/i.test(word)) return "Bi2O2Se";
      if (/^csv3sb5$/i.test(word)) return "CsV3Sb5";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function extractGenericExamNumber(title: string): { numStr: string; examLabel?: string } | null {
  const patterns: [RegExp, (m: RegExpMatchArray) => { numStr: string; examLabel?: string }][] = [
    [
      /^ĐỀ THI SỐ\s*(\d+)(?:\s*\/\s*STANDARDIZED ASSESSMENT PRACTICE TEST\s*\d+)?$/i,
      (m) => ({ numStr: m[1]! }),
    ],
    [
      /^BÀI THI CHUẨN HÓA(?:\s*SỐ)?\s*(\d+)(?:\s*\/\s*\d+)?(?:\s*\((?:STANDARDIZED\s+)?EXAM[- ]?\d+\))?(?:\s*\|\s*MÃ ĐỀ:\s*TEST-([A-Z0-9]+)-\d+)?$/i,
      (m) => ({ numStr: m[1]!, examLabel: m[2] ? m[2].toUpperCase() : undefined }),
    ],
    [
      /^Standardized Trilingual Examination\s*(\d+)\s*(?:\/\s*\d+)?$/i,
      (m) => ({ numStr: m[1]! }),
    ],
    [
      /^CAMBRIDGE ENGLISH\s*(C\d)\s*PROFICIENCY\s*\(CPE\)\s*STANDARDIZED EXAMINATION\s*(\d+)$/i,
      (m) => ({ numStr: m[2]!, examLabel: `${m[1]!.toUpperCase()} CPE` }),
    ],
    [
      /^EXAMINATION\s*(\d+):\s*CAMBRIDGE\s*(C\d)\s*PROFICIENCY\s*\(CPE\)\s*-\s*ADVANCED\s+(?:SCHOLARLY|ACADEMIC)\s+(?:ASSESSMENT|EVALUATION)$/i,
      (m) => ({ numStr: m[1]!, examLabel: `${m[2]!.toUpperCase()} CPE` }),
    ],
    [
      /^BÀI THI CHUẨN HÓA SỐ\s*(\d+):\s*CAMBRIDGE\s*(C\d)\s*PROFICIENCY\s*\(CPE\)\s*SPECIALIZED EXAMINATION$/i,
      (m) => ({ numStr: m[1]!, examLabel: `${m[2]!.toUpperCase()} CPE` }),
    ],
    [
      /^TEST\s*(\d+)\s*\((C\d\s*PROFICIENCY|VSTEP\s*BẬC\s*\d+|HSK\s*[\d.]+\s*(?:LEVEL|等级)\s*[\d-]+)\s*-\s*[^)]+\)$/i,
      (m) => ({ numStr: m[1]!, examLabel: m[2]!.replace(/\s+/g, " ").toUpperCase() }),
    ],
    [
      /^(?:BÀI THI\s*(\d+):\s*(?:ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ BẬC \d+|VSTEP BẬC \d+)|ĐỀ THI SỐ\s*(\d+):\s*KHẢO THÍ CHUẨN HÓA TIẾNG VIỆT HỌC THUẬT VSTEP BẬC \d+|(?:KỲ THI ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ|BỘ ĐỀ THI ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ TIẾNG VIỆT|KỲ THI CHUẨN HÓA TIẾNG VIỆT HỌC THUẬT).*?(?:ĐỀ SỐ|ĐỀ THI SỐ|CHUẨN HÓA)\s*(\d+)).*$/i,
      (m) => ({ numStr: (m[1] || m[2] || m[3])!, examLabel: "VSTEP" }),
    ],
    [
      /^EXAMINATION\s*(\d+):\s*HSK\s*([\d–-]+)\s*\([^)]+\)\s*-\s*高级学术与专业汉语评估$/i,
      (m) => ({ numStr: m[1]!, examLabel: `HSK ${m[2]}` }),
    ],
    [
      /^BÀI THI CHUẨN HÓA SỐ\s*(\d+):\s*HSK\s*([\d–-]+)\s+高等学术全真模拟考试.*$/i,
      (m) => ({ numStr: m[1]!, examLabel: `HSK ${m[2]}` }),
    ],
    [
      /^(?:汉语水平考试.*?第\s*(\d+)\s*套|第\s*(\d+)\s*套试卷：HSK.*?模拟试卷|汉语水平考试.*?模拟试卷\s*(\d+)|试卷\s*(\d+)：新汉语水平考试.*?)$/i,
      (m) => ({ numStr: (m[1] || m[2] || m[3] || m[4])!, examLabel: "HSK" }),
    ],
  ];
  for (const [re, extract] of patterns) {
    const m = title.trim().match(re);
    if (m) return extract(m);
  }
  return null;
}

export function localizeMockTitle(
  title: string,
  locale: string,
  sourcePath?: string,
  id?: string,
): string {
  const topic = topicFromMockSource(sourcePath);
  const generic = extractGenericExamNumber(title);
  if (generic) {
    const numStr = generic.numStr;
    const numVal = Math.max(1, Number.parseInt(numStr, 10) || 1);
    const focuses = MOCK_SKILL_FOCUS[locale] ?? MOCK_SKILL_FOCUS.en!;
    const focus = focuses[(numVal - 1) % focuses.length]!;
    const prefix =
      locale === "zh"
        ? `模拟试卷 #${numStr}`
        : locale === "vi"
          ? `Đề thi #${numStr}`
          : `Mock Test #${numStr}`;
    const track = generic.examLabel ? `[${generic.examLabel}] ` : "";
    const detail = topic ? `${track}${topic} · ${focus}` : `${track}${focus}`;
    return `${prefix} — ${detail}`;
  }

  const genericDeThi = title.match(
    /^ĐỀ THI SỐ\s*(\d+)(?:\s*\/\s*STANDARDIZED ASSESSMENT PRACTICE TEST\s*\d+)?(.*)$/i,
  );
  const genericBaiThi = title.match(
    /^BÀI THI CHUẨN HÓA(?:\s*SỐ)?\s*(\d+)\s*(?:\((?:STANDARDIZED\s+)?EXAM[- ]?\d+\))?(.*)$/i,
  );
  const match = genericDeThi ?? genericBaiThi;

  if (match) {
    const numStr = match[1]!;
    const suffix = (match[2] ?? "").replace(/^[\s:/-]+/, "").trim();
    const numVal = Math.max(1, Number.parseInt(numStr, 10) || 1);
    const focuses = MOCK_SKILL_FOCUS[locale] ?? MOCK_SKILL_FOCUS.en!;
    const focus = focuses[(numVal - 1) % focuses.length]!;
    const prefix =
      locale === "zh"
        ? `模拟试卷 #${numStr}`
        : locale === "vi"
          ? `Đề thi #${numStr}`
          : `Mock Test #${numStr}`;
    const detail = suffix || (topic ? `${topic} · ${focus}` : focus);
    return `${prefix} — ${detail}`;
  }

  if (locale !== "vi") {
    const numPrefix = title.match(/^Standardized Exam\s*(\d+)\s*:\s*(.+)$/i);
    if (numPrefix) {
      const prefix =
        locale === "zh" ? `标准模拟 #${numPrefix[1]}` : `Mock #${numPrefix[1]}`;
      return `${prefix}: ${numPrefix[2]!.trim()}`;
    }
  }
  if (!title.trim() && topic) {
    const tail = id ? ` (${id.slice(-4).toUpperCase()})` : "";
    return `${topic}${tail}`;
  }
  return title;
}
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
        <button onClick={() => go("library")} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <AppIcon name="book-open" tone="sapphire" size={15} />
          <span>{c.librarySource}</span>
        </button>
      </PageHeader>
      {sourcePath && (
        <p style={{ overflowWrap: "anywhere" }}>
          {c.source}: {sourcePath}
        </p>
      )}
      <form
        className="card mock-filter-bar"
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
            placeholder={
              locale === "vi"
                ? "Ví dụ: IELTS Reading, HSK 5..."
                : locale === "zh"
                  ? "搜索题库，如 IELTS、HSK 5..."
                  : "e.g. IELTS Reading, HSK 5..."
            }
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
        <button type="submit">
          <AppIcon name="search" size={15} />
          <span>{c.search}</span>
        </button>
      </form>
      <Alert>{error}</Alert>
      {history && (
        <ExamReadinessPanel
          locale={locale}
          mockResults={history.items
            .filter((item) => item.result && typeof item.result.score === "number")
            .map(
              (item): ExamMockResultObservation => ({
                skill: "reading",
                scorePercent: item.result!.score!,
                completedAt: item.expiresAt,
                topic: item.form.sourcePath,
              }),
            )}
        />
      )}
      {error && (
        <button onClick={() => setReload((value) => value + 1)}>
          <AppIcon name="refresh" size={15} />
          <span>{c.retry}</span>
        </button>
      )}
      {!data && !error && <p role="status">{c.loading}</p>}
      {data && (
        <>
          <p className="icon-chip" style={{ width: "fit-content" }}>
            <AppIcon name="layers" tone="sapphire" size={14} />
            <span>
              {data.total.toLocaleString(locale)} · {data.sourceCount} {c.source}
            </span>
          </p>
          <div className="mock-catalog-grid">
            {data.items.map((form) => (
              <article
                className="card mock-exam-card"
                key={form.id}
                style={stack}
              >
                <h2 style={{ overflowWrap: "anywhere" }}>{localizeMockTitle(form.title, locale, form.sourcePath, form.id)}</h2>
                <div className="mock-exam-meta-chips">
                  <span className="icon-chip">
                    <AppIcon name="globe" tone="sapphire" size={13} />
                    <span>{form.language.toUpperCase()} · {form.level}</span>
                  </span>
                  <span className="icon-chip">
                    <AppIcon name="clock" tone="rose" size={13} />
                    <span>{Math.ceil(form.durationSeconds / 60)} {c.minutes}</span>
                  </span>
                  <span className="icon-chip">
                    <AppIcon name="book-open" tone="emerald" size={13} />
                    <span>
                      {form.questionCount} {c.questions} · {form.subjectiveTaskCount} {form.subjectiveTaskCount === 1 ? c.unassessedSingular : c.unassessed}
                    </span>
                  </span>
                </div>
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
                    <AppIcon name="target" size={16} />
                    <span>{c.begin}</span>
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
              <strong>{localizeMockTitle(item.form.title, locale, item.form.sourcePath, item.form.id)}</strong>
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
    const active = Boolean(attempt && !result);
    setExamMode?.(
      active,
      active && attempt ? { attemptId: attempt.id, attemptKind: "mock" } : undefined,
    );
    return () => setExamMode?.(false);
  }, [Boolean(attempt && !result), attempt?.id, setExamMode]);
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
        title={attempt?.form.title ? localizeMockTitle(attempt.form.title, locale, attempt.form.sourcePath, attempt.form.id) : c.title}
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
          <section className="card mock-attempt-toolbar">
            <div className="mock-attempt-meta">
              <strong>
                {c.clock}: <output data-testid="mock-server-timer">{time}</output>
              </strong>
              <p data-testid="mock-save-status" style={{ margin: 0 }}>{c[state.status]}</p>
              {attempt.adaptive && (
                <p data-testid="mock-adaptive-stage" style={{ margin: 0 }}>
                  {c.stage} {attempt.adaptive.currentStage}/{attempt.adaptive.totalStages} · {attempt.questions.length}/{attempt.adaptive.maximumQuestions} {c.questions}. {c.adaptivePractice}
                </p>
              )}
              {state.stageMoved && <p role="status" style={{ margin: 0 }}>{c.stageMoved}</p>}
            </div>
            <div className="mock-attempt-actions">
              <button
                type="button"
                disabled={state.busy || Boolean(state.conflict)}
                onClick={() => void state.save().catch(() => {})}
              >
                {c.save}
              </button>
              <button
                type="button"
                className="primary"
                disabled={state.busy || Boolean(state.conflict)}
                onClick={() => void (attempt.adaptive ? state.advance() : state.submit())}
              >
                {attempt.adaptive ? c.completeStage : c.submit}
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
