import type {
  MockExamPassage,
  MockExamQuestion,
  MockExamSummary,
  MockExamTask,
} from "../../packages/contracts/testbank.js";

export interface CompiledTestbankForm extends Omit<
  MockExamSummary,
  "questionCount" | "subjectiveTaskCount" | "warningCodes" | "passageKinds"
> {
  questions: (MockExamQuestion & {
    correctOption: string;
    rationale: string | null;
  })[];
  passages: MockExamPassage[];
  subjectiveTasks: MockExamTask[];
  solutionMarkdown: string;
  issues: { code: string; line?: number; question?: string }[];
}

export type AdaptiveRow = {
  content: CompiledTestbankForm;
  answers: Record<string, string>;
  result: unknown;
  progressStage?: number;
};

export function validMockAdaptive(form: CompiledTestbankForm) {
  if (!form.adaptive) return true;
  const expected = [
    { questionCount: 30, advanceCorrect: 18 },
    { questionCount: 40, advanceCorrect: 32 },
    { questionCount: 30, advanceCorrect: null },
  ];
  return (
    form.adaptive.version === "three-stage-practice-v1" &&
    form.adaptive.stages.length === 3 &&
    form.adaptive.stages.every(
      (stage, index) =>
        stage.questionCount === expected[index]!.questionCount &&
        stage.advanceCorrect === expected[index]!.advanceCorrect,
    ) &&
    form.questions.length === 100 &&
    new Set(form.questions.map((question) => question.id)).size === 100 &&
    form.questions.every(
      (question, index) =>
        Number(question.sourceNumber) === index + 1 &&
        question.options.length === 4 &&
        typeof question.rationale === "string" &&
        question.rationale.trim().length > 0,
    )
  );
}

function adaptiveRange(row: AdaptiveRow) {
  const stages = row.content.adaptive?.stages;
  if (!stages) return { start: 0, end: row.content.questions.length };
  const stage = row.progressStage ?? 0;
  const start = stages
    .slice(0, stage)
    .reduce((sum, value) => sum + value.questionCount, 0);
  return { start, end: start + stages[stage]!.questionCount };
}

export function activeMockQuestions(row: AdaptiveRow) {
  const { start, end } = adaptiveRange(row);
  return row.content.questions.slice(row.result ? 0 : start, end);
}

export function gradedMockQuestions(row: AdaptiveRow) {
  return row.content.questions.slice(0, adaptiveRange(row).end);
}

export function visibleMockAnswers(row: AdaptiveRow) {
  if (!row.content.adaptive || row.result) return row.answers;
  const ids = new Set(activeMockQuestions(row).map((question) => question.id));
  return Object.fromEntries(
    Object.entries(row.answers).filter(([id]) => ids.has(id)),
  );
}

export function mergeMockAnswers(
  row: AdaptiveRow,
  answers: Record<string, string>,
) {
  if (!row.content.adaptive) return answers;
  const ids = new Set(activeMockQuestions(row).map((question) => question.id));
  if (Object.keys(answers).some((id) => !ids.has(id))) return null;
  return {
    ...Object.fromEntries(
      Object.entries(row.answers).filter(([id]) => !ids.has(id)),
    ),
    ...answers,
  };
}
