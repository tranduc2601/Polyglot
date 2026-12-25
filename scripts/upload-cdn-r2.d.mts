export function classifyCdnObject(relKey: string): {
  key: string;
  contentType: string;
  cacheControl: string;
};

export function collectCdnAssets(publicRoot: string): Array<{
  filePath: string;
  key: string;
  contentType: string;
  cacheControl: string;
  bytes: number;
}>;

export function uploadCdnR2(options?: {
  env?: NodeJS.ProcessEnv;
  endpoint?: string;
  bucket?: string;
  region?: string;
  publicRoot?: string;
  ledgerPath?: string;
  dryRun?: boolean;
  force?: boolean;
  concurrency?: number;
  accessKeyId?: string;
  secretAccessKey?: string;
  maxRetries?: number;
  baseBackoffMs?: number;
}): Promise<{
  ok: boolean;
  dryRun: boolean;
  endpoint: string;
  bucket: string;
  region: string;
  concurrency: number;
  totalScanned: number;
  skippedCount: number;
  uploadCount: number;
  planned?: Array<{
    key: string;
    bytes: number;
    contentType: string;
    cacheControl: string;
    md5: string;
  }>;
  uploaded?: Array<{
    key: string;
    bytes: number;
    contentType: string;
    cacheControl: string;
    etag: string;
    status: number;
  }>;
}>;

export function runUploadCdnR2Cli(args?: string[]): Promise<ReturnType<typeof uploadCdnR2>>;
