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

export interface RollbackCurriculumRelease {
  requestId: string;
  expectedHeadRevision: number;
  releaseId: string;
}
