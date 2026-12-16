export function encryptBackupBuffer(
  plaintext: Buffer,
  rawKey: string,
  kid?: string,
  aad?: string,
): Buffer;
export function decryptBackupBuffer(
  payload: Buffer,
  rawKey: string,
  aad?: string,
): Buffer;
export function writeChecksumSidecar(filePath: string): {
  sha256: string;
  shaPath: string;
  bytes: number;
};
export function verifyChecksumSidecar(filePath: string): {
  sha256: string;
  shaPath: string;
};
export function backupPgliteSnapshot(
  db: { query(sql: string, parameters?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }> },
  outFile: string,
  options?: { encryptKey?: string; kid?: string; aad?: string; tables?: readonly string[] },
): Promise<{
  file: string;
  encrypted: boolean;
  tableCount: number;
  sha256: string;
  shaPath: string;
  bytes: number;
}>;
export function runDbBackupCli(args?: string[]): Promise<Record<string, unknown>>;
