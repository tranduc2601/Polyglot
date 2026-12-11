export const DEFAULT_TAILIEU_DIR: string;
export const DEFAULT_MANIFEST_PATH: string;
export const DEFAULT_REPORT_PATH: string;

export interface TailieuQualityReport {
  scannedAt: string;
  tailieuDir: string;
  totalMarkdownFiles: number;
  lockedMarkdownFiles: number;
  nonLockedMarkdownFiles: number;
  lockedWinPathFilesSkipped: number;
  nonLockedWinPathLeaks: string[];
  nonLockedDuplicateH1s: { title: string; files: string[] }[];
  nonLockedMissingViGloss: string[];
  unwantedRootMetaFiles: string[];
  gradedReaderCount: number;
  gradedReaderValidCount: number;
  gradedReaderFailures: { path: string; issues: string[] }[];
}

export function loadLockedPaths(manifestPath?: string): Set<string>;
export function isLockedPath(targetPath: string, lockedSet: Set<string>): boolean;
export function hasVietnameseGloss(content: string): boolean;
export function validateGradedReaderStructure(content: string): string[];
export function auditTailieuQuality(options?: {
  tailieuDir?: string;
  manifestPath?: string;
  writeReportPath?: string;
}): TailieuQualityReport;
