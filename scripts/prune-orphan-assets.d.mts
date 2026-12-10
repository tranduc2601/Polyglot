export interface PruneSectionResult {
  kept: number;
  orphans: string[];
  bytesSaved: number;
}

export interface PruneOrphanAssetsOptions {
  audioDir: string;
  testbankDir: string;
  apply?: boolean;
  quarantineDir?: string;
  only?: ("audio" | "testbank")[];
}

export interface PruneOrphanAssetsResult {
  dryRun: boolean;
  audio: PruneSectionResult;
  testbank: PruneSectionResult;
}

export function pruneOrphanAssets(
  options: PruneOrphanAssetsOptions,
): Promise<PruneOrphanAssetsResult>;
