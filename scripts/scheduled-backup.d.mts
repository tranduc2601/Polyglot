export const DOMAIN_DATABASES: string[];

export function pruneOldBackups(dir: string, keepDays: number, nowMs?: number): string[];
export function encryptBackupFile(inputPath: string, outPath: string, rawKey: string): void;

export function runScheduledBackup(args?: string[]): Promise<{
  ok: boolean;
  dryRun: boolean;
  outDir: string;
  keepDays: number;
  verifyRestore?: boolean;
  uploadS3?: boolean;
  targets?: Array<{ database: string; dumpFile: string; shaFile: string }>;
  created?: Array<{ database: string; dumpFile: string; shaFile: string; sha256: string; bytes: number; encrypted?: boolean }>;
  pruned?: string[];
  s3Upload?: {
    ok: boolean;
    dryRun: boolean;
    endpoint: string;
    bucket: string;
    region: string;
    prefix: string;
    uploaded: Array<{ key: string; filePath: string; bytes: number }>;
  };
}>;
