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
