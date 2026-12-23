declare module "*/scripts/prune-expired-records.mjs" {
  export interface RetentionPolicy {
    name: string;
    table: string;
    countSql: string;
    deleteSql: string;
  }

  export const RETENTION_POLICIES: {
    identity: RetentionPolicy[];
    learning: RetentionPolicy[];
    community: RetentionPolicy[];
  };

  export function runRetentionPrune(options?: {
    apply?: boolean;
    batchSize?: number;
    identityUrl?: string;
    learningUrl?: string;
    communityUrl?: string;
  }): Promise<{
    apply: boolean;
    batchSize: number;
    summary: Array<Record<string, unknown>>;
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
