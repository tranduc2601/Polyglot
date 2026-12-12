export function runCiGuardrails(repoRoot?: string): Promise<{
  ok: boolean;
  checkedAt: string;
  trackedFiles: number;
  scannedSources: number;
  scannedTests: number;
  warnings: string[];
  errors: string[];
}>;
