import { createHash } from "node:crypto";
import type { Database } from "./database.js";
import { BoundedLruCache } from "./runtime-safety.js";

export type FeatureFlagName =
  | "cinematic_3d"
  | "local_ai_tutor"
  | "local_speech"
  | "community_matchmaking"
  | "chaos_fault_injection";

export interface FeatureFlagConfig {
  enabled: boolean;
  rolloutPercent: number;
  killSwitch: boolean;
}

const DEFAULT_FLAGS: Record<FeatureFlagName, FeatureFlagConfig> = {
  cinematic_3d: { enabled: true, rolloutPercent: 100, killSwitch: false },
  local_ai_tutor: { enabled: false, rolloutPercent: 100, killSwitch: false },
  local_speech: { enabled: false, rolloutPercent: 100, killSwitch: false },
  community_matchmaking: { enabled: true, rolloutPercent: 100, killSwitch: false },
  chaos_fault_injection: { enabled: false, rolloutPercent: 0, killSwitch: true },
};

export const PUBLIC_CLIENT_FLAGS: readonly FeatureFlagName[] = [
  "cinematic_3d",
  "community_matchmaking",
  "local_ai_tutor",
  "local_speech",
];

/** Deterministic `0..99` bucket using SHA-256 so percentage rollouts stay sticky per user. */
export function deterministicBucket(flag: FeatureFlagName, subjectId: string): number {
  const digest = createHash("sha256").update(`${flag}:${subjectId}`).digest();
  return digest.readUInt32BE(0) % 100;
}

function parseEnvFlag(raw: string | undefined): Partial<FeatureFlagConfig> | undefined {
  if (!raw) return undefined;
  const val = raw.trim().toLowerCase();
  if (val === "1" || val === "true" || val === "on") {
    return { enabled: true, rolloutPercent: 100 };
  }
  if (val === "0" || val === "false" || val === "off") {
    return { enabled: false, rolloutPercent: 0 };
  }
  if (/^\d{1,3}%?$/.test(val)) {
    const pct = Math.max(0, Math.min(100, Number(val.replace("%", ""))));
    return { enabled: pct > 0, rolloutPercent: pct };
  }
  return undefined;
}

export async function migrateFeatureFlags(db: Database): Promise<void> {
  await db.migrate(
    "runtime-feature-flags-001",
    `CREATE TABLE IF NOT EXISTS runtime_feature_flags (
      flag TEXT PRIMARY KEY,
      enabled BOOLEAN NOT NULL,
      rollout_percent INTEGER NOT NULL DEFAULT 100 CHECK(rollout_percent BETWEEN 0 AND 100),
      kill_switch BOOLEAN NOT NULL DEFAULT false,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );`,
  );
}

/**
 * Unified feature flag evaluator combining emergency kill-switches, production chaos guard,
 * optional PostgreSQL/PGlite overrides, env variables, and sticky percentage rollouts.
 */
export function createFeatureFlags(options: {
  db?: Database;
  env?: Record<string, string | undefined>;
  cacheTtlMs?: number;
} = {}) {
  const env = options.env ?? process.env;
  const db = options.db;
  const cache = new BoundedLruCache<string, FeatureFlagConfig | null>({
    maxEntries: 64,
    ttlMs: Math.max(250, options.cacheTtlMs ?? 5000),
  });
  let schemaReady = false;

  async function ensureSchema(): Promise<void> {
    if (!db || schemaReady) return;
    await migrateFeatureFlags(db);
    schemaReady = true;
  }

  async function readDbOverride(flag: FeatureFlagName): Promise<FeatureFlagConfig | null> {
    if (!db) return null;
    const cached = cache.get(flag);
    if (cached !== undefined) return cached;
    await ensureSchema();
    const row = (
      await db.query<{
        enabled: boolean;
        rollout_percent: number;
        kill_switch: boolean;
      }>(
        "SELECT enabled, rollout_percent, kill_switch FROM runtime_feature_flags WHERE flag=$1 LIMIT 1",
        [flag],
      )
    ).rows[0];
    const parsed: FeatureFlagConfig | null = row
      ? {
          enabled: Boolean(row.enabled),
          rolloutPercent: Math.max(0, Math.min(100, Number(row.rollout_percent))),
          killSwitch: Boolean(row.kill_switch),
        }
      : null;
    cache.set(flag, parsed);
    return parsed;
  }

  async function resolveConfig(flag: FeatureFlagName): Promise<FeatureFlagConfig> {
    if (env.FEATURE_KILL_ALL === "1" || env[`FEATURE_KILL_${flag.toUpperCase()}`] === "1") {
      return { enabled: false, rolloutPercent: 0, killSwitch: true };
    }
    if (flag === "chaos_fault_injection" && env.NODE_ENV === "production") {
      return { enabled: false, rolloutPercent: 0, killSwitch: true };
    }
    const dbCfg = await readDbOverride(flag);
    if (dbCfg) {
      return dbCfg;
    }
    const base = DEFAULT_FLAGS[flag];
    const envCfg = parseEnvFlag(env[`FEATURE_${flag.toUpperCase()}`]);
    if (envCfg) {
      return {
        enabled: envCfg.enabled ?? base.enabled,
        rolloutPercent: envCfg.rolloutPercent ?? base.rolloutPercent,
        killSwitch: false,
      };
    }
    return { ...base };
  }

  async function isEnabled(flag: FeatureFlagName, subjectId?: string): Promise<boolean> {
    const cfg = await resolveConfig(flag);
    if (cfg.killSwitch || !cfg.enabled || cfg.rolloutPercent <= 0) return false;
    if (cfg.rolloutPercent >= 100) return true;
    if (!subjectId) return false;
    return deterministicBucket(flag, subjectId) < cfg.rolloutPercent;
  }

  async function evaluateAll(
    subjectId?: string,
    includeInternal = false,
  ): Promise<Record<string, boolean>> {
    const names = includeInternal
      ? (Object.keys(DEFAULT_FLAGS) as FeatureFlagName[])
      : PUBLIC_CLIENT_FLAGS;
    const pairs = await Promise.all(
      names.map(async (flag) => [flag, await isEnabled(flag, subjectId)] as const),
    );
    return Object.fromEntries(pairs);
  }

  async function setOverride(
    flag: FeatureFlagName,
    input: { enabled: boolean; rolloutPercent?: number; killSwitch?: boolean },
  ): Promise<FeatureFlagConfig> {
    const next: FeatureFlagConfig = {
      enabled: Boolean(input.enabled),
      rolloutPercent: Math.max(0, Math.min(100, Math.trunc(input.rolloutPercent ?? 100))),
      killSwitch: Boolean(input.killSwitch ?? false),
    };
    if (db) {
      await ensureSchema();
      await db.query(
        `INSERT INTO runtime_feature_flags(flag, enabled, rollout_percent, kill_switch, updated_at)
         VALUES($1, $2, $3, $4, now())
         ON CONFLICT (flag) DO UPDATE
           SET enabled=EXCLUDED.enabled,
               rollout_percent=EXCLUDED.rollout_percent,
               kill_switch=EXCLUDED.kill_switch,
               updated_at=now()`,
        [flag, next.enabled, next.rolloutPercent, next.killSwitch],
      );
    }
    cache.set(flag, next);
    return next;
  }

  return {
    isEnabled,
    evaluateAll,
    setOverride,
    clearCache: () => cache.clear(),
  };
}
