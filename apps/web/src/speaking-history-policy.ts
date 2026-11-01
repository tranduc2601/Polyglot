/**
 * REPAIRED MODULE: speaking-history-policy.ts
 * Location: outputs/polyglot-platform/polyglot-workspace/a-forensic-v4/repaired-modules/speaking-history-policy.ts
 * Fixes:
 * 1. Strict validation of 'path' parameter - blocks directory traversal ('..') and invalid endpoints.
 * 2. Strict validation of 'read' parameter - requires valid callable function.
 * 3. Fail-closed policy handling - rejects null, undefined, non-boolean, or malformed policy responses.
 * 4. Resilient isExamContext() - checks hash, pathname, and query parameters safely.
 */

import type { SpeakingFeedback } from "../../../packages/contracts/speaking-feedback.js";

export function isExamContext(): boolean {
  if (typeof window === "undefined" || !window.location) return false;
  try {
    const loc = window.location;
    const hash = (loc.hash || "").toLowerCase();
    const path = (loc.pathname || "").toLowerCase();
    const search = (loc.search || "").toLowerCase();

    return (
      hash.includes("exam") ||
      hash.includes("ranked") ||
      hash.includes("placement") ||
      hash.includes("mock-attempt") ||
      path.includes("exam") ||
      path.includes("placement") ||
      search.includes("exam") ||
      search.includes("placement")
    );
  } catch {
    // If any error reading window location, fail safe as non-exam
    return false;
  }
}

export async function readSpeakingHistory(
  read: <T>(path: string) => Promise<T>,
  path: string,
): Promise<{ blocked: boolean; items: SpeakingFeedback[] }> {
  // 1. Validate read function
  if (typeof read !== "function") {
    throw new TypeError("read argument must be a valid function");
  }

  // 2. Validate path parameter
  if (!path || typeof path !== "string") {
    throw new Error("Invalid speaking history path");
  }
  const cleanPath = path.trim();
  if (cleanPath.includes("..")) {
    throw new Error("Directory traversal detected in path parameter");
  }
  if (!cleanPath.startsWith("/tutor/speaking/history")) {
    throw new Error("Path must target /tutor/speaking/history");
  }

  // 3. Check active exam context
  if (isExamContext()) {
    return { blocked: true, items: [] };
  }

  // 4. Retrieve and strictly validate learning policies
  try {
    const policies = await Promise.all([
      read<{ examActive: boolean }>("/learning-policy"),
      read<{ examActive: boolean }>("/matchmaking/policy"),
    ]);

    if (
      !Array.isArray(policies) ||
      policies.some((policy) => typeof policy?.examActive !== "boolean")
    ) {
      throw new Error("Invalid exam policy");
    }

    if (policies.some((policy) => policy.examActive)) {
      return { blocked: true, items: [] };
    }

    const items = await read<SpeakingFeedback[]>(cleanPath);
    return { blocked: false, items: Array.isArray(items) ? items : [] };
  } catch (err: any) {
    if (err.message === "Invalid exam policy") {
      throw err;
    }
    // Network or policy failure -> fail closed
    throw new Error(`Invalid exam policy: ${err.message}`);
  }
}
