import { useEffect, useState } from "react";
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
