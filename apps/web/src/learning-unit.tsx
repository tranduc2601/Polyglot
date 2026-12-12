import type { Lesson, Locale } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { AudioSample } from "./audio-sample.js";
import { ProductiveTask } from "./productive-work.js";
import { unitCopy } from "./unit-copy.js";
import { useState } from "react";
import { writingCopy } from "./writing-copy.js";
import { PhoneticText } from "./phonetic-text.js";
import { lessonSourceTitle } from "./lesson-sources.js";
import { Cube, X } from "@phosphor-icons/react";
import { SpatialLanguageHub } from "./deferred-scenes.js";
import {
  ChineseScriptVariantSwitch,
  formatWithScriptVariant,
  useChineseScriptVariant,
} from "./chinese-script-variants.js";
import { MorphemeInspectorModal } from "./morpheme-inspector-modal.js";
import { parseDialogueLine, SpeakerBadge } from "./dialogue-speech.js";
import { AccessibleModal } from "./accessible-modal.js";

function WritingChoices(props: {
  lesson: Lesson;
  explanation: string;
  language: string;
}) {
  const { user, locale } = useApp(),
    c = writingCopy(locale);
  const tasks = props.lesson.unit!.tasks.filter(
    (task) =>
      task.kind === "writing" &&
      task.practiceTier &&
      task.practiceTier !== "paragraph",
  );
  const cacheKey = `polyglot.writing-target.${JSON.stringify([user.id, props.lesson.id, props.lesson.version])}`;
  const [selected, setSelected] = useState(() => {
    try {
      const stored = localStorage.getItem(cacheKey);
      if (tasks.some((task) => task.id === stored)) return stored!;
    } catch {}
    return tasks[0]!.id;
  });
  return (
    <div id="lesson-writing" data-lesson-section tabIndex={-1}>
      {tasks.length > 1 && (
        <label>
          {c.target}
          <select
            aria-label={c.target}
            value={selected}
            onChange={(event) => {
              setSelected(event.target.value);
              try {
                localStorage.setItem(cacheKey, event.target.value);
              } catch {}
            }}
          >
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.model}
              </option>
            ))}
          </select>
        </label>
      )}
      {tasks.map((task) => (
        <div
          className="writing-practice-target"
          key={task.id}
          hidden={selected !== task.id}
        >
          <ProductiveTask {...props} task={task} />
        </div>
      ))}
    </div>
  );
}

import { renderInteractiveHanzi } from "./interactive-hanzi.js";

export function LearningUnitView({
  lesson,
  explanation,
  secondary,
  showPinyin,
  showPhonetics = showPinyin,
  language,
}: {
  lesson: Lesson;
  explanation: string;
  secondary: string;
  showPinyin: boolean;
  showPhonetics?: boolean;
  language: string;
}) {
  const { locale, user, presentationMode } = useApp(),
    copy = unitCopy(locale),
    unit = lesson.unit;
  const [spatialFocus, setSpatialFocus] = useState<"vi" | "en" | "zh" | null>(null);
  const [inspectingTerm, setInspectingTerm] = useState<string | null>(null);
  const [variant] = useChineseScriptVariant();
  if (!unit) return null;
  const shortWriting = unit.tasks.filter(
    (task) =>
      task.kind === "writing" &&
      task.practiceTier &&
      task.practiceTier !== "paragraph",
  );
  const isZeroStart =
    lesson.id.startsWith("en-a0-") || lesson.id.startsWith("zh-hsk0-");
  const beginnerSteps =
    locale === "vi"
      ? [
          { href: "#lesson-objectives", label: "1. Mục tiêu" },
          { href: "#lesson-teaching", label: "2. Nghĩa & Mẫu câu" },
          { href: "#lesson-pronunciation", label: "3. Nghe chậm 0.85×" },
          { href: "#lesson-writing", label: "4. Tập viết & Thu âm" },
        ]
      : locale === "zh"
        ? [
            { href: "#lesson-objectives", label: "1. 目标" },
            { href: "#lesson-teaching", label: "2. 句型与词汇" },
            { href: "#lesson-pronunciation", label: "3. 0.85× 慢速听力" },
            { href: "#lesson-writing", label: "4. 书写与录音" },
          ]
        : [
            { href: "#lesson-objectives", label: "1. Goals" },
            { href: "#lesson-teaching", label: "2. Meaning & Examples" },
            { href: "#lesson-pronunciation", label: "3. Slow 0.85× Listen" },
            { href: "#lesson-writing", label: "4. Practice & Record" },
          ];
  return (
    <div className="learning-unit">
      {isZeroStart && (
        <nav
          className="card beginner-guided-path"
          aria-label={
            locale === "vi"
              ? "Lộ trình từng bước cho người mới"
              : locale === "zh"
                ? "零基础分步路径"
                : "Beginner step-by-step path"
          }
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
            padding: "12px 16px",
          }}
        >
          <strong style={{ marginRight: "6px", fontSize: "13px" }}>
            {locale === "vi"
              ? "Học theo thứ tự:"
              : locale === "zh"
                ? "学习步骤："
                : "Step-by-step:"}
          </strong>
          {beginnerSteps.map((step) => (
            <a
              key={step.href}
              href={step.href}
              className="secondary"
              style={{
                padding: "5px 11px",
                borderRadius: "9999px",
                fontSize: "12.5px",
                textDecoration: "none",
              }}
            >
              {step.label}
            </a>
          ))}
        </nav>
      )}
      <section
        id="lesson-objectives"
        data-lesson-section
        tabIndex={-1}
        className="card"
      >
        <h2>{copy.objectives}</h2>
        <ul>
          {unit.objectives.map((objective, i) => (
            <li key={i}>{text(objective, explanation)}</li>
          ))}
        </ul>
        <details>
          <summary>{copy.translation}</summary>
          {secondary && secondary !== explanation ? (
            <div className="bilingual-explanation-grid">
              <div className="bilingual-pane primary-pane">
                <span className="bilingual-tag primary-tag">
                  {explanation === "vi" ? "Tiếng Việt" : explanation === "zh" ? "中文" : "English"}
                </span>
                <p className="bilingual-text">{text(unit.readingTranslation, explanation)}</p>
              </div>
              <div className="bilingual-pane secondary-pane parallel">
                <span className="bilingual-tag secondary-tag">
                  {secondary === "vi" ? "Tiếng Việt" : secondary === "zh" ? "中文" : "English"}
                </span>
                <p className="bilingual-text parallel">{text(unit.readingTranslation, secondary)}</p>
              </div>
            </div>
          ) : (
            <p>{text(unit.readingTranslation, explanation)}</p>
          )}
        </details>
      </section>
      <section
        id="lesson-teaching"
        data-lesson-section
        tabIndex={-1}
        className="card"
      >
        <h2>{copy.teaching}</h2>
        {unit.teachingPoints.map((point, i) => (
          <article key={i} className="teaching-point-card">
            <h3>{text(point.title, explanation)}</h3>
            {secondary && secondary !== explanation ? (
              <div className="bilingual-explanation-grid">
                <div className="bilingual-pane primary-pane">
                  <span className="bilingual-tag primary-tag">
                    {explanation === "vi" ? "Tiếng Việt" : explanation === "zh" ? "中文" : "English"}
                  </span>
                  <p className="bilingual-text">{renderInteractiveHanzi(text(point.explanation, explanation), locale, setInspectingTerm)}</p>
                </div>
                <div className="bilingual-pane secondary-pane parallel">
                  <span className="bilingual-tag secondary-tag">
                    {secondary === "vi" ? "Tiếng Việt" : secondary === "zh" ? "中文" : "English"}
                  </span>
                  <p className="bilingual-text parallel">{renderInteractiveHanzi(text(point.explanation, secondary), locale, setInspectingTerm)}</p>
                </div>
              </div>
            ) : (
              <p>{text(point.explanation, explanation)}</p>
            )}
            {point.examples.map((example, j) => (
              <div className="unit-example" key={j}>
                {(() => {
                  const dialogue = parseDialogueLine(example.text);
                  const effectiveText = dialogue ? dialogue.text : example.text;
                  const renderedText = language === "zh"
                    ? renderInteractiveHanzi(formatWithScriptVariant(effectiveText, variant), locale, setInspectingTerm)
                    : formatWithScriptVariant(effectiveText, variant);

                  if (dialogue) {
                    return (
                      <div className="dialogue-turn-row" lang={lesson.audioLocale}>
                        <SpeakerBadge speaker={dialogue.speaker} />
                        <span
                          className="target-text unit-example-text-clickable dialogue-turn-text"
                          title={language === "zh" ? (locale === "vi" ? "Bấm vào chữ Hán để tra cứu chiết tự & âm Hán-Việt" : locale === "zh" ? "点击汉字查阅字源与汉越音" : "Click character to inspect morpheme & etymology") : undefined}
                        >
                          {renderedText}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <p
                      lang={lesson.audioLocale}
                      className="target-text unit-example-text-clickable"
                      title={language === "zh" ? (locale === "vi" ? "Bấm vào chữ Hán để tra cứu chiết tự & âm Hán-Việt" : locale === "zh" ? "点击汉字查阅字源与汉越音" : "Click character to inspect morpheme & etymology") : undefined}
                    >
                      {renderedText}
                    </p>
                  );
                })()}
                {showPhonetics && example.pinyin && (
                  <small>{example.pinyin}</small>
                )}
                <p>{text(example.translation, explanation)}</p>
              </div>
            ))}
          </article>
        ))}
      </section>
      <section
        id="lesson-pronunciation"
        data-lesson-section
        tabIndex={-1}
        className="card"
      >
        <h2>{copy.pronunciation}</h2>
        {unit.pronunciation.map((item, i) => (
          <article className="unit-pronunciation" key={i}>
            <h3 lang={lesson.audioLocale} className="phonetic-source">
              <PhoneticText
                text={item.text}
                annotations={item.annotations}
                show={showPhonetics}
                legacy={item.pinyin}
              />
            </h3>
            <p>{text(item.guide, explanation)}</p>
            <AudioSample
              lesson={{ text: item.text, audioLocale: lesson.audioLocale }}
              defaultRate={isZeroStart ? 0.85 : 1}
            />
          </article>
        ))}
        {presentationMode === "cinematic" && (
          <div className="spatial-lesson-trigger-bar">
            <button
              type="button"
              className="spatial-pill-btn"
              onClick={() =>
                setSpatialFocus(
                  language === "zh" ? "zh" : language === "vi" ? "vi" : "en",
                )
              }
            >
              <Cube size={16} weight="bold" color="#38bdf8" />
              <span>
                {language === "zh"
                  ? locale === "vi"
                    ? "Tách bộ thủ 3D Hán tự"
                    : "3D Hanzi Radical Exploder"
                  : language === "vi"
                    ? locale === "vi"
                      ? "Mô phỏng 3D Cung bậc Thanh điệu"
                      : "3D Tone Contour"
                    : locale === "vi"
                      ? "Khảo sát 3D Trọng âm Ngữ âm"
                      : "3D Phonetic Stress Chamber"}
              </span>
            </button>
          </div>
        )}
      </section>
      <div className="productive-grid">
        {shortWriting.length > 0 && (
          <WritingChoices
            key={`${user.id}:${lesson.id}:${lesson.version}`}
            {...{ lesson, explanation, language }}
          />
        )}
        {unit.tasks
          .filter((task) => !shortWriting.includes(task))
          .map((task) =>
            task.optional ? (
              <details key={task.id} className="optional-writing">
                <summary>{writingCopy(locale).advanced}</summary>
                <ProductiveTask {...{ lesson, task, explanation, language }} />
              </details>
            ) : (
              <ProductiveTask
                key={`${user.id}:${lesson.id}:${lesson.version}:${task.id}`}
                {...{ lesson, task, explanation, language }}
              />
            ),
          )}
      </div>
      <FreeSentencePractice
        key={`free-write:${user.id}:${lesson.id}`}
        userId={user.id}
        lesson={lesson}
        locale={locale}
        language={language}
      />
      <section
        id="lesson-review"
        data-lesson-section
        tabIndex={-1}
        className="card"
      >
        <h2>{copy.review}</h2>
        <ol>
          {unit.review.map((item, i) => (
            <li key={i}>{text(item, explanation)}</li>
          ))}
        </ol>
        <details>
          <summary>{copy.sources}</summary>
          <ul>
            {unit.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} rel="noreferrer" target="_blank">
                  {lessonSourceTitle(source, locale)}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </section>
      {spatialFocus && (
        <AccessibleModal
          open
          modal3d
          label="3D Spatial Studio"
          className="spatial-modal-overlay"
          dialogClassName="spatial-modal-content"
          onClose={() => setSpatialFocus(null)}
        >
          <button
            type="button"
            className="spatial-modal-close"
            onClick={() => setSpatialFocus(null)}
            aria-label="Đóng 3D Studio"
          >
            <X size={20} weight="bold" />
          </button>
          <SpatialLanguageHub
            initialFocus={spatialFocus}
            isModal
            onClose={() => setSpatialFocus(null)}
          />
        </AccessibleModal>
      )}
      {inspectingTerm && (
        <MorphemeInspectorModal
          term={inspectingTerm}
          locale={locale}
          secondaryLocale={secondary || "en"}
          onClose={() => setInspectingTerm(null)}
        />
      )}
    </div>
  );
}

function FreeSentencePractice({
  userId,
  lesson,
  locale,
  language,
}: {
  userId: string;
  lesson: Lesson;
  locale: Locale;
  language: string;
}) {
  const storageKey = `polyglot.free-writing.${userId}.${lesson.id}`;
  const [draft, setDraft] = useState<string>(() => {
    try {
      return localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  });
  const targetVocab = (lesson.vocabulary ?? []).slice(0, 6);
  const isZh = language === "zh" || lesson.audioLocale.toLowerCase().startsWith("zh");

  const isTermUsed = (term: string) => {
    const clean = term.trim();
    if (!clean || !draft) return false;
    if (/\p{Script=Han}/u.test(clean)) return draft.includes(clean);
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^A-Za-z])${escaped}([^A-Za-z]|$)`, "i").test(draft);
  };

  const usedCount = targetVocab.filter((v) => isTermUsed(v.term)).length;
  const lengthCount = isZh
    ? draft.replace(/\s+/g, "").length
    : draft.trim()
      ? draft.trim().split(/\s+/).length
      : 0;

  const updateDraft = (next: string) => {
    setDraft(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Ignore storage quota errors cleanly. */
    }
  };

  const insertTerm = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const spacer =
      !draft || /\s$/.test(draft) || (isZh && /\p{Script=Han}$/u.test(draft))
        ? ""
        : " ";
    updateDraft(`${draft}${spacer}${clean}${isZh ? "" : " "}`);
  };

  const starterHint =
    targetVocab.length >= 2
      ? isZh
        ? locale === "vi"
          ? `Gợi ý khung câu: “${targetVocab[0]!.term} … ${targetVocab[1]!.term}。”`
          : locale === "zh"
            ? `句式参考：“${targetVocab[0]!.term} …… ${targetVocab[1]!.term}。”`
            : `Pattern hint: “${targetVocab[0]!.term} … ${targetVocab[1]!.term}。”`
        : locale === "vi"
          ? `Gợi ý khung câu: Dùng “${targetVocab[0]!.term}” và “${targetVocab[1]!.term}” trong một câu ngắn hoàn chỉnh.`
          : locale === "zh"
            ? `句式参考：试着用 “${targetVocab[0]!.term}” 和 “${targetVocab[1]!.term}” 写一句完整的话。`
            : `Pattern hint: Combine “${targetVocab[0]!.term}” and “${targetVocab[1]!.term}” in one complete sentence.`
      : "";

  return (
    <section
      id="lesson-free-writing"
      data-lesson-section
      tabIndex={-1}
      className="card free-sentence-practice"
    >
      <div className="free-writing-header">
        <div>
          <h2>
            {locale === "vi"
              ? "Đặt câu tự do với từ khóa bài học"
              : locale === "zh"
                ? "使用本课核心词自由造句"
                : "Free Sentence Practice"}
          </h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {locale === "vi"
              ? "Tự viết 1–2 câu của riêng bạn dùng các từ dưới đây (tự động lưu trên máy)."
              : locale === "zh"
                ? "尝试用以下词汇写出 1–2 句自己的表达（自动保存在本地）。"
                : "Write 1–2 original sentences using the lesson terms below (saved locally)."}
          </p>
        </div>
        <span className="free-writing-meter">
          {usedCount}/{targetVocab.length}{" "}
          {locale === "vi" ? "từ khóa" : locale === "zh" ? "核心词" : "terms"} ·{" "}
          {lengthCount}{" "}
          {isZh
            ? locale === "vi"
              ? "ký tự"
              : locale === "zh"
                ? "字"
                : "chars"
            : locale === "vi"
              ? "từ"
              : locale === "zh"
                ? "词"
                : "words"}
        </span>
      </div>
      {starterHint && (
        <p className="muted free-writing-starter" style={{ margin: 0 }}>
          {starterHint}
        </p>
      )}
      {targetVocab.length > 0 && (
        <div className="free-writing-chips" role="group">
          {targetVocab.map((v) => {
            const used = isTermUsed(v.term);
            return (
              <button
                key={v.term}
                type="button"
                className={`free-vocab-chip ${used ? "is-used" : ""}`}
                onClick={() => insertTerm(v.term)}
              >
                <strong>{v.term}</strong>
                {v.pinyin ? <span className="chip-phonetic">{v.pinyin}</span> : null}
              </button>
            );
          })}
        </div>
      )}
      <textarea
        rows={3}
        value={draft}
        onChange={(e) => updateDraft(e.target.value)}
        placeholder={
          locale === "vi"
            ? "Nhập câu thực hành của bạn tại đây…"
            : locale === "zh"
              ? "请在这里输入你的造句练习……"
              : "Write your own sentence using the words above…"
        }
        aria-label={
          locale === "vi"
            ? "Đặt câu tự do"
            : locale === "zh"
              ? "自由造句"
              : "Free sentence practice"
        }
      />
      {draft.trim().length > 0 && (
        <div className="free-writing-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={() => updateDraft("")}
          >
            {locale === "vi" ? "Xóa câu nháp" : locale === "zh" ? "清空草稿" : "Clear draft"}
          </button>
        </div>
      )}
    </section>
  );
}
