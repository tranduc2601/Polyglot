export function runMemoryGcAudit(repoRoot?: string): Promise<{
  ok: boolean;
  checkedAt: string;
  heapBeforeBytes: number;
  heapAfterBytes: number;
  scratchCleared: boolean;
  checkedWebDisposeFiles: number;
  errors: string[];
}>;
