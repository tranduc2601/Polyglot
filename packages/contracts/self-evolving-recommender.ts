export const RECOMMENDATION_ARMS = [
  "fsrs_due_review",
  "next_curriculum_lesson",
  "mistake_clinic_rescue",
  "root_bridge_repair",
  "vault_graded_reading",
] as const;

export type RecommendationArm = (typeof RECOMMENDATION_ARMS)[number];
export type RecommenderLanguage = "en" | "zh" | "vi";
export type OnboardingGoal =
  | "daily"
  | "communication"
  | "academic"
  | "exam"
  | "workplace";
export type OnboardingEntryPath = "zero_start" | "placement";

export interface OnboardingProfile {
  targetLanguage: RecommenderLanguage;
  goal: OnboardingGoal;
  dailyMinutes: number;
  entryPath: OnboardingEntryPath;
  completedAt: string | null;
}

export interface LearnerContextFeatures {
  isBeginner: number; // 0 or 1
  dueLoadRatio: number; // 0..1
  errorPressure: number; // 0..1
  timeBudgetRatio: number; // 0..1 (normalized dailyMinutes / 30)
  recencyGapRatio: number; // 0..1 (normalized absenceDays / 7)
}

export interface RecommendationCandidate {
  id: string;
  arm: RecommendationArm;
  title: Record<RecommenderLanguage, string>;
  route: string;
  estimatedMinutes: number;
  minLevel: number;
  prerequisitesSatisfied: boolean;
  urgencyScore: number; // 0..1 deterministic domain priority
  courseId?: string;
  lessonId?: string;
  resourceId?: string;
  conceptId?: string;
  reasonHint?: Record<RecommenderLanguage, string>;
}

export interface ArmPosterior {
  alpha: number;
  beta: number;
  weights: [number, number, number, number, number];
  samples: number;
}

export interface RecommenderPolicyState {
  version: 1;
  totalOutcomes: number;
  arms: Record<RecommendationArm, ArmPosterior>;
  recentArms: RecommendationArm[];
  recentItemIds: string[];
  updatedAt: string;
}

export interface RecommendationOutcomeSignal {
  arm: RecommendationArm;
  itemId?: string;
  completed: boolean;
  skipped?: boolean;
  accuracy?: number; // 0..1
  responseTimeMs?: number;
  retentionFollowUp?: number; // 0..1
  lapsesDelta?: number;
  context: LearnerContextFeatures;
}

export interface RankedRecommendation {
  candidate: RecommendationCandidate;
  score: number;
  posteriorMean: number;
  explored: boolean;
  reason: Record<RecommenderLanguage, string>;
}

export interface RecommenderGuardrailSummary {
  sparseFallbackActive: boolean;
  explorationRate: number;
  filteredByPrerequisites: number;
  filteredByZeroStartGate: number;
  antiRepetitionApplied: boolean;
}

export interface PolicySummary {
  totalOutcomes: number;
  mode: "deterministic_fallback" | "self_evolving_bandit";
  armMeans: Record<RecommendationArm, number>;
  topArm: RecommendationArm;
}

export const SPARSE_FALLBACK_OUTCOME_THRESHOLD = 5;
export const MAX_EXPLORATION_RATE = 0.15;
const FORGETTING_FACTOR = 0.97;
const LEARNING_RATE = 0.12;
const WEIGHT_BOUND = 1.5;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function defaultArmPosterior(arm: RecommendationArm): ArmPosterior {
  const priorAlpha: Record<RecommendationArm, number> = {
    fsrs_due_review: 2.6,
    next_curriculum_lesson: 2.8,
    mistake_clinic_rescue: 2.2,
    root_bridge_repair: 2.4,
    vault_graded_reading: 2.0,
  };
  return {
    alpha: priorAlpha[arm],
    beta: 1.5,
    weights: [0, 0, 0, 0, 0],
    samples: 0,
  };
}

export function defaultPolicyState(nowIso = new Date().toISOString()): RecommenderPolicyState {
  return {
    version: 1,
    totalOutcomes: 0,
    arms: {
      fsrs_due_review: defaultArmPosterior("fsrs_due_review"),
      next_curriculum_lesson: defaultArmPosterior("next_curriculum_lesson"),
      mistake_clinic_rescue: defaultArmPosterior("mistake_clinic_rescue"),
      root_bridge_repair: defaultArmPosterior("root_bridge_repair"),
      vault_graded_reading: defaultArmPosterior("vault_graded_reading"),
    },
    recentArms: [],
    recentItemIds: [],
    updatedAt: nowIso,
  };
}

export function normalizePolicyState(raw: unknown): RecommenderPolicyState {
  const base = defaultPolicyState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<RecommenderPolicyState>;
  const arms = { ...base.arms };
  for (const arm of RECOMMENDATION_ARMS) {
    const incoming = obj.arms?.[arm];
    if (incoming && typeof incoming === "object") {
      const w = Array.isArray(incoming.weights) ? incoming.weights : [0, 0, 0, 0, 0];
      arms[arm] = {
        alpha: clamp(Number(incoming.alpha ?? base.arms[arm].alpha), 0.5, 500),
        beta: clamp(Number(incoming.beta ?? base.arms[arm].beta), 0.5, 500),
        weights: [
          clamp(Number(w[0] ?? 0), -WEIGHT_BOUND, WEIGHT_BOUND),
          clamp(Number(w[1] ?? 0), -WEIGHT_BOUND, WEIGHT_BOUND),
          clamp(Number(w[2] ?? 0), -WEIGHT_BOUND, WEIGHT_BOUND),
          clamp(Number(w[3] ?? 0), -WEIGHT_BOUND, WEIGHT_BOUND),
          clamp(Number(w[4] ?? 0), -WEIGHT_BOUND, WEIGHT_BOUND),
        ],
        samples: Math.max(0, Math.trunc(Number(incoming.samples ?? 0))),
      };
    }
  }
  return {
    version: 1,
    totalOutcomes: Math.max(0, Math.trunc(Number(obj.totalOutcomes ?? 0))),
    arms,
    recentArms: Array.isArray(obj.recentArms)
      ? obj.recentArms.filter((a): a is RecommendationArm =>
          RECOMMENDATION_ARMS.includes(a as RecommendationArm),
        ).slice(-6)
      : [],
    recentItemIds: Array.isArray(obj.recentItemIds)
      ? obj.recentItemIds.filter((id): id is string => typeof id === "string").slice(-10)
      : [],
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : base.updatedAt,
  };
}

export function contextToVector(
  ctx: LearnerContextFeatures,
): [number, number, number, number, number] {
  return [
    clamp(ctx.isBeginner, 0, 1),
    clamp(ctx.dueLoadRatio, 0, 1),
    clamp(ctx.errorPressure, 0, 1),
    clamp(ctx.timeBudgetRatio, 0, 1),
    clamp(ctx.recencyGapRatio, 0, 1),
  ];
}

export function computeOutcomeReward(signal: RecommendationOutcomeSignal): number {
  if (signal.skipped) return 0.05;
  const base = signal.completed ? 0.45 : 0.12;
  const acc = clamp(signal.accuracy ?? (signal.completed ? 0.8 : 0.4), 0, 1);
  const retention = clamp(signal.retentionFollowUp ?? acc, 0, 1);
  const lapsePenalty = Math.min(2, Math.max(0, signal.lapsesDelta ?? 0)) * 0.1;
  const speedBonus =
    signal.responseTimeMs !== undefined &&
    signal.responseTimeMs > 0 &&
    signal.responseTimeMs <= 12_000
      ? 0.1
      : 0.03;
  return clamp(base + 0.3 * acc + 0.15 * retention + speedBonus - lapsePenalty, 0, 1);
}

export function updatePolicyFromOutcome(
  current: RecommenderPolicyState,
  signal: RecommendationOutcomeSignal,
  nowIso = new Date().toISOString(),
): RecommenderPolicyState {
  const prev = normalizePolicyState(current);
  const reward = computeOutcomeReward(signal);
  const vec = contextToVector(signal.context);
  const armState = prev.arms[signal.arm];

  const decayedAlpha = 1 + FORGETTING_FACTOR * Math.max(0, armState.alpha - 1);
  const decayedBeta = 1 + FORGETTING_FACTOR * Math.max(0, armState.beta - 1);
  const predictedMean = decayedAlpha / (decayedAlpha + decayedBeta);
  const advantage = reward - predictedMean;

  const nextWeights: [number, number, number, number, number] = [
    clamp(armState.weights[0] + LEARNING_RATE * advantage * vec[0], -WEIGHT_BOUND, WEIGHT_BOUND),
    clamp(armState.weights[1] + LEARNING_RATE * advantage * vec[1], -WEIGHT_BOUND, WEIGHT_BOUND),
    clamp(armState.weights[2] + LEARNING_RATE * advantage * vec[2], -WEIGHT_BOUND, WEIGHT_BOUND),
    clamp(armState.weights[3] + LEARNING_RATE * advantage * vec[3], -WEIGHT_BOUND, WEIGHT_BOUND),
    clamp(armState.weights[4] + LEARNING_RATE * advantage * vec[4], -WEIGHT_BOUND, WEIGHT_BOUND),
  ];

  const nextArm: ArmPosterior = {
    alpha: clamp(decayedAlpha + reward, 0.5, 500),
    beta: clamp(decayedBeta + (1 - reward), 0.5, 500),
    weights: nextWeights,
    samples: armState.samples + 1,
  };

  return {
    version: 1,
    totalOutcomes: prev.totalOutcomes + 1,
    arms: {
      ...prev.arms,
      [signal.arm]: nextArm,
    },
    recentArms: [...prev.recentArms, signal.arm].slice(-6),
    recentItemIds: signal.itemId
      ? [...prev.recentItemIds, signal.itemId].slice(-10)
      : prev.recentItemIds,
    updatedAt: nowIso,
  };
}

function defaultReasonForArm(arm: RecommendationArm): Record<RecommenderLanguage, string> {
  switch (arm) {
    case "fsrs_due_review":
      return {
        vi: "Thẻ FSRS-5 sắp giảm khả năng nhớ, ôn ngay để giữ bền vững.",
        en: "FSRS-5 predicts memory decay soon — quick recall locks it in.",
        zh: "FSRS-5 预测记忆即将衰减，趁热复习最省力。",
      };
    case "mistake_clinic_rescue":
      return {
        vi: "Gỡ cụm lỗi sai gần đây giúp tăng điểm chính xác nhanh nhất.",
        en: "Targets your recent error cluster for immediate accuracy lift.",
        zh: "针对近期高频错题簇进行急救，快速提升准确率。",
      };
    case "root_bridge_repair":
      return {
        vi: "Củng cố khái niệm gốc để mở khóa trôi chảy các bài kế tiếp.",
        en: "Repairs a prerequisite concept blocking upcoming lessons.",
        zh: "巩固前置核心概念，让后续课程更顺畅。",
      };
    case "vault_graded_reading":
      return {
        vi: "Bài đọc phân cấp vừa sức giúp tăng vốn từ trong ngữ cảnh thật.",
        en: "Level-matched reading builds real-world comprehension smoothly.",
        zh: "难度匹配的精读材料，在真实语境中自然巩固词汇。",
      };
    default:
      return {
        vi: "Bước tiến tối ưu tiếp theo trên lộ trình mục tiêu của bạn.",
        en: "Next optimal milestone along your active study track.",
        zh: "沿着当前学习路径推进的最佳下一步。",
      };
  }
}

function deterministicUnitRandom(seed: number, index: number): number {
  const x = Math.sin(seed * 9301 + index * 49297 + 233) * 10000;
  return x - Math.floor(x);
}

export function summarizePolicy(policy: RecommenderPolicyState): PolicySummary {
  const armMeans = {} as Record<RecommendationArm, number>;
  let topArm: RecommendationArm = "next_curriculum_lesson";
  let topMean = -1;
  for (const arm of RECOMMENDATION_ARMS) {
    const a = policy.arms[arm];
    const mean = Number((a.alpha / (a.alpha + a.beta)).toFixed(4));
    armMeans[arm] = mean;
    if (mean > topMean) {
      topMean = mean;
      topArm = arm;
    }
  }
  return {
    totalOutcomes: policy.totalOutcomes,
    mode:
      policy.totalOutcomes < SPARSE_FALLBACK_OUTCOME_THRESHOLD
        ? "deterministic_fallback"
        : "self_evolving_bandit",
    armMeans,
    topArm,
  };
}

export function rankRecommendations(input: {
  candidates: readonly RecommendationCandidate[];
  policy: RecommenderPolicyState;
  context: LearnerContextFeatures;
  learnerLevel: number;
  zeroStartLocked: boolean;
  cohortPriors?: Partial<Record<RecommendationArm, { alpha: number; beta: number }>>;
  explorationRate?: number;
  seed?: number;
}): {
  ranked: RankedRecommendation[];
  guardrails: RecommenderGuardrailSummary;
} {
  const policy = normalizePolicyState(input.policy);
  const vec = contextToVector(input.context);
  const explorationRate = clamp(input.explorationRate ?? 0.1, 0, MAX_EXPLORATION_RATE);
  const sparseFallbackActive = policy.totalOutcomes < SPARSE_FALLBACK_OUTCOME_THRESHOLD;

  let filteredByPrerequisites = 0;
  let filteredByZeroStartGate = 0;

  const eligible: RecommendationCandidate[] = [];
  for (const candidate of input.candidates) {
    if (!candidate.prerequisitesSatisfied) {
      filteredByPrerequisites++;
      continue;
    }
    if (input.zeroStartLocked && candidate.minLevel > 1) {
      filteredByZeroStartGate++;
      continue;
    }
    if (candidate.minLevel > Math.max(1, input.learnerLevel + 1)) {
      filteredByPrerequisites++;
      continue;
    }
    eligible.push(candidate);
  }

  let antiRepetitionApplied = false;
  const lastTwoArms = policy.recentArms.slice(-2);
  const recentItemSet = new Set(policy.recentItemIds.slice(-4));
  const seed = input.seed ?? policy.totalOutcomes + 17;

  const scored: RankedRecommendation[] = eligible.map((candidate, idx) => {
    const armState = policy.arms[candidate.arm];
    const cohort = input.cohortPriors?.[candidate.arm];
    const effAlpha = armState.alpha + (cohort ? Math.max(0, cohort.alpha - 1) * 0.25 : 0);
    const effBeta = armState.beta + (cohort ? Math.max(0, cohort.beta - 1) * 0.25 : 0);
    const posteriorMean = effAlpha / (effAlpha + effBeta);

    let contextDot = 0;
    for (let i = 0; i < 5; i++) {
      contextDot += armState.weights[i]! * vec[i]!;
    }
    const contextLift = Math.tanh(contextDot) * 0.22;

    let repetitionPenalty = 0;
    if (eligible.length > 1) {
      if (recentItemSet.has(candidate.id)) {
        repetitionPenalty += 0.22;
        antiRepetitionApplied = true;
      }
      if (lastTwoArms.length === 2 && lastTwoArms[0] === candidate.arm && lastTwoArms[1] === candidate.arm) {
        repetitionPenalty += 0.16;
        antiRepetitionApplied = true;
      }
    }

    let explored = false;
    let explorationBonus = 0;
    if (!sparseFallbackActive && explorationRate > 0) {
      const u = deterministicUnitRandom(seed, idx);
      if (u < explorationRate) {
        explored = true;
        // Bounded UCB-style optimism towards under-sampled arms
        explorationBonus = clamp(0.18 / Math.sqrt(1 + armState.samples), 0.02, 0.18);
      }
    }

    const baseScore = sparseFallbackActive
      ? candidate.urgencyScore * 0.72 + posteriorMean * 0.28
      : candidate.urgencyScore * 0.35 + posteriorMean * 0.50 + contextLift + explorationBonus;

    const finalScore = Number(Math.max(0, baseScore - repetitionPenalty).toFixed(4));
    return {
      candidate,
      score: finalScore,
      posteriorMean: Number(posteriorMean.toFixed(4)),
      explored,
      reason: candidate.reasonHint ?? defaultReasonForArm(candidate.arm),
    };
  });

  scored.sort((a, b) => b.score - a.score || b.candidate.urgencyScore - a.candidate.urgencyScore);

  return {
    ranked: scored,
    guardrails: {
      sparseFallbackActive,
      explorationRate: sparseFallbackActive ? 0 : explorationRate,
      filteredByPrerequisites,
      filteredByZeroStartGate,
      antiRepetitionApplied,
    },
  };
}
