import type { IncomingHttpHeaders } from "node:http";
import { AppError, constantTimeEqual, type Principal } from "./security.js";

export type CanonicalRole = Principal["role"];
export type SemanticRole = "student" | "tutor" | "moderator" | "admin";
export type AnyRole = CanonicalRole | SemanticRole;

const ROLE_ALIASES: Record<AnyRole, CanonicalRole> = {
  learner: "learner",
  student: "learner",
  editor: "editor",
  tutor: "editor",
  moderator: "editor",
  admin: "admin",
};

/** Maps semantic RBAC aliases (`student`, `tutor`, `moderator`) onto Polyglot's canonical roles. */
export function normalizeRole(role: AnyRole): CanonicalRole {
  return ROLE_ALIASES[role];
}

/** Returns true if `principal.role` is `"admin"` or matches any allowed role alias. */
export function hasRole(
  principal: Principal,
  allowedRoles: readonly AnyRole[],
): boolean {
  if (principal.role === "admin") return true;
  const canonicalAllowed = allowedRoles.map(normalizeRole);
  return canonicalAllowed.includes(principal.role);
}

/** Enforces least-privilege role authorization, throwing 403 FORBIDDEN on mismatch. */
export function requireRoles(
  principal: Principal,
  allowedRoles: AnyRole | readonly AnyRole[],
): void {
  const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!hasRole(principal, list)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Bạn không có quyền thực hiện thao tác này.",
    );
  }
}

/** Anti-IDOR / BOLA object-level ownership guard. Rejects cross-user reads or mutations. */
export function assertResourceOwnership(
  principal: Principal,
  ownerUserId: string | null | undefined,
  options: {
    allowAdmin?: boolean;
    allowRoles?: readonly AnyRole[];
    resource?: string;
  } = {},
): void {
  if (!ownerUserId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Bạn không có quyền truy cập tài nguyên này.",
    );
  }
  if (principal.userId === ownerUserId) return;
  if (options.allowAdmin && principal.role === "admin") return;
  if (options.allowRoles?.length && hasRole(principal, options.allowRoles)) return;
  throw new AppError(
    403,
    "FORBIDDEN",
    options.resource
      ? `Không có quyền truy cập ${options.resource} của người dùng khác.`
      : "Bạn không có quyền truy cập tài nguyên của người dùng khác.",
  );
}

/** Anti-IDOR room/session membership guard blocking cross-user room snooping or injection. */
export function assertRoomMembership(
  principal: Principal,
  memberUserIds: Iterable<string>,
  options: { allowModerator?: boolean; allowAdmin?: boolean } = {},
): void {
  for (const id of memberUserIds) {
    if (id === principal.userId) return;
  }
  if (options.allowAdmin && principal.role === "admin") return;
  if (
    options.allowModerator &&
    (principal.role === "editor" || principal.role === "admin")
  ) {
    return;
  }
  throw new AppError(
    403,
    "FORBIDDEN",
    "Bạn không thuộc phòng học này.",
  );
}

function headerString(
  headers: IncomingHttpHeaders | Record<string, unknown>,
  name: string,
): string | undefined {
  const raw = headers[name];
  return typeof raw === "string" ? raw : undefined;
}

/**
 * Verifies service-to-service `x-internal-key` in constant time across active + previous secrets
 * and rejects unauthorized caller service identities via `x-service-name`.
 */
export function requireInternalServiceAccess(
  headers: IncomingHttpHeaders | Record<string, unknown>,
  secretOrSecrets: string | readonly string[],
  options: {
    allowedCallers?: readonly string[];
    requireCallerHeader?: boolean;
  } = {},
): void {
  const secrets = Array.isArray(secretOrSecrets)
    ? secretOrSecrets
    : [secretOrSecrets];
  const internalKey = headerString(headers, "x-internal-key");
  let keyMatches = false;
  for (const candidate of secrets) {
    if (candidate && constantTimeEqual(internalKey, candidate)) {
      keyMatches = true;
    }
  }
  if (!keyMatches) {
    throw new AppError(403, "FORBIDDEN", "Internal access required.");
  }

  const caller = headerString(headers, "x-service-name")?.trim().toLowerCase();
  if (options.requireCallerHeader && !caller) {
    throw new AppError(403, "FORBIDDEN", "Caller service identity is required.");
  }
  if (
    caller &&
    options.allowedCallers?.length &&
    !options.allowedCallers.includes(caller)
  ) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Caller service is not permitted for this internal endpoint.",
    );
  }
}
