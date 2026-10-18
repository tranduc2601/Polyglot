import {
  courses,
  lessons,
  type ContentLesson,
} from "../../apps/learning/content.js";

export function recordedCurriculum(prefix: string) {
  const ids = new Set([
    "en-greetings",
    "en-a1-04",
    "en-a1-05",
    "en-a1-06",
    "en-a1-08",
    "en-a1-10",
    "en-a1-12",
    "en-a2-01",
    "en-a2-02",
    "en-a2-03",
    "en-a2-04",
    "en-a2-07",
    "en-a2-09",
    "en-a2-10",
    "en-a2-11",
    "en-b1-01",
    "en-b1-02",
    "en-b1-03",
    "en-b1-04",
    "en-b1-05",
  ]);
  const course = {
    ...courses.find((c) => c.id === "en-a1")!,
    id: `${prefix}-course`,
    level: "Fixture collection",
    lessonCount: 20,
  };
  const units: ContentLesson[] = lessons
    .filter((l) => ids.has(l.id))
    .map((l, i) => ({
      ...structuredClone(l),
      id: `${prefix}-${i + 1}`,
      courseId: course.id,
      position: i + 1,
      provenance: {
        kind: "original",
        revision: "fixture-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
    }));
  return { course, units };
}
