import type { Course, LessonSummary } from "./index.js";
import type { PlacementRecommendation } from "./placement.js";

export interface StudyPlanEnrollment {
  enrollmentId: string;
  courseId: string;
  language: string;
  title: Course["title"];
  placementLevel: number | null;
  goals: string[];
  weakSkills: { skill: "reading" | "typing"; score: number }[];
  placementRecommendations?: PlacementRecommendation[];
  practice?: {
    lessonId: string;
    title: Course["title"];
    kind: "writing" | "speaking";
    inputRevision: number;
    issues: { code: string; practice: Record<string, string> }[];
  }[];
  status:
    | "placement-required"
    | "course-access-required"
    | "ready"
    | "course-suggested"
    | "course-unavailable"
    | "complete";
  suggestedCourse: Pick<Course, "id" | "title" | "level"> | null;
  next: (LessonSummary & { version: number }) | null;
  review: (Pick<LessonSummary, "id" | "title"> & {
    mistakes: number;
    questionCount: number;
    dueAt: string;
  })[];
}
export interface StudyPlan {
  serverTime: string;
  day: string;
  timezone: "Asia/Saigon";
  enrollmentLimit: 20;
  enrollments: StudyPlanEnrollment[];
}
