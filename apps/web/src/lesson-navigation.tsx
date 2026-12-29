import { useState, useEffect } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { learnerCopy } from "./learner-copy.js";
import { unitCopy } from "./unit-copy.js";
import { writingCopy } from "./writing-copy.js";

export function focusLessonSection(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "start", behavior: "instant" });
}

export function LessonNavigation({
  lesson,
  onRevealSection,
}: {
  lesson: Lesson;
  onRevealSection?: (sectionId: string) => void;
}) {
  const { locale, user } = useApp();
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
  entries.push([
    "lesson-active-practice",
    locale === "vi" ? "Luyện chủ động" : locale === "zh" ? "主动精练" : "Active Practice",
  ]);
  entries.push(["lesson-questions", c.questions]);
  const [activeId, setActiveId] = useState(entries[0]?.[0] ?? "lesson-reading");
  const storageKey = `polyglot.lesson.section.${user?.id ?? "guest"}.${lesson.id}`;
  const [savedSection, setSavedSection] = useState<string | null>(() => {
    try {
      const s = localStorage.getItem(storageKey);
      return s && entries.some(([id]) => id === s) && s !== entries[0]?.[0] ? s : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-lesson-section]"));
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (obs) => {
        const visible = obs
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target?.id) {
          setActiveId(visible.target.id);
          try {
            localStorage.setItem(storageKey, visible.target.id);
          } catch {}
        }
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0.01 },
    );
    for (const el of sections) observer.observe(el);
    return () => observer.disconnect();
  }, [lesson.id, storageKey, entries.length]);

  const resumeLabel = entries.find(([id]) => id === savedSection)?.[1];

  const jumpToSection = (sectionId: string) => {
    onRevealSection?.(sectionId);
    const scrollToTarget = () => {
      const target = document.getElementById(sectionId);
      const disclosure = target?.closest("details");
      if (disclosure) disclosure.open = true;
      focusLessonSection(target);
    };
    if (document.getElementById(sectionId)) {
      scrollToTarget();
    } else if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => requestAnimationFrame(scrollToTarget));
    } else {
      setTimeout(scrollToTarget, 0);
    }
  };

  return (
    <nav className="lesson-contents lesson-step-bar" aria-label={c.contents}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
        <strong>{c.contents}</strong>
        {savedSection && resumeLabel && savedSection !== activeId && (
          <button
            type="button"
            className="mini-pill"
            data-testid="lesson-resume-section"
            onClick={() => {
              setActiveId(savedSection);
              jumpToSection(savedSection);
              setSavedSection(null);
            }}
          >
            {locale === "vi" ? `Đọc tiếp: ${resumeLabel}` : locale === "zh" ? `继续：${resumeLabel}` : `Resume: ${resumeLabel}`}
          </button>
        )}
      </div>
      <div className="lesson-nav-buttons">
        {entries.map(([id, label], index) => (
          <button
            type="button"
            key={id}
            className={activeId === id ? "is-active" : undefined}
            aria-current={activeId === id ? "step" : undefined}
            onClick={() => {
              setActiveId(id);
              try {
                localStorage.setItem(storageKey, id);
              } catch {}
              jumpToSection(id);
            }}
          >
            {index + 1}. {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
