import type { Course } from "../../packages/contracts/index.js";
import type { ContentLesson } from "./content.js";

export interface CourseEntryPolicy {
  revision: string;
  courseId: string;
  releaseId: string;
  language: string;
  minimumLevel: number;
}

export function courseEntryPolicy(
  course: Course,
  releaseId: string,
  pinnedRequiredLessons: ContentLesson[],
): CourseEntryPolicy {
  if (
    !releaseId.trim() ||
    !pinnedRequiredLessons.length ||
    pinnedRequiredLessons.length > 300 ||
    new Set(pinnedRequiredLessons.map((l) => l.id)).size !==
      pinnedRequiredLessons.length ||
    pinnedRequiredLessons.some(
      (l) =>
        l.courseId !== course.id ||
        l.audioLocale.toLowerCase().split("-")[0] !== course.language ||
        !Number.isInteger(l.level) ||
        l.level < 1 ||
        l.level > 10,
    )
  )
    throw new Error("Invalid pinned course-entry scope");
  return {
    revision: "course-entry-v1",
    courseId: course.id,
    releaseId,
    language: course.language,
    minimumLevel: Math.min(...pinnedRequiredLessons.map((l) => l.level)),
  };
}

export function placementQualifiesForEntry(
  policy: CourseEntryPolicy,
  serverPlacementLevel: number | null,
) {
  if (
    policy.revision !== "course-entry-v1" ||
    !Number.isInteger(policy.minimumLevel) ||
    policy.minimumLevel < 1 ||
    policy.minimumLevel > 10
  )
    throw new Error("Unsupported issued course-entry policy");
  return (
    serverPlacementLevel !== null &&
    Number.isInteger(serverPlacementLevel) &&
    serverPlacementLevel >= policy.minimumLevel &&
    serverPlacementLevel <= 10
  );
}
