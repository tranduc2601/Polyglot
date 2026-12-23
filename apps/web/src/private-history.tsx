import React, { useState, useMemo } from "react";
import type { Grade, Locale } from "../../../packages/contracts/index.js";
import type { ProductiveWork } from "../../../packages/contracts/productive-work.js";
import { useData } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Empty, Badge, Alert } from "./ui.js";
import { unitCopy } from "./unit-copy.js";
import { FeedbackDetails, MistakeClinicDeck, type MistakeClinicItem } from "./work-feedback.js";
import type { SpeakingFeedback } from "../../../packages/contracts/speaking-feedback.js";
import { checkpointCopy } from "./checkpoint-copy.js";
import { AppIcon } from "./app-icons.js";

const labels = {
  en: {
    attempts: "Graded attempts",
    assessment: "Assessment",
    practiceAttempt: "Practice",
    portfolio: "My writing and speaking notes",
    language: "Learning language",
    all: "All languages",
    state: "Practice status",
    lesson: "Lesson",
    kind: "Practice type",
    open: "Open lesson",
    retry: "Retry",
    empty: "No matching items in these recent records.",
    recent:
      "Each list shows up to 50 recently saved items. Open the lesson to see your text and work on older lesson versions.",
  },
  vi: {
    attempts: "Bài kiểm tra đã chấm",
    assessment: "Bài kiểm tra",
    practiceAttempt: "Bài luyện",
    portfolio: "Bài viết và ghi chú nói của tôi",
    language: "Ngôn ngữ học",
    all: "Tất cả ngôn ngữ",
    state: "Trạng thái luyện tập",
    lesson: "Bài học",
    kind: "Loại luyện tập",
    open: "Mở bài học",
    retry: "Thử lại",
    empty: "Không có mục phù hợp trong các bản ghi gần đây này.",
    recent:
      "Mỗi danh sách hiển thị tối đa 50 mục lưu gần đây. Mở bài học để xem nội dung của mình và bài luyện ở phiên bản bài học cũ.",
  },
  zh: {
    attempts: "已评分测验",
    assessment: "测验",
    practiceAttempt: "练习",
    portfolio: "我的写作与口语笔记",
    language: "学习语言",
    all: "所有语言",
    state: "练习状态",
    lesson: "课时",
    kind: "练习类型",
    open: "打开课时",
    retry: "重试",
    empty: "这些近期记录中暂无匹配项。",
    recent:
      "每个列表显示最多50条最近保存记录。打开课时可查看自己的文字及旧课时版本练习。",
  },
} satisfies Record<Locale, Record<string, string>>;

type AttemptHistory = {
  id: string;
  courseId: string;
  language: string;
  title: Record<string, string>;
  lessonVersion: number;
  mode: string;
  result: Grade;
  createdAt: string;
  scope?: "course-checkpoint";
};
type WorkSummary = Omit<ProductiveWork, "text" | "checks">;

export function PrivateHistoryPage() {
  const { user } = useApp();
  return <AccountHistory key={user.id} />;
}

function AccountHistory() {
  const { t, locale, revision, go, user } = useApp();
  const [language, setLanguage] = useState("");
  const [retry, setRetry] = useState(0);
  const attempts = useData<AttemptHistory[]>(user ? "/history" : "", revision + retry);
  const work = useData<WorkSummary[]>(user ? "/work/history" : "", revision + retry);
  const speaking = useData<SpeakingFeedback[]>(
    user ? "/tutor/speaking/history" : "",
    revision + retry,
  );
  const copy = labels[locale],
    practice = unitCopy(locale);
  const visibleAttempts = (Array.isArray(attempts.data) ? attempts.data : []).filter(
    (item) => !language || item.language === language,
  );
  const visibleWork = (Array.isArray(work.data) ? work.data : []).filter(
    (item) => !language || item.language === language,
  );
  const visibleSpeaking = (Array.isArray(speaking.data) ? speaking.data : []).filter(
    (item) => !language || item.language === language,
  );

  
  const handleRetrySentence = (sentence: string, lessonId?: string) => {
    if (lessonId) {
      go(`lesson/${encodeURIComponent(lessonId)}?retry=${encodeURIComponent(sentence)}`);
    } else {
      void navigator.clipboard?.writeText(sentence).catch(() => {});
    }
  };

  const recordedMistakes = useMemo<MistakeClinicItem[]>(() => {
    if (!visibleWork) return [];
    const list: MistakeClinicItem[] = [];
    for (const w of visibleWork) {
      if (w.feedback?.issues && w.feedback.issues.length > 0) {
        for (const iss of w.feedback.issues) {
          list.push({
            ...iss,
            lessonId: w.lessonId,
            lessonTitle: text(w.title, locale),
            language: w.language,
            date: w.updatedAt,
          });
        }
      }
    }
    return list;
  }, [visibleWork, locale]);

  return (
    <div className="private-history-container">
      <PageHeader title={t("history")}>
        <button type="button" onClick={() => go("clinic")}>
          {locale === "vi" ? "Mở Trạm khắc phục lỗi sai" : locale === "zh" ? "打开错题诊所" : "Open Mistake Clinic"}
        </button>
      </PageHeader>

      {/* Language Filter Segmented Pills */}
      <div className="history-filter-bar">
        <div className="segmented-history-pills" role="tablist" aria-label={copy.language}>
          <button
            type="button"
            role="tab"
            aria-selected={language === ""}
            className={`history-pill-btn ${language === "" ? "active" : ""}`}
            onClick={() => setLanguage("")}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <AppIcon name="globe" size={15} />
              {copy.all}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={language === "en"}
            className={`history-pill-btn ${language === "en" ? "active" : ""}`}
            onClick={() => setLanguage("en")}
          >
            <span>English</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={language === "zh"}
            className={`history-pill-btn ${language === "zh" ? "active" : ""}`}
            onClick={() => setLanguage("zh")}
          >
            <span>中文</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={language === "vi"}
            className={`history-pill-btn ${language === "vi" ? "active" : ""}`}
            onClick={() => setLanguage("vi")}
          >
            <span>Tiếng Việt</span>
          </button>
        </div>

        {/* Hidden fallback select for assistive tech & existing automated checks */}
        <label className="history-select-fallback">
          <span className="sr-only">{copy.language}</span>
          <select
            tabIndex={-1}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <option value="">{copy.all}</option>
            <option value="en">English</option>
            <option value="zh">中文</option>
            <option value="vi">Tiếng Việt</option>
          </select>
        </label>
      </div>

      {(attempts.data?.length === 50 || work.data?.length === 50 || speaking.data?.length === 50) && (
        <Alert>{copy.recent}</Alert>
      )}

      {/* Sổ Tay Lỗi Sai & Kho Mẹo Nhớ Chữ (Mistake Clinic & Mnemonic Deck - Câu 2) */}
      <section
        className="history-card-section mistake-clinic-section"
        aria-labelledby="history-error-clinic-title"
        data-testid="history-error-clinic"
      >
        <div className="history-section-header">
          <div className="history-header-title">
            <span className="section-icon">
              <AppIcon name="stethoscope" tone="cyan" size={20} />
            </span>
            <h2 id="history-error-clinic-title">
              {locale === "vi"
                ? "Trạm Khắc Phục Lỗi Sai & Mẹo Ghi Nhớ (Error Clinic)"
                : locale === "zh"
                  ? "错题诊所与字形助记 (Error Clinic)"
                  : "Mistake Clinic & Mnemonic Hub"}
            </h2>
          </div>
          <span className="history-count-badge">
            {recordedMistakes.length}{" "}
            {locale === "vi"
              ? "lỗi đã ghi nhận"
              : locale === "zh"
                ? "个已记录错题"
                : "recorded issues"}
          </span>
        </div>

        {recordedMistakes.length > 0 ? (
          <MistakeClinicDeck
            issues={recordedMistakes}
            explanation={locale}
            onOpenLesson={(lessonId) => go(`lesson/${encodeURIComponent(lessonId)}`)}
            onRetrySentence={(sentence) => {
              const matched = recordedMistakes.find((m) => m.replacement === sentence || m.evidence === sentence);
              handleRetrySentence(sentence, matched?.lessonId);
            }}
          />
        ) : (
          <div className="clinic-empty-card">
            <span className="clinic-empty-icon"><AppIcon name="check-circle" tone="emerald" size={20} /></span>
            <p className="clinic-empty-text">
              {locale === "vi"
                ? "Tuyệt vời! Không ghi nhận lỗi sai tồn đọng trong các bài nộp gần đây."
                : locale === "zh"
                  ? "太棒了！近期作答记录中未发现遗留错误。"
                  : "Great job! No unresolved mistakes found in your recent submissions."}
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="primary" onClick={() => go("courses")}>{t("courses")}</button>
              <button type="button" onClick={() => go("home")}>{t("home")}</button>
            </div>
          </div>
        )}
      </section>

      {/* Section 1: Graded Attempts (Bài kiểm tra đã chấm) */}
      <section className="history-card-section" aria-labelledby="attempt-history-title">
        <div className="history-section-header">
          <div className="history-header-title">
            <span className="section-icon">
              <AppIcon name="pencil" tone="cyan" size={20} />
            </span>
            <h2 id="attempt-history-title">{copy.attempts}</h2>
          </div>
          {visibleAttempts && (
            <span className="history-count-badge">{visibleAttempts.length} / 50</span>
          )}
        </div>
        <LoadState {...attempts} />
        {attempts.error && (
          <button className="history-retry-btn" onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleAttempts?.length ? (
          <div className="table-wrap history-table-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>{copy.assessment}</th>
                  <th>{t("score")}</th>
                  <th>{t("serverTime")}</th>
                  <th>{locale === "vi" ? "Thao tác" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {visibleAttempts.map((item) => (
                  <tr key={item.id} className="history-row">
                    <td>
                      <div className="history-item-meta">
                        <Badge className={`lang-badge-${item.language}`}>
                          {item.language.toUpperCase()}
                        </Badge>
                        <strong className="history-item-title">
                          {text(item.title, locale)}
                        </strong>
                        <span className="history-mode-pill">
                          {item.scope === "course-checkpoint"
                            ? checkpointCopy(locale).title
                            : item.mode === "placement"
                              ? t("placement")
                              : item.mode === "exam"
                                ? t("exam")
                                : copy.practiceAttempt}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="history-score-cell">
                        <span
                          className={`history-score-pill ${
                            item.result.score >= 80
                              ? "score-high"
                              : item.result.score >= 50
                                ? "score-mid"
                                : "score-low"
                          }`}
                        >
                          <span className="score-status-dot" aria-hidden="true" />
                          {item.result.score}%
                        </span>
                        {item.result.integrity && (
                          <small className="history-integrity">
                            {locale === "vi" ? "Chuyển tab" : locale === "zh" ? "切换标签页" : "Tab switches"}:{" "}
                            {item.result.integrity.tabSwitchCount} / 3
                          </small>
                        )}
                        {item.result.outcome === "tab-switch-limit" && (
                          <small className="outcome-alert">
                            {locale === "vi" ? "Dừng do chuyển tab" : locale === "zh" ? "切换标签页超限" : "Tab limit reached"}
                          </small>
                        )}
                        {item.result.outcome === "abandoned" && (
                          <small className="outcome-alert">
                            {locale === "vi" ? "Rời bài giữa chừng" : locale === "zh" ? "中途离开" : "Left before finishing"}
                          </small>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="history-time-text">
                        {new Date(item.createdAt).toLocaleString(locale)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="history-action-btn"
                        onClick={() => {
                          if (item.scope === "course-checkpoint") {
                            go(`checkpoint/${item.courseId}`);
                          } else {
                            go(`courses/${encodeURIComponent(item.courseId)}`);
                          }
                        }}
                        title={locale === "vi" ? "Mở lại bài / Làm lại" : locale === "zh" ? "重新打开 / 重练" : "Open / Retake"}
                        aria-label={locale === "vi" ? "Mở lại bài / Làm lại" : locale === "zh" ? "重新打开 / 重练" : "Open / Retake"}
                      >
                        <AppIcon name="rotate-ccw" size={14} tone="cyan" />
                        <span>{item.scope === "course-checkpoint" ? checkpointCopy(locale).result : (locale === "vi" ? "Làm lại" : locale === "zh" ? "重练" : "Retake")}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !attempts.loading && !attempts.error && (
            <div style={{ display: "grid", gap: "8px" }}>
              <Empty>{copy.empty}</Empty>
              <div>
                <button type="button" className="primary" onClick={() => go("courses")}>
                  {t("courses")}
                </button>
              </div>
            </div>
          )
        )}
      </section>

      {/* Section 2: Productive Writing Portfolio */}
      <section className="history-card-section" aria-labelledby="work-history-title">
        <div className="history-section-header">
          <div className="history-header-title">
            <span className="section-icon">
              <AppIcon name="pen" tone="rose" size={20} />
            </span>
            <h2 id="work-history-title">{copy.portfolio}</h2>
          </div>
          {visibleWork && (
            <span className="history-count-badge">{visibleWork.length} / 50</span>
          )}
        </div>
        <LoadState {...work} />
        {work.error && (
          <button className="history-retry-btn" onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleWork?.length ? (
          <div className="table-wrap history-table-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>{copy.lesson}</th>
                  <th>{copy.kind}</th>
                  <th>{copy.state}</th>
                  <th>{practice.revision}</th>
                  <th>{t("serverTime")}</th>
                  <th>{copy.open}</th>
                </tr>
              </thead>
              <tbody>
                {visibleWork.map((item) => (
                  <tr key={item.id} className="history-row">
                    <td>
                      <div className="history-item-meta">
                        <Badge className={`lang-badge-${item.language}`}>
                          {item.language.toUpperCase()}
                        </Badge>
                        <strong className="history-item-title">
                          {text(item.title, locale)}
                        </strong>
                      </div>
                    </td>
                    <td>
                      <span className="kind-pill">
                        {item.kind === "writing"
                          ? practice.writing
                          : practice.speakingDraft}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-pill status-${item.status}`}
                      >
                        {item.status === "self-reviewed"
                          ? practice.reviewed
                          : item.status === "submitted"
                            ? practice.submitted
                            : practice.saved}
                      </span>
                      {item.feedback && (
                        <details className="history-feedback-details">
                          <summary>
                            {labels[locale].open} · {practice.revision}{" "}
                            {item.feedback.inputRevision}
                          </summary>
                          <FeedbackDetails
                            feedback={item.feedback}
                            explanation={locale}
                            onOpenLesson={(lessonId) => go(`lesson/${encodeURIComponent(lessonId)}`)}
                            onRetrySentence={(sentence) => handleRetrySentence(sentence, item.lessonId)}
                          />
                        </details>
                      )}
                    </td>
                    <td>
                      <span className="revision-badge">v{item.revision}</span>
                    </td>
                    <td>
                      <span className="history-time-text">
                        {new Date(item.updatedAt).toLocaleString(locale)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="history-action-btn primary"
                        onClick={() =>
                          go(`lesson/${encodeURIComponent(item.lessonId)}`)
                        }
                        title={locale === "vi" ? "Mở lại bài / Làm lại" : copy.open}
                        aria-label={locale === "vi" ? "Mở lại bài / Làm lại" : copy.open}
                      >
                        <AppIcon name="external-link" size={14} tone="cyan" />
                        <span>{locale === "vi" ? "Mở bài" : copy.open}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !work.loading && !work.error && (
            <div style={{ display: "grid", gap: "8px" }}>
              <Empty>{copy.empty}</Empty>
              <div>
                <button type="button" onClick={() => go("courses")}>
                  {t("courses")}
                </button>
              </div>
            </div>
          )
        )}
      </section>

      {/* Section 3: Speaking Practice Records */}
      <section className="history-card-section" aria-label={practice.speaking}>
        <div className="history-section-header">
          <div className="history-header-title">
            <span className="section-icon">
              <AppIcon name="mic" tone="rose" size={20} />
            </span>
            <h2>{practice.speaking}</h2>
          </div>
          {visibleSpeaking && (
            <span className="history-count-badge">{visibleSpeaking.length} / 50</span>
          )}
        </div>
        <LoadState {...speaking} />
        {speaking.error && (
          <button className="history-retry-btn" onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleSpeaking?.length ? (
          <div className="speaking-history-cards-grid">
            {visibleSpeaking.map((item) => (
              <article className="card speaking-history-card" key={item.requestId}>
                <div className="card-top-row">
                  <Badge className={`lang-badge-${item.language}`}>
                    {item.language.toUpperCase()}
                  </Badge>
                  <time dateTime={item.createdAt} className="history-time-text">
                    {new Date(item.createdAt).toLocaleString(locale)}
                  </time>
                </div>
                <p className="target-text speaking-history-transcript">
                  {item.transcript}
                </p>
                <details className="speaking-criteria-details">
                  <summary>{practice.criteria}</summary>
                  <FeedbackDetails
                    feedback={item.feedback}
                    explanation={locale}
                  />
                </details>
                <button
                  type="button"
                  className="history-action-btn primary"
                  onClick={() => go(`lesson/${item.lessonId}`)}
                >
                  {locale === "vi"
                    ? `Mở lại bài · ${t("version")} ${item.lessonVersion}`
                    : `${copy.open} · ${t("version")} ${item.lessonVersion}`}
                </button>
              </article>
            ))}
          </div>
        ) : (
          !speaking.loading && !speaking.error && (
            <div style={{ display: "grid", gap: "8px" }}>
              <Empty>{copy.empty}</Empty>
              <div>
                <button type="button" onClick={() => go("practice")}>
                  {t("practice")}
                </button>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}
