export const SERVICE_DATABASE_ENV: Record<string, string>;
export function computeMigrationChecksum(sql: string): string;

export function runMigrationsCli(args?: string[]): Promise<{
  ok: boolean;
  dryRun: boolean;
  note: string;
  services: Array<{
    service: string;
    envVar: string;
    mode: string;
    configured: boolean;
    appliedCount?: number;
    latestVersion?: string | null;
    migrations: Array<{ version: string; checksum: string; appliedAt: string }>;
  }>;
}>;
