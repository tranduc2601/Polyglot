export function renderBlueGreenUpstream(options: {
  target: "blue" | "green";
  blue: string;
  green: string;
}): string;

export function switchBlueGreenTarget(options?: {
  target?: "blue" | "green" | string;
  blue?: string;
  green?: string;
  candidateHealthUrl?: string;
  outPath?: string;
  dryRun?: boolean;
  probeFn?: (url: string) => Promise<{ ok: boolean; status: number; body: { data?: { status?: string } } | null }>;
}): Promise<{
  ok: boolean;
  switched: boolean;
  dryRun?: boolean;
  target: string;
  reason?: string;
  upstreamConfig?: string;
}>;
