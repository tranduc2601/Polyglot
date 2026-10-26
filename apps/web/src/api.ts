import { useEffect, useState } from "react";
import type { Attempt } from "../../../packages/contracts/index.js";
import type {
  PlacementEvidenceCommand,
  PlacementEvidence,
} from "../../../packages/contracts/placement.js";
import type {
  VaultQuery,
  VaultPage,
  VaultResourceDetail,
  SupplementalLessonPage,
} from "../../../packages/contracts/vault.js";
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
export async function api<T>(
  path: string,
  method = "GET",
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
  if (!response.ok)
    throw new ApiError(
      response.status,
      payload.error?.code ?? "ERROR",
      payload.error?.message ?? "Connection failed",
    );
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
export function useData<T>(path: string, revision = 0) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState<DisplayError>(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api<T>(path, "GET", undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if (e.name !== "AbortError" && !controller.signal.aborted) setError(e);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, revision]);
  return { data, error, loading };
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
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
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
