import type { Lesson } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { learnerCopy } from "./learner-copy.js";
import { unitCopy } from "./unit-copy.js";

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
    for (const task of lesson.unit.tasks)
      entries.push([
        `lesson-task-${task.id}`,
        task.kind === "writing" ? unit.writing : unit.speaking,
      ]);
    entries.push(["lesson-review", unit.review]);
  }
  entries.push(["lesson-questions", c.questions]);
  return (
    <nav className="lesson-contents" aria-label={c.contents}>
      <strong>{c.contents}</strong>
      <div>
        {entries.map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => {
              focusLessonSection(document.getElementById(id));
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
