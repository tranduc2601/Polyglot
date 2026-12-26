export const DEFAULT_B2_ENDPOINT: string;
export const DEFAULT_B2_BUCKET: string;
export const DEFAULT_B2_REGION: string;

export function isLoopbackHost(hostname: string): boolean;
export function validateS3Endpoint(rawEndpoint: string): URL;
export function resolveSecretValue(env: NodeJS.ProcessEnv, name: string): string;
export function sha256Hex(data: Buffer | string): string;
export function md5Hex(data: Buffer | string): string;
export function encodeS3UriSegment(segment: string): string;
export function encodeS3KeyPath(key: string): string;
export function formatAmzDate(date?: Date): string;
export function buildS3ObjectUrl(endpoint: string, bucket: string, key: string): URL;

export function signAwsV4Request(input: {
  method?: string;
  url: string | URL;
  region?: string;
  service?: string;
  accessKeyId: string;
  secretAccessKey: string;
  headers?: Record<string, string | undefined>;
  payloadHash?: string;
  amzDate?: string;
}): {
  authorization: string;
  amzDate: string;
  dateStamp: string;
  credentialScope: string;
  signedHeaders: string;
  canonicalRequest: string;
  stringToSign: string;
  signature: string;
  headers: Record<string, string>;
};

export function putS3Object(options: {
  endpoint: string;
  bucket: string;
  key: string;
  body: Buffer | string;
  contentType?: string;
  cacheControl?: string;
  region?: string;
  accessKeyId: string;
  secretAccessKey: string;
  maxRetries?: number;
  baseBackoffMs?: number;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status: number;
  etag: string;
  sha256: string;
  bytes: number;
  url: string;
  attempts: number;
}>;

export function uploadBackupS3(options?: {
  env?: NodeJS.ProcessEnv;
  endpoint?: string;
  bucket?: string;
  region?: string;
  prefix?: string;
  dir?: string;
  files?: string[];
  dryRun?: boolean;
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
  prefix: string;
  uploaded: Array<{
    key: string;
    filePath: string;
    bytes: number;
    contentType?: string;
    sha256?: string;
    etag?: string;
    status?: number;
    attempts?: number;
    dryRun?: boolean;
  }>;
}>;

export function runUploadBackupS3Cli(args?: string[]): Promise<ReturnType<typeof uploadBackupS3>>;
