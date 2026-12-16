export function collectIncidentBundle(options?: {
  env?: Record<string, string | undefined>;
  baseUrls?: readonly string[];
  internalKey?: string;
  extra?: unknown;
}): Promise<{
  ok: boolean;
  collectedAt: string;
  nodeVersion: string;
  platform: string;
  uptimeSeconds: number;
  memoryBytes: { heapUsed: number; heapTotal: number; rss: number };
  envFlags: Record<string, string>;
  endpoints: unknown[];
  extra?: unknown;
}>;
