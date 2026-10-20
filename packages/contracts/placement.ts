import type { Attempt } from "./index.js";

export interface PlacementPreview {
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
