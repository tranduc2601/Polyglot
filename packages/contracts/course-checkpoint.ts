export interface CheckpointEligibility {
  releaseId: string;
  required: number;
  completed: number;
  minimumRequired: number;
  eligible: boolean;
  reasons: ("no-required-lessons" | "insufficient-completions")[];
}
