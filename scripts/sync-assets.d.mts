export interface SyncAssetsOptions {
  rootDir: string;
  manifestPath?: string;
  baseUrl?: string;
  only?: string[];
  force?: boolean;
  dryRun?: boolean;
  includeOptional?: boolean;
  audioProfile?: "opus" | "dual";
}

export interface SyncAssetsResult {
  synced: string[];
  skipped: string[];
}

export function syncAssets(options: SyncAssetsOptions): Promise<SyncAssetsResult>;
