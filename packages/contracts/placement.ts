import type { CheckpointListeningAudio } from "./course-checkpoint.js";
import type { Attempt } from "./index.js";

export interface PlacementPreview {
  placement?: FourSkillPlacement;
  id: string;
  courseId: string;
  retakeOf: string | null;
  questionCount: number;
  durationSeconds: number;
  timingPolicyRevision: string;
}

export interface PlacementPreparation {
  attempt: Attempt | null;
  preview: PlacementPreview | null;
}
export type PlacementSkill = "listening" | "reading" | "writing" | "speaking";
export interface SkillAssessment {
  status: "assessed" | "unassessed" | "skipped";
  score: number | null;
  assessedItems: number;
  reason?: string;
  requiresHumanCalibration?: true;
}
export interface PlacementBreakdown {
  listening: SkillAssessment;
  reading: SkillAssessment;
  writing: SkillAssessment & {
    typing: SkillAssessment;
    handwriting: SkillAssessment;
    basis: "typed-structure";
  };
  speaking: SkillAssessment;
}
interface SectionBase {
  skill: PlacementSkill;
  questionIds: string[];
  title: Record<string, string>;
}
export interface FourSkillPlacement {
  version: "four-skills-v2";
  sections: [
    SectionBase & {
      skill: "listening";
      availability: "available" | "unavailable";
      reason?: string;
    },
    SectionBase & { skill: "reading" },
    SectionBase & {
      skill: "writing";
      inputModes: ["typing", "handwriting"];
      handwriting: { status: "unassessed"; optional: true; target: string };
    },
    SectionBase & {
      skill: "speaking";
      optional: true;
      prompt: Record<string, string>;
      referenceText: string;
      modelAudio?: CheckpointListeningAudio;
      skipLabel: Record<string, string>;
      recording: {
        format: "PCM16-mono-16k-WAV";
        maxSeconds: 30;
        consentRequired: true;
      };
    },
  ];
}
export interface PlacementRecommendation {
  skill: PlacementSkill;
  score: number;
  reason: "measured-weakness";
}
export type PlacementEvidenceCommand =
  | {
      requestId: string;
      action: "skip";
      reason: "no-microphone" | "declined" | "device-error";
    }
  | { requestId: string; action: "record"; consent: true; wav: string }
  | { requestId: string; action: "strokes"; strokes: [number, number][][] };
export interface PlacementEvidence extends SkillAssessment {
  requestId: string;
  section: "speaking" | "handwriting";
  createdAt: string;
  recording?: { sha256: string; durationSeconds: number };
  handwriting?: { strokeCount: number; pointCount: number };
  transcript?: string;
  engine?: string;
  comparison?: {
    matched: number;
    total: number;
    missing: string[];
    extra: string[];
  };
  requiresHumanCalibration?: true;
}
