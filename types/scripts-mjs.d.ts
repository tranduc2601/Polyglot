declare module "*/scripts/prune-expired-records.mjs" {
  export interface RetentionPolicy {
    name: string;
    table: string;
    countSql: string;
    deleteSql: string;
  }

  export interface RetentionSummaryEntry {
    service: string;
    policy?: string;
    table?: string;
    candidates?: number;
    deleted?: number;
    skipped?: boolean;
    reason?: string;
    [key: string]: unknown;
  }

  export const RETENTION_POLICIES: {
    identity: RetentionPolicy[];
    learning: RetentionPolicy[];
    community: RetentionPolicy[];
    tutor: RetentionPolicy[];
  };

  export function runRetentionPrune(options?: {
    apply?: boolean;
    batchSize?: number;
    identityUrl?: string;
    learningUrl?: string;
    communityUrl?: string;
    tutorUrl?: string;
    clients?: Partial<
      Record<
        "identity" | "learning" | "community" | "tutor",
        { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }> }
      >
    >;
  }): Promise<{
    apply: boolean;
    batchSize: number;
    summary: RetentionSummaryEntry[];
  }>;
}

declare module "*/scripts/rollback.mjs" {
  export function parseRollbackArgs(args?: string[]): {
    tag: string;
    dryRun: boolean;
    verifyUrl: string;
    timeoutSec: number;
  };

  export function runRollback(args?: string[]): Promise<{
    ok: boolean;
    dryRun: boolean;
    targetTag: string;
    composeCommand?: string;
    env?: { POLYGLOT_IMAGE_TAG: string };
    verifyEndpoints?: string[];
    status?: Record<string, unknown>;
  }>;
}
