import { useEffect, useState } from "react";
import type { Attempt } from "../../../packages/contracts/index.js";
import type { SrsCard, SrsCardState, SrsDeck, SrsReview } from "../../../packages/contracts/srs.js";
import type { ClinicMistakes, ClinicResolution } from "../../../packages/contracts/mistake-clinic.js";
import type {
  PlacementEvidenceCommand,
  PlacementEvidence,
} from "../../../packages/contracts/placement.js";
import type {
  VaultQuery,
  VaultPage,
  VaultResource,
  VaultResourceDetail,
  SupplementalLessonPage,
} from "../../../packages/contracts/vault.js";
import type {
  FoodKind,
  PetActivityKind,
  PetShareCard,
  PetSnapshot,
  PetSpecies,
} from "../../../packages/contracts/pet.js";
import type { LessonSearchResponse } from "../../../packages/contracts/multilingual-search.js";
import type { AdaptiveDailySessionPayload } from "../../../packages/contracts/adaptive-session.js";
import type {
  ConceptMasteryState,
  ConceptNode,
  ConceptEdge,
  RootBridgeRecommendation,
  OnboardingMode,
} from "../../../packages/contracts/mastery-graph.js";
import type {
  LearnerContextFeatures,
  OnboardingEntryPath,
  OnboardingGoal,
  OnboardingProfile,
  PolicySummary,
  RankedRecommendation,
  RecommendationArm,
  RecommenderGuardrailSummary,
  RecommenderLanguage,
} from "../../../packages/contracts/self-evolving-recommender.js";
export type DisplayError = string | Error;
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

type InflightGet = {
  controller: AbortController;
  subscribers: number;
  promise: Promise<unknown>;
};

const inflightGets = new Map<string, InflightGet>();
const AUTH_EXEMPT_401 = new Set(["/me", "/auth/login", "/auth/register", "/auth/logout"]);
const READ_CACHE_TTL_MS = 10_000;
const READ_CACHE_PATHS = new Set(["/courses", "/capabilities", "/tutor/product-help"]);
const readCache = new Map<string, { value: unknown; expiresAt: number }>();

export function clearApiReadCache() {
  readCache.clear();
}

async function executeApiRequest<T>(
  path: string,
  method: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      credentials: "same-origin",
      signal,
      headers: {
        "accept-language": document.documentElement.lang || "en",
        "x-requested-with": "polyglot-web",
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError(0, "CONNECTION_FAILED", "Connection failed");
  }
  let payload: {
    data: T;
    error?: { code: string; message: string };
  };
  try {
    payload = await response.json();
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError(
      response.status,
      "SERVICE_UNAVAILABLE",
      "Service unavailable",
    );
  }
  if (!response.ok) {
    const cleanPath = path.split("?")[0]!;
    if (
      response.status === 401 &&
      !AUTH_EXEMPT_401.has(cleanPath) &&
      typeof window !== "undefined"
    ) {
      inflightGets.clear();
      readCache.clear();
      window.dispatchEvent(
        new CustomEvent("polyglot.auth-expired", { detail: { path } }),
      );
    }
    throw new ApiError(
      response.status,
      payload.error?.code ?? "ERROR",
      payload.error?.message ?? "Connection failed",
    );
  }
  if (
    method !== "GET" &&
    !/\/(?:observations|observation-session|observation-review(?:\/actions)?)$/.test(
      path.split("?")[0]!,
    ) &&
    (/^\/(?:attempts|placement|matchmaking|matches)(?:\/|$)/.test(path) ||
      /^\/courses\/[^/]+\/checkpoint\/attempts$/.test(path))
  )
    window.dispatchEvent(new Event("polyglot.assessment-change"));
  return payload.data;
}

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted) {
    throw signal.reason instanceof Error
      ? signal.reason
      : Object.assign(new Error("The operation was aborted."), { name: "AbortError" });
  }
  if (method !== "GET" || body !== undefined) {
    readCache.clear();
    return executeApiRequest<T>(path, method, body, signal);
  }
  const cleanPath = path.split("?")[0]!;
  const cacheable = READ_CACHE_PATHS.has(cleanPath);
  const key = `${document.documentElement.lang || "en"}::${path}`;
  if (cacheable) {
    const cached = readCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
    if (cached) readCache.delete(key);
  }
  let entry = inflightGets.get(key);
  if (!entry) {
    const controller = new AbortController();
    const current: InflightGet = {
      controller,
      subscribers: 0,
      promise: executeApiRequest<T>(path, "GET", undefined, controller.signal)
        .then((data) => {
          if (cacheable) {
            readCache.set(key, { value: data, expiresAt: Date.now() + READ_CACHE_TTL_MS });
          }
          return data;
        })
        .finally(() => {
          if (inflightGets.get(key) === current) inflightGets.delete(key);
        }),
    };
    inflightGets.set(key, current);
    entry = current;
  }
  entry.subscribers++;
  let cleaned = false;
  const detach = () => {
    if (cleaned) return;
    cleaned = true;
    entry!.subscribers--;
    if (entry!.subscribers <= 0) {
      if (inflightGets.get(key) === entry) inflightGets.delete(key);
      entry!.controller.abort(signal?.reason);
    }
  };
  if (!signal) {
    try {
      return (await entry.promise) as T;
    } finally {
      detach();
    }
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      detach();
      reject(
        signal.reason instanceof Error
          ? signal.reason
          : Object.assign(new Error("The operation was aborted."), { name: "AbortError" }),
      );
    };
    signal.addEventListener("abort", onAbort, { once: true });
    (entry!.promise as Promise<T>).then(
      (val) => {
        signal.removeEventListener("abort", onAbort);
        detach();
        resolve(val);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        detach();
        reject(err);
      },
    );
  });
}
export function useData<T>(path: string, revision = 0) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState<DisplayError>(""),
    [loading, setLoading] = useState(true),
    [retryBump, setRetryBump] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    if (!path) {
      setData(null);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    api<T>(path, "GET", undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if ((e as any)?.name !== "AbortError" && !controller.signal.aborted) setError(e);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, revision, retryBump]);
  const onRetry = () => setRetryBump((n) => n + 1);
  return { data, error, loading, onRetry };
}

export function vaultQueryPath(query: VaultQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && !value.length)
    )
      continue;
    let serialized = Array.isArray(value) ? value.join(",") : String(value);
    if (key === "q" && typeof value === "string") {
      serialized = value.trim().slice(0, 160);
    }
    if (key === "pageSize") {
      const ps = Number(value);
      serialized = String(
        Math.min(100, Math.max(1, Number.isFinite(ps) ? ps : 20)),
      );
    }
    params.set(key, serialized);
  }
  return `/vault${params.size ? `?${params}` : ""}`;
}
export const searchVault = (query: VaultQuery = {}, signal?: AbortSignal) =>
  api<VaultPage>(vaultQueryPath(query), "GET", undefined, signal);
export const getVaultResource = (id: string, signal?: AbortSignal) =>
  api<VaultResourceDetail>(
    `/vault/${encodeURIComponent(id)}`,
    "GET",
    undefined,
    signal,
  );
export const useVaultCatalog = (query: VaultQuery = {}, revision = 0) =>
  useData<VaultPage>(vaultQueryPath(query), revision);
export const getSupplementalLessons = (
  courseId: string,
  page = 1,
  pageSize = 8,
  signal?: AbortSignal,
) =>
  api<SupplementalLessonPage>(
    `/courses/${encodeURIComponent(courseId)}/supplemental-lessons?page=${page}&pageSize=${pageSize}`,
    "GET",
    undefined,
    signal,
  );

export const startFourSkillPlacement = (
  courseId: string,
  options: { retakeOf?: string; previewId?: string } = {},
  signal?: AbortSignal,
) => api<Attempt>("/placement", "POST", { courseId, ...options }, signal);
export const savePlacementEvidence = (
  attemptId: string,
  section: "speaking" | "handwriting",
  command: PlacementEvidenceCommand,
  signal?: AbortSignal,
) =>
  api<PlacementEvidence>(
    `/attempts/${encodeURIComponent(attemptId)}/placement/${section}`,
    "PUT",
    command,
    signal,
  );
export const getPlacementEvidence = (attemptId: string, signal?: AbortSignal) =>
  api<Partial<Record<"speaking" | "handwriting", PlacementEvidence>>>(
    `/attempts/${encodeURIComponent(attemptId)}/placement/evidence`,
    "GET",
    undefined,
    signal,
  );
export interface PlacementCapabilities {
  recordingConsentRequired: boolean;
  recognitionAvailable: boolean;
  pronunciationAvailable: boolean;
  pronunciationRequiresHumanCalibration: boolean;
  speakingMayBeSkipped: boolean;
  rawRecordingsPersisted: boolean;
}
export const getPlacementCapabilities = (signal?: AbortSignal) =>
  api<PlacementCapabilities>("/placement/capabilities", "GET", undefined, signal);

export function getSrsDeck(
  courseId?: string,
  limit = 12,
  signal?: AbortSignal,
  options?: { cram?: boolean; includeSuspended?: boolean },
) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (courseId) query.set("courseId", courseId);
  if (options?.cram) query.set("cram", "1");
  if (options?.includeSuspended) query.set("includeSuspended", "1");
  return api<SrsDeck>(`/srs/deck?${query}`, "GET", undefined, signal);
}
export const reviewSrsCard = (command: SrsReview, signal?: AbortSignal) =>
  api<SrsCard>("/srs/review", "POST", command, signal);
export const undoSrsReview = (signal?: AbortSignal) =>
  api<{ undone: boolean; itemId: string; card: SrsCard }>("/srs/review/undo", "POST", {}, signal);
export const setSrsCardState = (
  itemId: string,
  state: SrsCardState,
  signal?: AbortSignal,
) => api<{ itemId: string; state: SrsCardState; buriedUntil: string | null }>(`/srs/cards/${encodeURIComponent(itemId)}/state`, "POST", { state }, signal);
export function getClinicMistakes(language?: string, limit = 20, signal?: AbortSignal, filters?: { skill?: string; sourceType?: string }) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (language) query.set("language", language);
  if (filters?.skill) query.set("skill", filters.skill);
  if (filters?.sourceType) query.set("sourceType", filters.sourceType);
  return api<ClinicMistakes>(`/clinic/mistakes?${query}`, "GET", undefined, signal);
}
export const resolveClinicMistake = (id: string, signal?: AbortSignal) =>
  api<ClinicResolution>(`/clinic/mistakes/${encodeURIComponent(id)}/resolve`, "POST", {}, signal);
export const bulkResolveClinicMistakes = (ids: string[], signal?: AbortSignal) =>
  api<{ resolvedCount: number; totalRequested: number }>("/clinic/mistakes/bulk-resolve", "POST", { ids }, signal);

export const getPetSnapshot = (signal?: AbortSignal) =>
  api<PetSnapshot>("/pet", "GET", undefined, signal);

export const adoptPet = (
  input: { species: PetSpecies; petName: string },
  signal?: AbortSignal,
) => api<PetSnapshot>("/pet/adopt", "POST", input, signal);

export const adoptAdditionalPet = (
  input: { species: PetSpecies; petName: string; setActive?: boolean },
  signal?: AbortSignal,
) => api<PetSnapshot>("/pet/collection/adopt", "POST", input, signal);

export const switchActivePet = (
  input: { species?: PetSpecies; petId?: string },
  signal?: AbortSignal,
) => api<PetSnapshot>("/pet/active", "POST", input, signal);

export const claimPetMission = (
  input: { missionId: string; periodKey: string; requestId: string },
  signal?: AbortSignal,
) => api<PetSnapshot>("/pet/missions/claim", "POST", input, signal);

export const feedPet = (
  input: { foodKind: FoodKind; requestId: string },
  signal?: AbortSignal,
) => api<PetSnapshot>("/pet/feed", "POST", input, signal);

export const sharePetMilestone = (
  input: { courseLanguage?: string; streakDays?: number } = {},
  signal?: AbortSignal,
) =>
  api<{ snapshot: PetSnapshot; shareCard: PetShareCard; credited: boolean }>(
    "/pet/share",
    "POST",
    input,
    signal,
  );

export const recordPetActivity = (
  input: { kind: PetActivityKind; roundsCompleted: number; requestId: string },
  signal?: AbortSignal,
) =>
  api<{ snapshot: PetSnapshot; credited: boolean }>(
    "/pet/activity",
    "POST",
    input,
    signal,
  );

export function searchLessons(
  q: string,
  language?: string,
  limit = 12,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ q, limit: String(limit) });
  if (language) query.set("language", language);
  return api<LessonSearchResponse>(`/lessons/search?${query}`, "GET", undefined, signal);
}

export function getAdaptiveDailySession(
  language?: "en" | "zh" | "vi",
  signal?: AbortSignal,
) {
  const query = language ? `?language=${encodeURIComponent(language)}` : "";
  return api<AdaptiveDailySessionPayload>(`/adaptive/daily-session${query}`, "GET", undefined, signal);
}

export function getAdaptiveMastery(
  language?: "en" | "zh" | "vi",
  lessonId?: string,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams();
  if (language) query.set("language", language);
  if (lessonId) query.set("lessonId", lessonId);
  const qs = query.size ? `?${query}` : "";
  return api<{
    onboardingMode: OnboardingMode;
    nodes: ConceptNode[];
    edges: ConceptEdge[];
    states: Record<string, ConceptMasteryState>;
    activeBridges: RootBridgeRecommendation[];
  }>(`/adaptive/mastery${qs}`, "GET", undefined, signal);
}

export function completeAdaptiveDailySession(
  input: {
    sessionId: string;
    language?: "en" | "zh" | "vi";
    conceptId?: string;
    accuracy?: number;
  },
  signal?: AbortSignal,
) {
  return api<{
    completed: boolean;
    sessionId: string;
    petCredited: boolean;
    day: string;
    weekKey: string;
  }>("/adaptive/daily-session/complete", "POST", input, signal);
}

export interface LearningNote {
  targetKind: "lesson" | "vault" | "general";
  targetId: string;
  content: string;
  updatedAt: string;
}

export function getNotes(
  targetKind?: "lesson" | "vault" | "general",
  targetId?: string,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams();
  if (targetKind) query.set("targetKind", targetKind);
  if (targetId) query.set("targetId", targetId);
  const qs = query.size ? `?${query}` : "";
  return api<LearningNote[]>(`/notes${qs}`, "GET", undefined, signal);
}

export const saveNote = (
  input: { targetKind: "lesson" | "vault" | "general"; targetId: string; content: string },
  signal?: AbortSignal,
) => api<LearningNote>("/notes", "PUT", input, signal);

export const deleteNote = (
  targetKind: "lesson" | "vault" | "general",
  targetId: string,
  signal?: AbortSignal,
) => api<{ deleted: boolean }>(`/notes/${encodeURIComponent(targetKind)}/${encodeURIComponent(targetId)}`, "DELETE", undefined, signal);

export interface StudyAnalyticsPayload {
  range: "30d" | "90d" | "365d";
  streak: number;
  freezeAvailable: number;
  lastFreezeDay: string | null;
  heatmap: Array<{ day: string; count: number; intensity: 0 | 1 | 2 | 3 | 4 }>;
  skills: Record<string, { accuracy: number; count: number }>;
  serverTime: string;
}

export const getStudyAnalytics = (range: "30d" | "90d" | "365d" = "90d", signal?: AbortSignal) =>
  api<StudyAnalyticsPayload>(`/analytics/study?range=${range}`, "GET", undefined, signal);

export const streakFreeze = (action: "use" | "claim" = "use", signal?: AbortSignal) =>
  api<{ availableCount: number; lastUsedDay: string | null; activeToday?: boolean }>(
    "/streak/freeze",
    "POST",
    { action },
    signal,
  );

export const exportMyData = (signal?: AbortSignal) =>
  api<{
    exportedAt: string;
    userId: string;
    enrollments: unknown[];
    history: unknown[];
    notes: LearningNote[];
    srsCards: Array<{ item_id: string; card: SrsCard; due_at: string; state?: string }>;
    pet: { species: string; pet_name: string; bond_xp: number } | null;
  }>("/me/export", "GET", undefined, signal);

export const getMySessions = (signal?: AbortSignal) =>
  api<Array<{ id: string; createdAt: string; lastSeenAt?: string; userAgent?: string; current?: boolean }>>("/me/sessions", "GET", undefined, signal);

export const revokeMySession = (id: string, signal?: AbortSignal) =>
  api<{ revoked: boolean }>(`/me/sessions/${encodeURIComponent(id)}`, "DELETE", undefined, signal);

export const changeMyPassword = (
  input: { currentPassword: string; newPassword: string },
  signal?: AbortSignal,
) => api<{ changed: boolean }>("/me/password", "POST", input, signal);

export function reportContentQuality(
  input: {
    contentKind: "lesson" | "question" | "vault" | "testbank";
    contentId: string;
    reason: string;
  },
  signal?: AbortSignal,
) {
  return api<{ reported: boolean; duplicate: boolean }>(
    "/content-quality/report",
    "POST",
    input,
    signal,
  );
}

export interface OnboardingProfilePayload {
  profile: OnboardingProfile;
  needsOnboarding: boolean;
  enrollmentCount: number;
}

export interface WayfindingMilestone {
  id: string;
  title: Record<string, string>;
  level: number;
  minutes: number;
  completed: boolean;
  current: boolean;
}

export interface NextRecommendationsPayload {
  language: RecommenderLanguage;
  whereAmI: {
    stageLabel: string;
    overallMasteryPct: number;
    completedLessons: number;
    totalLessons: number;
    skills: Array<{ channel: string; accuracyPct: number; samples: number }>;
  };
  activeTrack: {
    courseId: string;
    currentLessonTitle: Record<string, string> | null;
    milestones: WayfindingMilestone[];
  };
  bestNextAction: RankedRecommendation | null;
  alternatives: RankedRecommendation[];
  guardrails: RecommenderGuardrailSummary;
  context: LearnerContextFeatures;
  policySummary: PolicySummary;
  onboardingProfile: OnboardingProfile;
}

export const getOnboardingProfile = (signal?: AbortSignal) =>
  api<OnboardingProfilePayload>("/onboarding/profile", "GET", undefined, signal);

export const saveOnboardingProfile = (
  input: {
    targetLanguage: RecommenderLanguage;
    goal: OnboardingGoal;
    dailyMinutes: number;
    entryPath: OnboardingEntryPath;
  },
  signal?: AbortSignal,
) =>
  api<{
    profile: OnboardingProfile;
    onboardingMode: OnboardingMode;
    autoEnrolledCourseId: string | null;
  }>("/onboarding/profile", "PUT", input, signal);

export const getNextRecommendations = (
  language?: RecommenderLanguage,
  signal?: AbortSignal,
) => {
  const qs = language ? `?language=${encodeURIComponent(language)}` : "";
  return api<NextRecommendationsPayload>(`/recommendations/next${qs}`, "GET", undefined, signal);
};

export interface VaultProgressItem {
  resourceId: string;
  sectionIndex: number;
  totalSections: number;
  percent: number;
  completed: boolean;
  lastReadAt: string;
}

export interface VaultReadingPack {
  id: string;
  title: string;
  language: VaultResource["language"];
  levelBand: string;
  category: VaultResource["category"];
  totalMinutes: number;
  itemCount: number;
  items: VaultResource[];
}

export interface VaultRecommendationsPayload {
  language: "en" | "zh" | "vi";
  learnerLevelBand: string;
  continueReading: Array<{ resource: VaultResource; progress: VaultProgressItem }>;
  recommendedForLevel: VaultResource[];
  readingPacks: VaultReadingPack[];
}

export const getVaultProgress = (signal?: AbortSignal) =>
  api<{ items: VaultProgressItem[] }>("/vault/progress", "GET", undefined, signal);

export const saveVaultProgress = (
  resourceId: string,
  input: {
    sectionIndex: number;
    totalSections: number;
    percent: number;
    completed?: boolean;
    language?: "en" | "zh" | "vi";
  },
  signal?: AbortSignal,
) =>
  api<{ item: VaultProgressItem }>(
    `/vault/progress/${encodeURIComponent(resourceId)}`,
    "PUT",
    input,
    signal,
  );

export const getVaultRecommendations = (
  language?: "en" | "zh" | "vi",
  signal?: AbortSignal,
) => {
  const qs = language ? `?language=${encodeURIComponent(language)}` : "";
  return api<VaultRecommendationsPayload>(`/vault/recommendations${qs}`, "GET", undefined, signal);
};

export const saveMinedCardToSrs = (
  input: {
    term: string;
    meaning: string;
    language: "en" | "zh" | "vi";
    pinyin?: string;
    contextSentence?: string;
    sourceId?: string;
  },
  signal?: AbortSignal,
) =>
  api<{ card: unknown; created: boolean }>("/srs/cards/mine", "POST", input, signal);

export const sendRecommendationFeedback = (
  input: {
    language?: RecommenderLanguage;
    arm: RecommendationArm;
    itemId?: string;
    completed: boolean;
    skipped?: boolean;
    accuracy?: number;
    responseTimeMs?: number;
    lapsesDelta?: number;
    context?: Partial<LearnerContextFeatures>;
  },
  signal?: AbortSignal,
) =>
  api<{ updated: boolean; policySummary: PolicySummary | null }>(
    "/recommendations/feedback",
    "POST",
    input,
    signal,
  );
