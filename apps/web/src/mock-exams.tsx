import { useEffect, useId, useState } from "react";
import { FolderOpen } from "./shell/phosphor-types.js";
import { useApp } from "./context.js";
import { AccessibleModal } from "./accessible-modal.js";
import { Alert, AppLoader, PageHeader } from "./ui.js";
import { SafeMarkdown, parseInlineTokens } from "./safe-markdown.js";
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
  const mockSearchId = useId();
  const mockLangId = useId();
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
  const readinessToggleLabel =
    locale === "vi"
      ? "Dự báo mức sẵn sàng & 3 bước kéo điểm"
      : locale === "zh"
        ? "考试就绪度预测与提分建议"
        : "Exam Readiness Predictor & Lift Plan";

  return (
    <div className="mock-exam-catalog" style={stack}>
      <header className="page-heading mock-focus-header">
        <h1 style={{ margin: 0 }}>{c.title}</h1>
        <button
          type="button"
          className="mock-library-btn"
          onClick={() => go("library")}
        >
          <FolderOpen size={16} weight="bold" aria-hidden="true" />
          <span>{c.librarySource}</span>
        </button>
      </header>
      {sourcePath && (
        <p style={{ overflowWrap: "anywhere", margin: 0 }}>
          {c.source}: {sourcePath}
        </p>
      )}
      <form
        className="focus-toolbar-bar mock-filter-bar"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQ(draftQ.trim());
        }}
      >
        <label className="mock-toolbar-search" htmlFor={mockSearchId}>
          <span className="visually-hidden">{c.search}</span>
          <input
            id={mockSearchId}
            name="mockExamSearch"
            type="search"
            maxLength={160}
            value={draftQ}
            placeholder={
              locale === "vi"
                ? "Tìm đề (IELTS, HSK...)"
                : locale === "zh"
                  ? "搜索题库（IELTS、HSK...）"
                  : "Search tests (IELTS, HSK...)"
            }
            onChange={(event) => setDraftQ(event.target.value)}
          />
        </label>
        <label className="mock-toolbar-lang" htmlFor={mockLangId}>
          <span className="visually-hidden">{c.language}</span>
          <select
            id={mockLangId}
            name="mockExamLanguage"
            aria-label={c.language}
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
        <button type="submit" className="mock-toolbar-submit">
          <AppIcon name="search" size={15} />
          <span>{c.search}</span>
        </button>
        {data && (
          <span className="mock-toolbar-count muted">
            {data.total.toLocaleString(locale)} · {data.sourceCount} {c.source}
          </span>
        )}
      </form>
      {error && (
        <section className="card mock-exam-empty-card" data-testid="mock-exam-empty-card">
          <Alert>{error}</Alert>
          <button type="button" onClick={() => setReload((value) => value + 1)}>
            <AppIcon name="refresh" size={15} />
            <span>{c.retry}</span>
          </button>
        </section>
      )}
      {!data && !error && <AppLoader variant="route" label={c.loading} />}
      {data && data.items.length === 0 && (
        <section className="card mock-exam-empty-card" data-testid="mock-exam-empty-card">
          <p role="status">{c.unavailable}</p>
        </section>
      )}
      {data && data.items.length > 0 && (
        <>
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
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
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
      {history && (
        <details className="focus-secondary-drawer exam-readiness-drawer" data-testid="exam-readiness-drawer">
          <summary className="clean-details-summary focus-secondary-summary">
            <AppIcon name="chevron-right" size={14} className="details-chevron" />
            <span>{readinessToggleLabel}</span>
          </summary>
          <div className="focus-secondary-body">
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
          </div>
        </details>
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
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(() => new Set());
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [incorrectOnly, setIncorrectOnly] = useState(false);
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
  const unansweredCount = items.filter((entry) => !String(state.answers[entry.id] ?? "").trim()).length;
  const isLastItem = items.length === 0 || index >= items.length - 1;
  const handleSubmitClick = () => {
    if (!attempt) return;
    if (attempt.adaptive) {
      void state.advance();
    } else if (unansweredCount > 0) {
      setConfirmSubmitOpen(true);
    } else {
      void state.submit();
    }
  };
  const toggleFlag = (itemId: string) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };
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
                {c.clock}: <output data-testid="mock-server-timer" role="timer" aria-live="off">{time}</output>
              </strong>
              {state.left > 0 && state.left <= 300 && (
                <span
                  data-testid="mock-timer-warning"
                  className="badge"
                  style={{
                    background:
                      state.left <= 60
                        ? "color-mix(in srgb, var(--danger) 18%, transparent)"
                        : "color-mix(in srgb, var(--warning) 18%, transparent)",
                    color: state.left <= 60 ? "var(--danger)" : "var(--warning)",
                  }}
                >
                  {state.left <= 60
                    ? locale === "vi" ? "Còn dưới 1 phút!" : locale === "zh" ? "剩余不足1分钟！" : "Under 1 minute left!"
                    : locale === "vi" ? "Còn dưới 5 phút" : locale === "zh" ? "剩余不足5分钟" : "Under 5 minutes left"}
                </span>
              )}
              <p data-testid="mock-save-status" style={{ margin: 0 }}>{c[state.status]}</p>
              {attempt.adaptive && (
                <p data-testid="mock-adaptive-stage" style={{ margin: 0 }}>
                  {c.stage} {attempt.adaptive.currentStage}/{attempt.adaptive.totalStages} · {attempt.questions.length}/{attempt.adaptive.maximumQuestions} {c.questions}. {c.adaptivePractice}
                </p>
              )}
              {state.stageMoved && <p role="status" style={{ margin: 0 }}>{c.stageMoved}</p>}
            </div>
          </section>
          <AccessibleModal
            open={confirmSubmitOpen}
            label={c.submit}
            onClose={() => setConfirmSubmitOpen(false)}
          >
            <div className="card" data-testid="mock-confirm-submit-modal" style={{ padding: "20px", maxWidth: "420px", display: "grid", gap: "12px" }}>
              <h3 style={{ margin: 0 }}>{c.submit}</h3>
              <p style={{ margin: 0 }}>
                {locale === "vi"
                  ? `Bạn vẫn còn ${unansweredCount} câu chưa trả lời. Vẫn nộp bài ngay?`
                  : locale === "zh"
                    ? `还有 ${unansweredCount} 题未作答，确认现在提交吗？`
                    : `You still have ${unansweredCount} unanswered item(s). Submit anyway?`}
              </p>
              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                <button type="button" onClick={() => setConfirmSubmitOpen(false)}>
                  {locale === "vi" ? "Quay lại làm tiếp" : locale === "zh" ? "继续作答" : "Keep working"}
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    setConfirmSubmitOpen(false);
                    void state.submit();
                  }}
                >
                  {c.submit}
                </button>
              </div>
            </div>
          </AccessibleModal>
          {items.length > 1 && (
            <div
              className="mock-navigator-grid"
              data-testid="mock-question-navigator"
              role="group"
              aria-label={c.questions}
              style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}
            >
              {items.map((entry, idx) => {
                const answered = Boolean(String(state.answers[entry.id] ?? "").trim());
                const flagged = flaggedIds.has(entry.id);
                const isCurrent = idx === index;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`mini-pill ${isCurrent ? "active" : ""}`}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => setIndex(idx)}
                    style={{
                      minWidth: 36,
                      borderColor: flagged ? "var(--warning)" : answered ? "var(--success)" : undefined,
                      fontWeight: isCurrent ? 700 : 500,
                    }}
                  >
                    {idx + 1}{flagged ? "⚑" : ""}
                  </button>
                );
              })}
            </div>
          )}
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <p style={{ margin: 0 }}>
                  {index + 1} / {items.length}
                </p>
                <button
                  type="button"
                  data-testid="mock-flag-btn"
                  className={`mini-pill ${flaggedIds.has(item.id) ? "active" : ""}`}
                  aria-pressed={flaggedIds.has(item.id)}
                  onClick={() => toggleFlag(item.id)}
                >
                  {flaggedIds.has(item.id)
                    ? locale === "vi" ? "⚑ Đã đánh dấu" : locale === "zh" ? "⚑ 已标记" : "⚑ Flagged"
                    : locale === "vi" ? "Đánh dấu xem lại" : locale === "zh" ? "标记复查" : "Flag for review"}
                </button>
              </div>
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
                  {parseInlineTokens(item.prompt)}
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
                        {option.id}. {parseInlineTokens(option.text)}
                      </span>
                    </label>
                  ))
                ) : (
                  <textarea
                    rows={6}
                    maxLength={8000}
                    aria-label={item.prompt.replace(/[*`]/g, "")}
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
            className="mock-attempt-footer-nav"
            aria-label={c.questions}
          >
            <button
              type="button"
              className="mock-nav-prev"
              disabled={index === 0}
              onClick={() => setIndex((value) => value - 1)}
            >
              {c.previous}
            </button>
            <button
              type="button"
              className="mock-nav-draft"
              disabled={state.busy || Boolean(state.conflict)}
              onClick={() => void state.save().catch(() => {})}
            >
              {c.save}
            </button>
            {isLastItem ? (
              <button
                type="button"
                className="primary mock-nav-submit"
                disabled={state.busy || Boolean(state.conflict)}
                onClick={handleSubmitClick}
              >
                {attempt.adaptive ? c.completeStage : c.submit}
              </button>
            ) : (
              <button
                type="button"
                className="mock-nav-next"
                onClick={() => setIndex((value) => value + 1)}
              >
                {c.next}
              </button>
            )}
          </nav>
        </>
      )}
      {attempt && result && (
        <section className="mock-exam-result" style={stack}>
          <section className="card mock-result-summary" style={stack}>
            <h2>{c.answers}</h2>
            <strong>
              {result.score === null
                ? c.noScore
                : `${result.score}% (${result.correct}/${result.total})`}
            </strong>
            <p>
              {result.unassessedTasks} {c.unassessed}
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                onClick={() =>
                  go("mock-exams/" + encodeURIComponent(attempt.form.sourcePath))
                }
              >
                {c.retake}
              </button>
              <button
                type="button"
                data-testid="mock-open-clinic-btn"
                className="primary"
                onClick={() => go("clinic")}
              >
                {locale === "vi" ? "Sửa lỗi trong Trạm Khắc Phục" : locale === "zh" ? "前往错题诊所强化" : "Practice in Mistake Clinic"}
              </button>
              <button
                type="button"
                data-testid="mock-incorrect-only-toggle"
                className={`mini-pill ${incorrectOnly ? "active" : ""}`}
                aria-pressed={incorrectOnly}
                onClick={() => setIncorrectOnly((v) => !v)}
              >
                {locale === "vi" ? "Chỉ hiện câu sai" : locale === "zh" ? "仅看错题" : "Incorrect only"}
              </button>
            </div>
          </section>
          <div className="card mock-questions-sheet" style={stack}>
          {result.questions.filter((q) => !incorrectOnly || q.submittedOption !== q.correctOption).map((question) => (
            <article className="mock-question-item" key={question.id} style={stack}>
              <h3>{parseInlineTokens(question.prompt)}</h3>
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
          </div>
          <details className="card mock-solution-details">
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
