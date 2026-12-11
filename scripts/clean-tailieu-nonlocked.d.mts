export const DEFAULT_ARCHIVE_DIR: string;

export interface TailieuCleanEdit {
  path: string;
  actions: string[];
}

export interface TailieuCleanSummary {
  applied: boolean;
  lockedFilesCount: number;
  lockedWinPathFilesUntouched: number;
  plannedEdits: TailieuCleanEdit[];
  appliedEdits: TailieuCleanEdit[];
}

export function assertMutableTailieuPath(
  targetPath: string,
  lockedSet: Set<string>,
): void;
export function scrubWindowsPaths(content: string): string;
export function cleanTailieuNonLocked(options?: {
  tailieuDir?: string;
  manifestPath?: string;
  archiveDir?: string;
  apply?: boolean;
}): TailieuCleanSummary;
