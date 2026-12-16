export function runInfraBlueprintsAudit(repoRoot?: string): Promise<{
  ok: boolean;
  checkedAt: string;
  checkedFileCount: number;
  errors: string[];
}>;
