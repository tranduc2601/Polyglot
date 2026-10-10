import type { Lesson } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { AudioSample } from "./audio-sample.js";
import { ProductiveTask } from "./productive-work.js";
import { unitCopy } from "./unit-copy.js";
export function LearningUnitView({
  lesson,
  explanation,
  secondary,
  showPinyin,
  language,
}: {
  lesson: Lesson;
  explanation: string;
  secondary: string;
  showPinyin: boolean;
  language: string;
}) {
  const { locale, user } = useApp(),
    copy = unitCopy(locale),
    unit = lesson.unit;
  if (!unit) return null;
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
                {showPinyin && example.pinyin && (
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
            <h3 lang={lesson.audioLocale}>{item.text}</h3>
            {showPinyin && item.pinyin && <small>{item.pinyin}</small>}
            <p>{text(item.guide, explanation)}</p>
            <AudioSample
              lesson={{ text: item.text, audioLocale: lesson.audioLocale }}
            />
          </article>
        ))}
      </section>
      <div className="productive-grid">
        {unit.tasks.map((task) => (
          <ProductiveTask
            key={`${user.id}:${lesson.id}:${lesson.version}:${task.id}`}
            {...{ lesson, task, explanation, language }}
          />
        ))}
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
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}
