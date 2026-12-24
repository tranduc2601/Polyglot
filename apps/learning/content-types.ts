import type {
  AssessmentPassage,
  FourSkillPlacement,
  Lesson,
  Question,
} from "../../packages/contracts/index.js";

export interface DiagnosticSnapshot {
  levels: Record<string, number>;
  questionPassages: Record<string, string>;
  passages: { id: string; text: string; audioLocale: string }[];
}

export interface CourseEntryPolicy {
  revision: string;
  courseId: string;
  releaseId: string;
  language: string;
  minimumLevel: number;
}

export interface PlacementTiming {
  version: "placement-timing-v1" | "placement-timing-v2";
  durationSeconds: number;
  readingUnits: number;
  typingUnits: number;
  readingUnitsPerMinute: number;
  typingUnitsPerMinute: number;
  questionCount: number;
}

export interface FourSkillSnapshot {
  public: FourSkillPlacement;
  listeningPassages: AssessmentPassage[];
  questionPassages: Record<string, string>;
  manifestSha256?: string;
}

export interface ContentQuestion extends Question {
  answer: string;
  feedback: string;
}

export interface ContentLesson extends Omit<Lesson, "questions"> {
  fourSkills?: FourSkillSnapshot;
  questions: ContentQuestion[];
  provenance?: {
    kind: "original" | "AI-SYNTHESIZED" | "licensed";
    revision: string;
    reviewedLocales: string[];
    license?: string;
    attribution?: string;
  };
  diagnostic?: DiagnosticSnapshot;
  assessmentTiming?: PlacementTiming;
  placementAccess?: {
    policy: CourseEntryPolicy;
    coveredDiagnosticLevels: number[];
  };
  assessmentReading?: Pick<DiagnosticSnapshot, "questionPassages" | "passages">;
  vaultSource?: {
    sourcePath: string;
    sourceHash: string;
    resourceId: string;
    originalUnit: string;
  };
}
