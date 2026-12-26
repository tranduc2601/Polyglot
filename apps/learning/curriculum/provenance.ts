import type { ContentLesson } from "../content-types.js";

export function withCurriculumProvenance(lesson: ContentLesson): ContentLesson {
  if (lesson.provenance) return lesson;
  return {
    ...lesson,
    version: lesson.version + 1,
    provenance: {
      kind: "AI-SYNTHESIZED",
      revision: "p07-existing-source-author-check-1",
      reviewedLocales: ["vi", "en", "zh"],
    },
  };
}
