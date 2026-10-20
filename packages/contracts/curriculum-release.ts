export interface FrameworkReference {
  examFamily:
    | "CEFR"
    | "HSK"
    | "TOEIC_LR"
    | "TOEIC_SW"
    | "IELTS_ACADEMIC"
    | "IELTS_GENERAL"
    | "custom";
  version: string;
  sourceUrl: string;
  targetBand: string;
}

export interface CurriculumRelease {
  id: string;
  courseId: string;
  revision: number;
  requiredLessonIds: string[];
  optionalLessonIds: string[];
  frameworkRef: FrameworkReference;
  blueprintRef: string;
  status: "published";
  validationPolicy: "legacy-preserved" | "curriculum-v1";
  audioManifestSha256?: string;
}

export interface PublishCurriculumRelease {
  requestId: string;
  expectedHeadRevision: number;
  requiredLessonIds: string[];
  optionalLessonIds: string[];
  lessonVersions: Record<string, number>;
  frameworkRef: FrameworkReference;
  blueprintRef: string;
}

export interface CurriculumPublicationReceipt {
  release: CurriculumRelease;
  headRevision: number;
}

export interface CurriculumValidationReport {
  valid: boolean;
  issues: { code: string; lessonId?: string }[];
  audioManifestSha256?: string;
}

export interface RollbackCurriculumRelease {
  requestId: string;
  expectedHeadRevision: number;
  releaseId: string;
}

export interface UpgradeCurriculum {
  requestId: string;
  fromReleaseId: string;
  targetReleaseId: string;
  expectedEnrollmentRevision: number;
}

export interface CurriculumUpgradePreview {
  enrollmentId: string;
  enrollmentRevision: number;
  currentRelease: CurriculumRelease;
  targetRelease: CurriculumRelease | null;
  carriedCompletedLessonIds: string[];
  needsReviewLessonIds: string[];
  newRequiredLessonIds: string[];
  retiredLessonIds: string[];
  activeAttempts: ({
    id: string;
    mode: string;
    expiresAt: string;
  } & (
    | { scope: "course-checkpoint"; courseId: string; lessonId?: never }
    | { scope?: "lesson" | "placement"; lessonId: string; courseId?: string }
  ))[];
  canUpgrade: boolean;
  reason: "current" | "rollback" | "unavailable" | "active-attempt" | null;
  serverTime: string;
}

export interface CurriculumUpgradeReceipt {
  enrollmentId: string;
  fromReleaseId: string;
  toReleaseId: string;
  enrollmentRevision: number;
  carriedCompletedLessonIds: string[];
  needsReviewLessonIds: string[];
  previousCompletedLessonCount: number;
}

export interface CurriculumUpgradeHistoryItem {
  id: string;
  enrollmentRevision: number;
  fromReleaseId: string;
  toReleaseId: string;
  fromRevision: number;
  toRevision: number;
  fromRequiredCount: number;
  fromCompletedRequiredCount: number;
  carriedRequiredCount: number;
  createdAt: string;
}
export interface CurriculumUpgradeHistory {
  items: CurriculumUpgradeHistoryItem[];
  nextBeforeRevision: number | null;
}
