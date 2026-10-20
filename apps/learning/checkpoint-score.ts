import {
  CHECKPOINT_PASS_POLICY,
  type CheckpointScore,
  type CheckpointSkillScore,
} from "../../packages/contracts/course-checkpoint.js";
import type { CheckpointForm } from "./checkpoint-form.js";

export function scoreCheckpoint(
  form: CheckpointForm,
  answers: Record<string, string>,
  assisted: boolean,
): CheckpointScore {
  if (
    form.passPolicy?.version !== CHECKPOINT_PASS_POLICY.version ||
    form.passPolicy.minimumScore !== CHECKPOINT_PASS_POLICY.minimumScore ||
    form.passPolicy.weighting !== CHECKPOINT_PASS_POLICY.weighting ||
    !form.questions.length ||
    form.questions.length > 300 ||
    form.sources.length !== form.questions.length
  )
    throw new Error("Invalid checkpoint scoring snapshot");
  const sources = new Map(
    form.sources.map((source) => [source.questionId, source]),
  );
  const ids = new Set<string>();
  const counts = {
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
  };
  for (const question of form.questions) {
    if (
      ids.has(question.id) ||
      !question.id ||
      question.type !== "choice" ||
      (question.skill !== "reading" && question.skill !== "listening") ||
      sources.get(question.id)?.kind !== question.skill ||
      sources.size !== form.sources.length ||
      question.options?.length !== 4 ||
      question.options.some(
        (option) => typeof option !== "string" || !option.trim(),
      ) ||
      new Set(question.options).size !== question.options.length ||
      !question.options.includes(question.answer)
    )
      throw new Error("Invalid checkpoint scoring question");
    ids.add(question.id);
    const answer = Object.hasOwn(answers, question.id)
      ? answers[question.id]
      : undefined;
    if (
      answer !== undefined &&
      answer !== "" &&
      !question.options.includes(answer)
    )
      throw new Error("Answer is not an offered checkpoint choice");
    const skill = counts[question.skill];
    skill.total++;
    if (answer === question.answer) skill.correct++;
  }
  if (Object.keys(answers).some((id) => !ids.has(id)))
    throw new Error("Answer does not belong to this checkpoint");
  const total = form.questions.length;
  const correct = counts.reading.correct + counts.listening.correct;
  const meetsThreshold = correct * 100 >= total * form.passPolicy.minimumScore;
  const skillScore = (skill: keyof typeof counts): CheckpointSkillScore => {
    const { correct, total } = counts[skill];
    return total
      ? {
          status: "assessed",
          correct,
          total,
          score: Math.round((correct * 100) / total),
        }
      : { status: "unassessed" };
  };
  return {
    score: Math.round((correct * 100) / total),
    correct,
    total,
    meetsThreshold,
    grantEligible: meetsThreshold && !assisted,
    assisted,
    policyVersion: form.passPolicy.version,
    skills: {
      reading: skillScore("reading"),
      listening: skillScore("listening"),
      writing: { status: "unassessed" },
      speaking: { status: "unassessed" },
      typing: { status: "unassessed" },
      handwriting: { status: "unassessed" },
    },
  };
}
