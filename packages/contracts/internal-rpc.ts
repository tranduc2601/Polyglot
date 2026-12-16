/**
 * Typed TypeScript RPC contract matching `packages/contracts/internal-rpc.proto`
 * for internal IdentityAuthority & LearningGrading service boundaries.
 */
export interface InternalPrincipalDto {
  userId: string;
  sessionId: string;
  role: "learner" | "editor" | "admin";
  ianaTimezone?: string;
  timezoneRevision?: number;
}

export interface VerifySessionRpc {
  request: { sessionTokenHash: string };
  response: { valid: boolean; principal?: InternalPrincipalDto };
}

export interface VerifyAssertionRpc {
  request: { bearerToken: string };
  response: { valid: boolean; principal?: InternalPrincipalDto };
}

export interface CheckActiveExamLockRpc {
  request: { userId: string };
  response: { locked: boolean; attemptId?: string; mode?: string };
}
