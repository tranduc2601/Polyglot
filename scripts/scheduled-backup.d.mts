export const DOMAIN_DATABASES: string[];

export function pruneOldBackups(dir: string, keepDays: number, nowMs?: number): string[];
export function encryptBackupFile(inputPath: string, outPath: string, rawKey: string): void;

export function runScheduledBackup(args?: string[]): Promise<{
  ok: boolean;
  dryRun: boolean;
  outDir: string;
  keepDays: number;
  verifyRestore?: boolean;
  targets?: Array<{ database: string; dumpFile: string; shaFile: string }>;
  created?: Array<{ database: string; dumpFile: string; shaFile: string; sha256: string; bytes: number }>;
  pruned?: string[];
}>;
