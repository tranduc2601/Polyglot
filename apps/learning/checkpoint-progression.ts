import type { CheckpointProgression } from "../../packages/contracts/course-checkpoint.js";

const paths = {
  en: ["en-everyday", "en-a1", "en-a2", "en-b1", "en-b2", "en-c1", "en-c2"],
  zh: [
    "zh-foundations",
    "zh-1",
    "zh-2",
    "zh-3",
    "zh-4",
    "zh-5",
    "zh-6",
    "zh-7",
    "zh-8",
    "zh-9",
  ],
};

export function checkpointProgression(
  courseId: string,
): CheckpointProgression | null {
  for (const [language, path] of Object.entries(paths)) {
    const index = path.indexOf(courseId);
    if (index >= 0)
      return {
        revision: "course-progression-v1",
        sourceCourseId: courseId,
        language,
        targetCourseId: path[index + 1] ?? null,
      };
  }
  return null;
}
