export function verifyAndLoadBackup(
  filePath: string,
  options?: {
    decryptKey?: string;
    previousDecryptKey?: string;
    fallbackKeys?: string[];
    aad?: string;
  },
): {
  sha256: string;
  encrypted: boolean;
  decryptedWithPreviousKey?: boolean;
  data: Buffer;
};
export function restorePgliteSnapshot(
  db: {
    transaction<T>(
      work: (tx: { query(sql: string, params?: unknown[]): Promise<unknown> }) => Promise<T>,
    ): Promise<T>;
  },
  filePath: string,
  options?: {
    decryptKey?: string;
    previousDecryptKey?: string;
    fallbackKeys?: string[];
    aad?: string;
  },
): Promise<{
  ok: boolean;
  sha256: string;
  encrypted: boolean;
  restoredCounts: Record<string, number>;
}>;
export function runDbRestoreCli(args?: string[]): Promise<Record<string, unknown>>;
