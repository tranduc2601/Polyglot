export interface CheckpointEligibility {
  releaseId: string;
  required: number;
  completed: number;
  minimumRequired: number;
  eligible: boolean;
  reasons: ("no-required-lessons" | "insufficient-completions")[];
}

export const CHECKPOINT_PASS_POLICY = {
  version: "course-readiness-v1",
  minimumScore: 70,
  weighting: "equal-question",
} as const;

export type CheckpointSkill =
  "reading" | "listening" | "writing" | "speaking" | "typing" | "handwriting";
export type CheckpointSkillScore =
  | { status: "unassessed" }
  | { status: "assessed"; correct: number; total: number; score: number };

export interface CheckpointScore {
  score: number;
  correct: number;
  total: number;
  meetsThreshold: boolean;
  grantEligible: boolean;
  assisted: boolean;
  policyVersion: typeof CHECKPOINT_PASS_POLICY.version;
  skills: Record<CheckpointSkill, CheckpointSkillScore>;
}

export interface CheckpointAttemptMetadata {
  releaseId: string;
  blueprintRevision: string;
  bankRevision: string;
  bankContentSha256: string;
  formIndex: number;
  passPolicy: typeof CHECKPOINT_PASS_POLICY;
  progressionRevision: string;
  targetCourseId: string | null;
}

export interface CheckpointProgression {
  revision: string;
  sourceCourseId: string;
  language: string;
  targetCourseId: string | null;
}

export interface CheckpointListeningAudio {
  src: string;
  sha256: string;
  durationSeconds: number;
}

export interface CheckpointTiming {
  version: "checkpoint-timing-v1";
  durationSeconds: number;
  readingUnits: number;
  listeningSeconds: number;
  listeningPasses: 2;
}

export interface IssueCheckpoint {
  requestId: string;
  releaseId: string;
  previewId: string;
  retakeOf?: string;
  mode?: "exam" | "practice";
}

export interface CourseAccessGrant {
  targetCourseId: string;
  sourceCourseId: string;
  sourceAttemptId: string | null;
  sourceKind: "legacy" | "checkpoint" | "placement";
  policyRevision: string;
  createdAt: string;
}

export interface CheckpointOutcome extends CheckpointAttemptMetadata {
  meetsThreshold: boolean;
  assessedAt: string;
  skills: CheckpointScore["skills"];
  grant: CourseAccessGrant | null;
  remediation: {
    lessonId: string;
    lessonVersion: number;
    skill: "reading" | "listening";
    objectiveIndex: number;
  }[];
}

export interface CheckpointEvidence {
  attemptId: string;
  releaseId: string;
  bankRevision: string;
  blueprintRevision: string;
  policyRevision: string;
  assessedAt: string;
  assisted: boolean;
  skills: CheckpointScore["skills"];
}

export interface CheckpointSkillProfile {
  courseId: string;
  formal: CheckpointEvidence | null;
  assisted: CheckpointEvidence | null;
  history: CheckpointEvidence[];
}

export interface CourseAccessState {
  state:
    "enrollment-required" | "placement-required" | "level-required" | "granted";
  minimumLevel: number;
  placementLevel: number | null;
  entryAssessmentRequired?: boolean;
  recommendedCourseId: string | null;
  reusablePlacement?: {
    attemptId: string;
    sourceCourseId: string;
    assessedAt: string;
  };
}

export interface CheckpointPreview {
  id: string;
  retakeOf: string | null;
  durationSeconds: number;
  timingPolicyRevision: CheckpointTiming["version"];
  passPolicy: typeof CHECKPOINT_PASS_POLICY;
  targetCourseId: string | null;
  formIndex: number;
  assisted: boolean;
}

export interface CheckpointReadiness extends CheckpointEligibility {
  activeAttemptId: string | null;
  preview: CheckpointPreview | null;
  blockers: (
    | "placement-required"
    | "active-attempt"
    | "insufficient-completions"
    | "assessment-paused"
  )[];
}
