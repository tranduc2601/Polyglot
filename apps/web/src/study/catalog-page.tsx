import React, { useEffect, useId, useState } from "react";
import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/dist/icons/MagnifyingGlass";
import type { LessonSearchResponse } from "../../../../packages/contracts/multilingual-search.js";
import type {
  Course,
  Enrollment,
} from "../../../../packages/contracts/index.js";
import {
  searchLessons,
  useData,
  type DisplayError,
} from "../api.js";
import { useApp } from "../context.js";
import { text } from "../i18n.js";
import { PageHeader, LoadState, Badge, Alert } from "../ui.js";
import { WayfindingDashboard } from "../wayfinding-dashboard.js";
import { CourseProgress } from "../course-progress.js";
import { learnerCopy } from "../learner-copy.js";
import { AppIcon } from "../app-icons.js";
import {
  countCompletedZeroStartLessons,
  unlockAllFeaturesLabel,
} from "../onboarding-state.js";
import {
  courseLevelRank,
  formatCourseLevelLabel,
  formatMasteryStepTitle,
} from "./shared.js";

export function Catalog() {
  const lessonSearchId = useId();
  const {
    t,
    locale,
    go,
    user,
    isGuest,
    revision,
    activeCourseLanguage,
    setActiveCourseLanguage,
    beginnerDisclosureActive,
    changeOnboardingMode,
    setCompletedZeroStartLessons,
  } = useApp();
  const state = useData<Course[]>("/courses");
  const enrolled = useData<Enrollment[]>(!isGuest && user ? "/enrollments" : "", revision);

  useEffect(() => {
    if (enrolled.data) {
      setCompletedZeroStartLessons?.(
        countCompletedZeroStartLessons(enrolled.data),
      );
    }
  }, [enrolled.data, setCompletedZeroStartLessons]);
  const c = learnerCopy(locale);
  const [language, setLanguage] = useState(() => {
    if (
      activeCourseLanguage === "en" ||
      activeCourseLanguage === "zh" ||
      activeCourseLanguage === "vi"
    ) {
      return activeCourseLanguage;
    }
    try {
      return localStorage.getItem(`polyglot.catalog.${user.id}`) ?? "en";
    } catch {
      return "en";
    }
  });
  const [lessonQuery, setLessonQuery] = useState("");
  const [lessonSearchResult, setLessonSearchResult] =
    useState<LessonSearchResponse | null>(null);
  const [searchingLessons, setSearchingLessons] = useState(false);
  const [lessonSearchError, setLessonSearchError] = useState<DisplayError>("");

  useEffect(() => {
    if (activeCourseLanguage && activeCourseLanguage !== language) {
      setLanguage(activeCourseLanguage);
    }
  }, [activeCourseLanguage]);

  useEffect(() => {
    const trimmed = lessonQuery.trim();
    if (!trimmed) {
      setLessonSearchResult(null);
      setSearchingLessons(false);
      setLessonSearchError("");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearchingLessons(true);
      setLessonSearchError("");
      searchLessons(trimmed, undefined, 12, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) setLessonSearchResult(res);
        })
        .catch((err) => {
          if (!controller.signal.aborted) {
            setLessonSearchResult(null);
            setLessonSearchError(err instanceof Error ? err : new Error("Search failed"));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchingLessons(false);
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [lessonQuery]);

  const languages = [
    ...new Set(state.data?.map((course) => course.language) ?? []),
  ];
  const selected = languages.includes(language) ? language : languages[0];
  const searchPlaceholder =
    locale === "vi"
      ? "Tìm bài (VI/EN/中文)"
      : locale === "zh"
        ? "搜索课程（中/英/越）"
        : "Search (VI/EN/中文)";
  const studyHitLabel =
    locale === "vi" ? "Học ngay" : locale === "zh" ? "开始学习" : "Study";

  const pathToggleLabel =
    locale === "vi"
      ? "Lộ trình & Gợi ý học"
      : locale === "zh"
        ? "学习路径与推荐"
        : "Learning Path & Guide";

  return (
    <div className="catalog-page-shell">
      <PageHeader title={t("courses")} />
      <LoadState {...state} />
      <section className="focus-toolbar-bar catalog-focus-toolbar" data-testid="catalog-focus-toolbar">
        <div className="lesson-search-input-row catalog-toolbar-search" data-testid="lesson-search-panel">
          <label htmlFor={lessonSearchId} className="visually-hidden">
            {searchPlaceholder}
          </label>
          <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
          <input
            id={lessonSearchId}
            name="lessonSearch"
            type="search"
            value={lessonQuery}
            onChange={(e) => setLessonQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            data-testid="lesson-search-input"
          />
          {searchingLessons && <span className="muted">{t("loading")}</span>}
        </div>
        <div
          className="course-language-picker catalog-toolbar-langs"
          role="group"
          aria-label={c.language}
        >
          {languages.map((code) => (
            <button
              key={code}
              type="button"
              className={selected === code ? "active" : undefined}
              aria-pressed={selected === code}
              onClick={() => {
                setLanguage(code);
                setActiveCourseLanguage?.(code);
                try {
                  localStorage.setItem(`polyglot.catalog.${user.id}`, code);
                } catch {}
              }}
            >
              {code === "en" ? c.en : code === "zh" ? c.zh : code === "vi" ? c.vi : code.toUpperCase()}
            </button>
          ))}
        </div>
      </section>
      <Alert>{lessonSearchError}</Alert>
      {lessonQuery.trim() && lessonSearchResult && (
        <div className="lesson-search-output">
          {lessonSearchResult.items.length > 0 ? (
            <div className="lesson-search-results">
              {lessonSearchResult.items.map((hit) => {
                const isEnrolled = Boolean(
                  (Array.isArray(enrolled.data) ? enrolled.data : []).some((e) => e.courseId === hit.courseId),
                );
                return (
                  <button
                    key={hit.lessonId}
                    type="button"
                    className="lesson-search-hit"
                    onClick={() =>
                      go(isEnrolled ? `lesson/${hit.lessonId}` : `courses/${hit.courseId}`)
                    }
                  >
                    <div className="lesson-search-hit-head">
                      <Badge>{hit.courseLanguage.toUpperCase()}</Badge>
                      <Badge>{hit.courseLevel}</Badge>
                      <span className="lesson-search-hit-cta">{studyHitLabel}</span>
                    </div>
                    <strong>{text(hit.title, locale)}</strong>
                    <span className="lesson-search-hit-meta">
                      {text(hit.courseTitle, locale)} · {hit.minutes}m
                    </span>
                    {hit.snippet && <span className="muted">{hit.snippet}</span>}
                  </button>
                );
              })}
            </div>
          ) : lessonSearchResult.fallbackSuggestions.length > 0 ? (
            <div>
              <p className="muted">
                {locale === "vi"
                  ? "Bài học gợi ý"
                  : locale === "zh"
                    ? "推荐课程"
                    : "Suggested lessons"}
              </p>
              <div className="lesson-search-results">
                {lessonSearchResult.fallbackSuggestions.map((hit) => {
                  const isEnrolled = Boolean(
                    (Array.isArray(enrolled.data) ? enrolled.data : []).some((e) => e.courseId === hit.courseId),
                  );
                  return (
                    <button
                      key={hit.lessonId}
                      type="button"
                      className="lesson-search-hit"
                      onClick={() =>
                        go(isEnrolled ? `lesson/${hit.lessonId}` : `courses/${hit.courseId}`)
                      }
                    >
                      <div className="lesson-search-hit-head">
                        <Badge>{hit.courseLanguage.toUpperCase()}</Badge>
                        <Badge>{hit.courseLevel}</Badge>
                        <span className="lesson-search-hit-cta">{studyHitLabel}</span>
                      </div>
                      <strong>{text(hit.title, locale)}</strong>
                      <span className="lesson-search-hit-meta">
                        {text(hit.courseTitle, locale)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="muted">
              {locale === "vi"
                ? "Không tìm thấy bài học phù hợp."
                : locale === "zh"
                  ? "未找到匹配的课程。"
                  : "No matching lessons found."}
            </p>
          )}
        </div>
      )}
      <div className="course-grid">
        {(state.data ?? [])
          .filter((course) => course.language === selected)
          .slice()
          .sort((a, b) => courseLevelRank(a.level) - courseLevelRank(b.level))
          .map((course) => {
            const matchedEnrollment = Array.isArray(enrolled.data)
              ? enrolled.data.find((e) => e.courseId === course.id)
              : undefined;
            const ctaText = matchedEnrollment
              ? locale === "vi"
                ? "Tiếp tục học"
                : locale === "zh"
                  ? "继续学习"
                  : "Continue course"
              : locale === "vi"
                ? "Mở khóa học"
                : locale === "zh"
                  ? "开始学习"
                  : "Open course";
            return (
              <button
                className="card course-card"
                data-liquid-glass="card"
                aria-label={text(course.title, locale)}
                key={course.id}
                onClick={() => go(`courses/${course.id}`)}
              >
                <div className="course-card-head">
                  <span className="course-crest" aria-hidden="true">
                    <AppIcon
                      name="book-open"
                      tone={
                        course.language === "zh"
                          ? "rose"
                          : course.language === "vi"
                            ? "emerald"
                            : "sapphire"
                      }
                      size={18}
                    />
                  </span>
                  <Badge>{formatCourseLevelLabel(course.level, locale)}</Badge>
                </div>
                <h2>{text(course.title, locale)}</h2>
                <p>{text(course.description, locale)}</p>
                <div className="course-card-footer">
                  <small>
                    {course.lessonCount} {c.lessons}
                  </small>
                  <span className="course-card-cta" data-testid="course-card-cta">
                    <span>{ctaText}</span>
                    <AppIcon name="arrow-right" size={14} aria-hidden="true" />
                  </span>
                </div>
                {matchedEnrollment && (
                  <CourseProgress
                    completed={matchedEnrollment.completedLessons.length}
                    total={course.lessonCount}
                  />
                )}
              </button>
            );
          })}
      </div>
      <details className="focus-secondary-drawer catalog-secondary-drawer" data-testid="catalog-secondary-drawer">
        <summary className="clean-details-summary focus-secondary-summary">
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <span>{pathToggleLabel}</span>
        </summary>
        <div className="focus-secondary-body">
          <WayfindingDashboard />
          {(selected === "en" || selected === "zh" || selected === "vi") && (state.data?.some((course) => course.language === selected) ?? false) && (
            <section className="catalog-mastery-path catalog-mastery-flat">
              <div className="mastery-path-header">
                <div>
                  <h2>
                    {selected === "zh"
                      ? locale === "vi"
                        ? "Lộ trình tự học Tiếng Trung (HSK 0–6+)"
                        : locale === "zh"
                          ? "中文自学进阶路线（HSK 0–6+）"
                          : "Chinese Self-Study Path (HSK 0–6+)"
                      : selected === "vi"
                        ? locale === "vi"
                          ? "Lộ trình tự học Tiếng Việt (Thanh điệu & Sinh tồn A0)"
                          : locale === "zh"
                            ? "越南语零基础路线（声调与日常 A0）"
                            : "Vietnamese Self-Study Path (Tones & Survival A0)"
                        : locale === "vi"
                          ? "Lộ trình tự học Tiếng Anh (A0 → CEFR C2)"
                          : locale === "zh"
                            ? "英语自学进阶路线（零基础 A0 → CEFR C2）"
                            : "English Self-Study Path (Zero-Start A0 → CEFR C2)"}
                  </h2>
                  <p className="muted">
                    {locale === "vi"
                      ? "Chọn chặng phù hợp năng lực hiện tại; hoàn thành từng bài cốt lõi kết hợp luyện nghe, nhại câu và đặt câu tự do."
                      : locale === "zh"
                        ? "按当前水平选择阶段，逐课结合听力、跟读、主动回忆测验与自由造句稳步提升。"
                        : "Start at your current band and pair core readings with listening, shadowing, active recall quizzes, and free sentence practice."}
                  </p>
                </div>
                {beginnerDisclosureActive && changeOnboardingMode && (
                  <button
                    type="button"
                    className="secondary-btn"
                    data-testid="catalog-unlock-all-btn"
                    onClick={() => changeOnboardingMode("standard")}
                  >
                    {unlockAllFeaturesLabel(locale)}
                  </button>
                )}
              </div>
              <div className="mastery-path-steps">
                {(state.data ?? [])
                  .filter((course) => course.language === selected)
                  .slice()
                  .sort((a, b) => courseLevelRank(a.level) - courseLevelRank(b.level))
                  .map((course) => {
                    const match = (Array.isArray(enrolled.data) ? enrolled.data : []).find((e) => e.courseId === course.id);
                    const doneCount = match?.completedLessons.length ?? 0;
                    const total = course.lessonCount || 1;
                    const completedCourse = Boolean(match && doneCount >= total);
                    return (
                      <button
                        key={`path-${course.id}`}
                        type="button"
                        className={`mastery-step-node ${completedCourse ? "is-complete" : match ? "is-active" : ""}`}
                        onClick={() => go(`courses/${course.id}`)}
                      >
                        <span className="mastery-step-level">
                          {formatCourseLevelLabel(course.level, locale)}
                        </span>
                        <strong className="mastery-step-title">{formatMasteryStepTitle(course, locale)}</strong>
                        <span className="mastery-step-meta">
                          {match
                            ? `${doneCount}/${total}`
                            : `${course.lessonCount} ${locale === "vi" ? "bài" : locale === "zh" ? "课" : "lessons"}`}
                        </span>
                      </button>
                    );
                  })}
              </div>
              <details className="self-study-routine-details">
                <summary className="clean-details-summary">
                  <AppIcon name="chevron-right" size={14} className="details-chevron" />
                  <span>
                    {locale === "vi"
                      ? "Gợi ý chu trình tự học 30 phút/ngày (Miễn phí)"
                      : locale === "zh"
                        ? "每日 30 分钟免费高效自学节奏建议"
                        : "Suggested 30-Minute Daily Self-Study Routine"}
                  </span>
                </summary>
                <ol className="self-study-routine-list">
                  <li>
                    {locale === "vi"
                      ? "5 phút — Ôn thẻ nhớ FSRS đến hạn tại Trạm ôn tập."
                      : locale === "zh"
                        ? "5 分钟 — 在复习站完成到期 FSRS 记忆卡片热身。"
                        : "5 min — Clear due FSRS cards in the SRS Review Deck."}
                  </li>
                  <li>
                    {locale === "vi"
                      ? "10 phút — Nghe audio mẫu, đọc giải thích từ vựng và chép chính tả câu trọng tâm."
                      : locale === "zh"
                        ? "10 分钟 — 听课文示范音频、理解生词并完成句段听写。"
                        : "10 min — Listen to passage audio, review vocabulary, and practice dictation."}
                  </li>
                  <li>
                    {locale === "vi"
                      ? "10 phút — Đọc nhại câu (Shadowing) rồi làm bài tập ở chế độ Active Recall ẩn bài đọc."
                      : locale === "zh"
                        ? "10 分钟 — 句段跟读并在“主动回忆”隐藏课文模式下完成练习。"
                        : "10 min — Shadow key sentences, then test memory with Active Recall passage masking."}
                  </li>
                  <li>
                    {locale === "vi"
                      ? "5 phút — Đặt 1–2 câu tự do với từ khóa bài học và khai thác câu chưa chắc vào hàng đợi ôn."
                      : locale === "zh"
                        ? "5 分钟 — 用本课关键词自由造句，并把生疏词句采入复习队列。"
                        : "5 min — Write 1–2 original sentences using key terms and mine tricky phrases into SRS."}
                  </li>
                </ol>
                <div className="routine-quick-links">
                  <button type="button" className="secondary-btn" onClick={() => go("srs")}>
                    {locale === "vi" ? "Mở Thẻ nhớ SRS" : locale === "zh" ? "前往 FSRS 记忆卡" : "Open SRS Deck"}
                  </button>
                  <button type="button" className="secondary-btn" onClick={() => go("workshop")}>
                    {locale === "vi" ? "Mở Xưởng luyện tập" : locale === "zh" ? "打开练习工坊" : "Open Workshop"}
                  </button>
                </div>
              </details>
            </section>
          )}
        </div>
      </details>
    </div>
  );
}
