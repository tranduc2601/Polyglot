import type { Attempt } from "./index.js";
import type { PlacementPreview } from "./types.js";

export type {
  PlacementPreview,
  PlacementSkill,
  SkillAssessment,
  PlacementBreakdown,
  FourSkillPlacement,
  PlacementRecommendation,
  PlacementEvidenceCommand,
  PlacementEvidence,
} from "./types.js";

export interface PlacementPreparation {
  attempt: Attempt | null;
  preview: PlacementPreview | null;
}
