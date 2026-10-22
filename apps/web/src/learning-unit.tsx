import type { Lesson } from "../../../packages/contracts/index.js";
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
import { SpatialLanguageHub } from "./spatial-language-hub.js";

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
  if (!unit) return null;
  const shortWriting = unit.tasks.filter(
    (task) =>
      task.kind === "writing" &&
      task.practiceTier &&
      task.practiceTier !== "paragraph",
  );
  return (
    <div className="learning-unit">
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
          <p>{text(unit.readingTranslation, explanation)}</p>
          {secondary && secondary !== explanation && (
            <p className="parallel">
              {text(unit.readingTranslation, secondary)}
            </p>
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
          <article key={i}>
            <h3>{text(point.title, explanation)}</h3>
            <p>{text(point.explanation, explanation)}</p>
            {secondary && secondary !== explanation && (
              <p className="parallel">{text(point.explanation, secondary)}</p>
            )}
            {point.examples.map((example, j) => (
              <div className="unit-example" key={j}>
                <p lang={lesson.audioLocale} className="target-text">
                  {example.text}
                </p>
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
                      : "3D Tone Contour Constellation"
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
        <div
          className="spatial-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="3D Spatial Studio"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSpatialFocus(null);
          }}
        >
          <div className="spatial-modal-content">
            <button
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
          </div>
        </div>
      )}
    </div>
  );
}
