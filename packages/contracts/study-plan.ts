import type { Course, LessonSummary } from "./index.js";

export interface StudyPlanEnrollment {
  enrollmentId: string;
  courseId: string;
  language: string;
  title: Course["title"];
  placementLevel: number | null;
  goals: string[];
  weakSkills: { skill: "reading" | "typing"; score: number }[];
  status:
    | "placement-required"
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
