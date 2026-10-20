import type { CheckpointEligibility } from "../../packages/contracts/course-checkpoint.js";
import type { CurriculumRelease } from "../../packages/contracts/curriculum-release.js";

export function checkpointEligibility(
  release: Pick<CurriculumRelease, "id" | "requiredLessonIds">,
  completedLessonIds: readonly string[],
): CheckpointEligibility {
  const required = new Set(release.requiredLessonIds);
  const completed = new Set(completedLessonIds.filter((id) => required.has(id)))
    .size;
  const minimumRequired = Math.ceil((required.size * 7) / 10);
  return {
    releaseId: release.id,
    required: required.size,
    completed,
    minimumRequired,
    eligible: required.size > 0 && completed >= minimumRequired,
    reasons: !required.size
      ? ["no-required-lessons"]
      : completed < minimumRequired
        ? ["insufficient-completions"]
        : [],
  };
}
