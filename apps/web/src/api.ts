import { useEffect, useState } from "react";
import type { Attempt, Locale, User } from "../../../packages/contracts/index.js";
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
import type {
  GrammarLanguage,
  GrammarLevel,
  GrammarPoint,
} from "../../../packages/contracts/grammar.js";
import type {
  UserDocDetail,
  UserDocLanguageInput,
  UserDocPushSrsResult,
  UserDocQuizSubmitResult,
  UserDocSummary,
  UserDocWritingSubmitResult,
} from "../../../packages/contracts/user-docs.js";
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

export interface ApiRequestOptions {
  headers?: Record<string, string>;
  idempotencyKey?: string;
  maxRetries?: number;
  attemptTimeoutMs?: number;
}

export interface ApiRetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  maxRetryAfterMs: number;
  attemptTimeoutMs: number;
  budgetWindowMs: number;
  budgetRatio: number;
  budgetMinRetries: number;
  now: () => number;
  random: () => number;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
}

const inflightGets = new Map<string, InflightGet>();
const AUTH_EXEMPT_401 = new Set(["/me", "/auth/login", "/auth/register", "/auth/logout"]);
const READ_CACHE_TTL_MS = 10_000;
const READ_CACHE_PATHS = new Set(["/courses", "/capabilities", "/tutor/product-help"]);
const readCache = new Map<string, { value: unknown; expiresAt: number }>();
const TRANSIENT_RETRY_STATUSES = new Set([429, 502, 503, 504]);
const SAFE_RETRY_METHODS = new Set(["GET", "HEAD"]);

function createAbortError(reason?: unknown): Error {
  if (reason instanceof Error) return reason;
  return Object.assign(new Error("The operation was aborted."), { name: "AbortError" });
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(createAbortError(signal.reason));
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError(signal?.reason));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

const DEFAULT_RETRY_CONFIG: ApiRetryConfig = {
  maxRetries: 2,
  baseDelayMs: 350,
  maxDelayMs: 4000,
  maxRetryAfterMs: 8000,
  attemptTimeoutMs: 15_000,
  budgetWindowMs: 60_000,
  budgetRatio: 0.2,
  budgetMinRetries: 3,
  now: () => Date.now(),
  random: () => Math.random(),
  sleep: defaultSleep,
};

let retryConfig: ApiRetryConfig = { ...DEFAULT_RETRY_CONFIG };
let requestTimestamps: number[] = [];
let retryTimestamps: number[] = [];
let reconnectingCount = 0;
let maintenanceActive = false;

export function setApiRetryConfigForTests(overrides?: Partial<ApiRetryConfig> | null) {
  retryConfig = overrides ? { ...DEFAULT_RETRY_CONFIG, ...overrides } : { ...DEFAULT_RETRY_CONFIG };
  requestTimestamps = [];
  retryTimestamps = [];
  reconnectingCount = 0;
  maintenanceActive = false;
}

export function clearApiReadCache() {
  readCache.clear();
}

function emitNetworkStatus(reconnecting: boolean, maintenance: boolean) {
  if (
    typeof window !== "undefined" &&
    typeof window.dispatchEvent === "function" &&
    typeof CustomEvent === "function"
  ) {
    window.dispatchEvent(
      new CustomEvent("polyglot:network-status", {
        detail: { reconnecting, maintenance },
      }),
    );
  }
}

function pruneBudgetWindow(nowMs: number) {
  const cutoff = nowMs - retryConfig.budgetWindowMs;
  while (requestTimestamps.length > 0 && requestTimestamps[0]! < cutoff) {
    requestTimestamps.shift();
  }
  while (retryTimestamps.length > 0 && retryTimestamps[0]! < cutoff) {
    retryTimestamps.shift();
  }
}

function recordRequestForBudget() {
  const nowMs = retryConfig.now();
  pruneBudgetWindow(nowMs);
  requestTimestamps.push(nowMs);
}

function consumeRetryBudget(): boolean {
  const nowMs = retryConfig.now();
  pruneBudgetWindow(nowMs);
  const allowed = Math.max(
    retryConfig.budgetMinRetries,
    Math.floor(requestTimestamps.length * retryConfig.budgetRatio),
  );
  if (retryTimestamps.length >= allowed) return false;
  retryTimestamps.push(nowMs);
  return true;
}

function parseRetryAfterMs(headerValue: string | null, nowMs: number): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }
  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return null;
}

function hasIdempotencyKeyHeader(headers: Record<string, string>): boolean {
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "idempotency-key" && v.trim().length > 0) {
      return true;
    }
  }
  return false;
}

function isRetryableMethod(method: string, headers: Record<string, string>): boolean {
  if (SAFE_RETRY_METHODS.has(method.toUpperCase())) return true;
  return hasIdempotencyKeyHeader(headers);
}

async function runSingleAttempt<T>(
  path: string,
  method: string,
  headers: Record<string, string>,
  body: unknown,
  signal: AbortSignal | undefined,
  attemptTimeoutMs: number,
): Promise<{ data: T } | { error: ApiError; retryAfterMs: number | null; maintenance: boolean }> {
  if (signal?.aborted) {
    throw createAbortError(signal.reason);
  }
  const attemptController = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => attemptController.abort(signal?.reason);
  signal?.addEventListener("abort", onCallerAbort, { once: true });
  const timer =
    attemptTimeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          attemptController.abort(new ApiError(0, "REQUEST_TIMEOUT", "Request timed out"));
        }, attemptTimeoutMs)
      : null;

  try {
    let response: Response;
    try {
      response = await fetch(`/api/v1${path}`, {
        method,
        credentials: "same-origin",
        signal: attemptController.signal,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (error) {
      if (signal?.aborted) throw createAbortError(signal.reason);
      if (timedOut) {
        return {
          error: new ApiError(0, "REQUEST_TIMEOUT", "Request timed out"),
          retryAfterMs: null,
          maintenance: false,
        };
      }
      if ((error as Error)?.name === "AbortError") throw error;
      return {
        error: new ApiError(0, "CONNECTION_FAILED", "Connection failed"),
        retryAfterMs: null,
        maintenance: false,
      };
    }

    const retryAfterHeader =
      typeof response.headers?.get === "function" ? response.headers.get("retry-after") : null;
    const retryAfterMs = parseRetryAfterMs(retryAfterHeader, retryConfig.now());

    let payload: {
      data: T;
      error?: { code: string; message: string };
    };
    try {
      payload = await response.json();
    } catch (error) {
      if (signal?.aborted) throw createAbortError(signal.reason);
      if (timedOut) {
        return {
          error: new ApiError(0, "REQUEST_TIMEOUT", "Request timed out"),
          retryAfterMs,
          maintenance: false,
        };
      }
      if ((error as Error)?.name === "AbortError") throw error;
      return {
        error: new ApiError(
          response.status,
          "SERVICE_UNAVAILABLE",
          "Service unavailable",
        ),
        retryAfterMs,
        maintenance: false,
      };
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
      const code = payload.error?.code ?? "ERROR";
      return {
        error: new ApiError(
          response.status,
          code,
          payload.error?.message ?? "Connection failed",
        ),
        retryAfterMs,
        maintenance: code === "MAINTENANCE_MODE",
      };
    }

    if (
      method !== "GET" &&
      !/\/(?:observations|observation-session|observation-review(?:\/actions)?)$/.test(
        path.split("?")[0]!,
      ) &&
      (/^\/(?:attempts|placement|matchmaking|matches)(?:\/|$)/.test(path) ||
        /^\/courses\/[^/]+\/checkpoint\/attempts$/.test(path))
    ) {
      window.dispatchEvent(new Event("polyglot.assessment-change"));
    }
    return { data: payload.data };
  } finally {
    if (timer !== null) clearTimeout(timer);
    signal?.removeEventListener("abort", onCallerAbort);
  }
}

function readCsrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const raw = document.cookie || "";
  const part = raw
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith("polyglot_csrf="));
  return part ? decodeURIComponent(part.slice("polyglot_csrf=".length)) : undefined;
}

async function executeApiRequest<T>(
  path: string,
  method: string,
  body?: unknown,
  signal?: AbortSignal,
  options?: ApiRequestOptions,
): Promise<T> {
  const csrfToken = method !== "GET" && method !== "HEAD" ? readCsrfToken() : undefined;
  const headers: Record<string, string> = {
    "accept-language":
      typeof document !== "undefined" ? document.documentElement.lang || "en" : "en",
    "x-requested-with": "polyglot-web",
    ...(csrfToken ? { "x-csrf-token": csrfToken } : {}),
    ...(body === undefined ? {} : { "content-type": "application/json" }),
    ...(options?.headers ?? {}),
    ...(options?.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
  };

  const canRetryMethod = isRetryableMethod(method, headers);
  const maxRetries = Math.max(0, options?.maxRetries ?? retryConfig.maxRetries);
  const attemptTimeoutMs = options?.attemptTimeoutMs ?? retryConfig.attemptTimeoutMs;

  recordRequestForBudget();

  let markedReconnecting = false;
  try {
    for (let attempt = 0; ; attempt++) {
      const outcome = await runSingleAttempt<T>(
        path,
        method,
        headers,
        body,
        signal,
        attemptTimeoutMs,
      );

      if ("data" in outcome) {
        if (maintenanceActive) {
          maintenanceActive = false;
          emitNetworkStatus(reconnectingCount > 0, false);
        }
        return outcome.data;
      }

      if (outcome.maintenance) {
        maintenanceActive = true;
        emitNetworkStatus(false, true);
        throw outcome.error;
      }

      const transient =
        outcome.error.status === 0 || TRANSIENT_RETRY_STATUSES.has(outcome.error.status);

      if (!canRetryMethod || !transient || attempt >= maxRetries) {
        throw outcome.error;
      }

      if (
        outcome.retryAfterMs !== null &&
        outcome.retryAfterMs > retryConfig.maxRetryAfterMs
      ) {
        throw outcome.error;
      }

      if (!consumeRetryBudget()) {
        throw outcome.error;
      }

      if (!markedReconnecting) {
        markedReconnecting = true;
        reconnectingCount += 1;
        if (reconnectingCount === 1) {
          emitNetworkStatus(true, false);
        }
      }

      const delayMs =
        outcome.retryAfterMs !== null
          ? Math.min(retryConfig.maxRetryAfterMs, Math.max(0, outcome.retryAfterMs))
          : retryConfig.random() *
            Math.min(retryConfig.maxDelayMs, retryConfig.baseDelayMs * 2 ** attempt);

      await retryConfig.sleep(delayMs, signal);
    }
  } finally {
    if (markedReconnecting) {
      reconnectingCount = Math.max(0, reconnectingCount - 1);
      if (reconnectingCount === 0) {
        emitNetworkStatus(false, maintenanceActive);
      }
    }
  }
}

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
  options?: ApiRequestOptions,
): Promise<T> {
  if (signal?.aborted) {
    throw createAbortError(signal.reason);
  }
  const hasCustomOptions =
    options !== undefined &&
    (options.headers !== undefined ||
      options.idempotencyKey !== undefined ||
      options.maxRetries !== undefined ||
      options.attemptTimeoutMs !== undefined);
  if (method !== "GET" || body !== undefined || hasCustomOptions) {
    if (method !== "GET" || body !== undefined) readCache.clear();
    return executeApiRequest<T>(path, method, body, signal, options);
  }
  const cleanPath = path.split("?")[0]!;
  const cacheable = READ_CACHE_PATHS.has(cleanPath);
  const lang = typeof document !== "undefined" ? document.documentElement.lang || "en" : "en";
  const key = `${lang}::${path}`;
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
      reject(createAbortError(signal.reason));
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

function vaultQueryPath(query: VaultQuery = {}) {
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

export interface SessionProbe {
  authenticated: boolean;
  user: User | null;
  adminNetworkAllowed?: boolean;
}

export const fetchSession = (signal?: AbortSignal) =>
  api<SessionProbe>("/session", "GET", undefined, signal);

export const grantAdminSandboxPetFood = (signal?: AbortSignal) =>
  api<{
    grantedQuantity: number;
    inventory: {
      star_kibble: number;
      ink_biscuit: number;
      prism_nectar: number;
    };
  }>("/admin/sandbox/pet-food", "POST", {}, signal);

export const deleteAccount = (password: string, signal?: AbortSignal) =>
  api<{ erased: boolean; userId: string; status: string }>(
    "/me",
    "DELETE",
    { currentPassword: password },
    signal,
  );

export function login(
  input: { email: string; password: string; totpCode?: string },
  signal?: AbortSignal,
) {
  const code = input.totpCode?.trim();
  const body: { email: string; password: string; totpCode?: string } = {
    email: input.email,
    password: input.password,
  };
  if (code) body.totpCode = code;
  return api<{ user: User }>("/auth/login", "POST", body, signal);
}

export function register(
  input: {
    name: string;
    email: string;
    password: string;
    uiLocale: Locale;
    dateOfBirth: string;
    turnstileToken?: string;
  },
  signal?: AbortSignal,
) {
  const token = input.turnstileToken?.trim();
  const body: {
    name: string;
    email: string;
    password: string;
    uiLocale: Locale;
    dateOfBirth: string;
    turnstileToken?: string;
  } = {
    name: input.name,
    email: input.email,
    password: input.password,
    uiLocale: input.uiLocale,
    dateOfBirth: input.dateOfBirth,
  };
  if (token) body.turnstileToken = token;
  return api<{ user: User }>("/auth/register", "POST", body, signal);
}

export interface TotpSetupPayload {
  secret: string;
  otpauthUri: string;
  enabled: boolean;
}

export const setupTotpMfa = (signal?: AbortSignal) =>
  api<TotpSetupPayload>("/me/mfa/totp/setup", "POST", {}, signal);

export const enableTotpMfa = (totpCode: string, signal?: AbortSignal) =>
  api<{ enabled: boolean }>("/me/mfa/totp/enable", "POST", { totpCode: totpCode.trim() }, signal);

export const disableTotpMfa = (
  currentPassword: string,
  totpCode: string,
  signal?: AbortSignal,
) =>
  api<{ enabled: boolean }>(
    "/me/mfa/totp/disable",
    "POST",
    { currentPassword, totpCode: totpCode.trim() },
    signal,
  );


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

export interface GrammarListPayload {
  version: number;
  count: number;
  items: GrammarPoint[];
}

export interface LessonGrammarPayload {
  lessonId: string;
  count: number;
  items: GrammarPoint[];
}

export const getGrammarPoints = (
  filter?: { language?: GrammarLanguage; level?: GrammarLevel },
  signal?: AbortSignal,
) => {
  const params = new URLSearchParams();
  if (filter?.language) params.set("language", filter.language);
  if (filter?.level) params.set("level", filter.level);
  const qs = params.toString();
  return api<GrammarListPayload>(
    qs ? `/grammar?${qs}` : "/grammar",
    "GET",
    undefined,
    signal,
  );
};

export const getGrammarPoint = (id: string, signal?: AbortSignal) =>
  api<GrammarPoint>(
    `/grammar/${encodeURIComponent(id)}`,
    "GET",
    undefined,
    signal,
  );

export const getLessonGrammar = (lessonId: string, signal?: AbortSignal) =>
  api<LessonGrammarPayload>(
    `/lessons/${encodeURIComponent(lessonId)}/grammar`,
    "GET",
    undefined,
    signal,
  );

export const listUserDocs = (signal?: AbortSignal) =>
  api<UserDocSummary[]>("/user-docs", "GET", undefined, signal);

export const getUserDoc = (id: string, signal?: AbortSignal) =>
  api<UserDocDetail>(`/user-docs/${encodeURIComponent(id)}`, "GET", undefined, signal);

export const createUserDocText = (
  input: { title?: string; text: string; language?: UserDocLanguageInput },
  signal?: AbortSignal,
) => api<UserDocDetail>("/user-docs", "POST", input, signal);

export async function uploadUserDocFile(
  file: Blob,
  meta: { filename: string; title?: string; language?: UserDocLanguageInput },
  signal?: AbortSignal,
): Promise<UserDocDetail> {
  if (signal?.aborted) throw createAbortError(signal.reason);
  const csrfToken = readCsrfToken();
  const headers: Record<string, string> = {
    "accept-language":
      typeof document !== "undefined" ? document.documentElement.lang || "en" : "en",
    "content-type": "application/octet-stream",
    "x-requested-with": "polyglot-web",
    "x-doc-filename": encodeURIComponent(meta.filename),
    ...(meta.title?.trim() ? { "x-doc-title": encodeURIComponent(meta.title.trim()) } : {}),
    ...(meta.language ? { "x-doc-language": meta.language } : {}),
    ...(csrfToken ? { "x-csrf-token": csrfToken } : {}),
  };
  const response = await fetch("/api/v1/user-docs/upload", {
    method: "POST",
    credentials: "same-origin",
    headers,
    body: file,
    signal,
  });
  let payload: { data?: UserDocDetail; error?: { code?: string; message?: string } } = {};
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(response.status, "SERVICE_UNAVAILABLE", "Service unavailable");
  }
  if (!response.ok || !payload.data) {
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("polyglot.auth-expired", { detail: { path: "/user-docs/upload" } }));
    }
    throw new ApiError(
      response.status,
      payload.error?.code ?? "ERROR",
      payload.error?.message ?? "Upload failed",
    );
  }
  readCache.clear();
  return payload.data;
}

export const gradeUserDocQuiz = (
  id: string,
  answers: Record<string, string | number>,
  signal?: AbortSignal,
) =>
  api<UserDocQuizSubmitResult>(
    `/user-docs/${encodeURIComponent(id)}/quiz-submit`,
    "POST",
    { answers },
    signal,
  );

export const gradeUserDocWriting = (
  id: string,
  input: { kind: "dictation" | "summary"; promptId?: string; text: string },
  signal?: AbortSignal,
) =>
  api<UserDocWritingSubmitResult>(
    `/user-docs/${encodeURIComponent(id)}/writing-submit`,
    "POST",
    input,
    signal,
  );

export const pushUserDocToSrs = (
  id: string,
  terms?: string[],
  signal?: AbortSignal,
) =>
  api<UserDocPushSrsResult>(
    `/user-docs/${encodeURIComponent(id)}/push-srs`,
    "POST",
    terms && terms.length > 0 ? { terms } : {},
    signal,
  );

export const deleteUserDoc = (id: string, signal?: AbortSignal) =>
  api<{ deleted: boolean; id: string }>(
    `/user-docs/${encodeURIComponent(id)}`,
    "DELETE",
    undefined,
    signal,
  );
