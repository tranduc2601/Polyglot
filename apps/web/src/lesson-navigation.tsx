import type { Lesson } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { learnerCopy } from "./learner-copy.js";
import { unitCopy } from "./unit-copy.js";
import { writingCopy } from "./writing-copy.js";

export function focusLessonSection(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "start", behavior: "instant" });
}

export function LessonNavigation({ lesson }: { lesson: Lesson }) {
  const { locale } = useApp();
  const c = learnerCopy(locale),
    unit = unitCopy(locale);
  const entries: [string, string][] = [["lesson-reading", c.reading]];
  if (lesson.unit) {
    entries.push(
      ["lesson-objectives", unit.objectives],
      ["lesson-teaching", unit.teaching],
      ["lesson-pronunciation", unit.pronunciation],
    );
    let writingAdded = false;
    for (const task of lesson.unit.tasks) {
      if (
        task.kind === "writing" &&
        task.practiceTier &&
        task.practiceTier !== "paragraph"
      ) {
        if (!writingAdded) entries.push(["lesson-writing", unit.writing]);
        writingAdded = true;
        continue;
      }
      entries.push([
        `lesson-task-${task.id}`,
        task.optional
          ? writingCopy(locale).advanced
          : task.kind === "writing"
            ? unit.writing
            : unit.speaking,
      ]);
    }
    entries.push(["lesson-review", unit.review]);
  }
  entries.push(["lesson-questions", c.questions]);
  return (
    <nav className="lesson-contents" aria-label={c.contents}>
      <strong>{c.contents}</strong>
      <div className="lesson-nav-buttons">
        {entries.map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => {
              const target = document.getElementById(id),
                disclosure = target?.closest("details");
              if (disclosure) disclosure.open = true;
              focusLessonSection(target);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
