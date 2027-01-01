import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { advisoryLock, hasMigration, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { utcDayKey } from "../../packages/runtime/iana-timezone.js";
import {
  objectSchema,
  principalOf,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  FEED_SPILLOVER_RATIO,
  FOOD_CATALOG,
  FOOD_KINDS,
  PET_HIBERNATION_WAKE_DAYS,
  PET_MISSIONS,
  PET_RECOVERY_STREAK_TARGET,
  PET_SPECIES,
  applyFeedToVitals,
  computePetAffinityAndLock,
  computePetStage,
  computeRosterBonusMultiplier,
  isoWeekBounds,
  isoWeekKey,
  scaleRewardQuantity,
  type FoodKind,
  type PetInventory,
  type PetMissionProgress,
  type PetProfile,
  type PetShareCard,
  type PetSnapshot,
  type PetSpecies,
} from "../../packages/contracts/pet.js";
import {
  migrateStreaks,
  readStreakClock,
  recordPetRecoveryStudyDay,
  streakClock,
} from "./streak.js";

export type PetMissionEventKind =
  | "lesson_pass"
  | "srs_review"
  | "writing_sprint"
  | "study_share"
  | "adaptive_session";

interface PetRow {
  user_id: string;
  species: PetSpecies;
  pet_name: string;
  hunger: number;
  mood_score: number;
  bond_xp: number;
  vitals_at: Date;
  created_at: Date;
}

interface CollectionPetRow {
  id: string;
  user_id: string;
  species: PetSpecies;
  pet_name: string;
  is_active: boolean;
  hunger: number;
  mood_score: number;
  affinity: number;
  bond_xp: number;
  vitals_at: Date;
  last_active_at: Date;
  last_fed_at: Date;
  locked_at: Date | null;
  offline_duration_ms: number | string;
  locked_until: Date | null;
  recovery_streak_target: number;
  recovery_streak_days: number;
  last_recovery_day: string | null;
  created_at: Date;
}

const hashPayload = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export async function migratePet(db: Database): Promise<void> {
  await migrateStreaks(db);
  await db.migrate(
    "learning-pet-v1",
    `
    CREATE TABLE IF NOT EXISTS learner_pets (
      user_id UUID PRIMARY KEY,
      species TEXT NOT NULL CHECK (species IN ('astra_fox', 'ink_dragon', 'celestial_owl')),
      pet_name TEXT NOT NULL CHECK (char_length(pet_name) BETWEEN 1 AND 32),
      hunger INTEGER NOT NULL DEFAULT 80 CHECK (hunger BETWEEN 0 AND 100),
      mood_score INTEGER NOT NULL DEFAULT 85 CHECK (mood_score BETWEEN 0 AND 100),
      bond_xp INTEGER NOT NULL DEFAULT 0 CHECK (bond_xp >= 0),
      vitals_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
    );

    CREATE TABLE IF NOT EXISTS pet_food_inventory (
      user_id UUID NOT NULL,
      food_kind TEXT NOT NULL CHECK (food_kind IN ('star_kibble', 'ink_biscuit', 'prism_nectar')),
      quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
      PRIMARY KEY (user_id, food_kind)
    );

    CREATE TABLE IF NOT EXISTS pet_mission_progress (
      user_id UUID NOT NULL,
      mission_id TEXT NOT NULL,
      period_key TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
      target INTEGER NOT NULL CHECK (target > 0),
      claimed_at TIMESTAMPTZ,
      PRIMARY KEY (user_id, mission_id, period_key)
    );
    CREATE INDEX IF NOT EXISTS pet_mission_user_period ON pet_mission_progress(user_id, period_key);

    CREATE TABLE IF NOT EXISTS pet_commands (
      user_id UUID NOT NULL,
      request_id UUID NOT NULL,
      payload_hash TEXT NOT NULL,
      result JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, request_id)
    );

    CREATE TABLE IF NOT EXISTS study_share_cards (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      share_day TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, share_day)
    );

    CREATE TABLE IF NOT EXISTS pet_activity_receipts (
      user_id UUID NOT NULL,
      event_kind TEXT NOT NULL,
      source_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, event_kind, source_id)
    );
    `,
  );
  await db.migrate(
    "learning-pet-perf-001",
    "CREATE INDEX IF NOT EXISTS pet_commands_created_idx ON pet_commands(created_at);",
  );
  await db.migrate(
    "learning-pet-v2-multipet",
    `
    ALTER TABLE learner_pets DROP CONSTRAINT IF EXISTS learner_pets_species_check;
    ALTER TABLE learner_pets ADD CONSTRAINT learner_pets_species_check
      CHECK (species IN ('astra_fox', 'ink_dragon', 'celestial_owl', 'dark_emperor_dragon'));

    CREATE TABLE IF NOT EXISTS learner_pet_collection (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      species TEXT NOT NULL CHECK (species IN ('astra_fox', 'ink_dragon', 'celestial_owl', 'dark_emperor_dragon')),
      pet_name TEXT NOT NULL CHECK (char_length(pet_name) BETWEEN 1 AND 32),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      hunger INTEGER NOT NULL DEFAULT 80 CHECK (hunger BETWEEN 0 AND 100),
      mood_score INTEGER NOT NULL DEFAULT 85 CHECK (mood_score BETWEEN 0 AND 100),
      affinity INTEGER NOT NULL DEFAULT 85 CHECK (affinity BETWEEN 0 AND 100),
      bond_xp INTEGER NOT NULL DEFAULT 0 CHECK (bond_xp >= 0),
      vitals_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      last_active_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      last_fed_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      locked_at TIMESTAMPTZ,
      offline_duration_ms BIGINT NOT NULL DEFAULT 0 CHECK (offline_duration_ms >= 0),
      locked_until TIMESTAMPTZ,
      recovery_streak_target INTEGER NOT NULL DEFAULT 30 CHECK (recovery_streak_target >= 1),
      recovery_streak_days INTEGER NOT NULL DEFAULT 0 CHECK (recovery_streak_days >= 0),
      last_recovery_day TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      UNIQUE (user_id, species)
    );
    CREATE INDEX IF NOT EXISTS learner_pet_collection_user_active_idx
      ON learner_pet_collection(user_id, is_active DESC, created_at ASC);

    INSERT INTO learner_pet_collection (
      id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp,
      vitals_at, last_active_at, last_fed_at, created_at
    )
    SELECT
      lp.user_id, lp.user_id, lp.species, lp.pet_name, TRUE, lp.hunger, lp.mood_score, 85, lp.bond_xp,
      lp.vitals_at, lp.vitals_at, lp.vitals_at, lp.created_at
    FROM learner_pets lp
    ON CONFLICT (user_id, species) DO NOTHING;
    `,
  );
}

const dailyCreditsTableByClient = new WeakMap<object, boolean>();
async function hasDailyCreditsTable(tx: SqlClient): Promise<boolean> {
  if (await hasMigration(tx, "learning-001")) return true;
  const cached = dailyCreditsTableByClient.get(tx);
  if (cached !== undefined) return cached;
  const exists = Boolean(
    (
      await tx.query<{ exists: boolean }>(
        "SELECT to_regclass('public.daily_credits') IS NOT NULL AS exists",
      )
    ).rows[0]?.exists,
  );
  dailyCreditsTableByClient.set(tx, exists);
  return exists;
}

async function incrementMissionProgress(
  tx: SqlClient,
  userId: string,
  missionId: string,
  periodKey: string,
  target: number,
): Promise<void> {
  await tx.query(
    `INSERT INTO pet_mission_progress(user_id, mission_id, period_key, progress, target)
     VALUES ($1, $2, $3, 1, $4)
     ON CONFLICT (user_id, mission_id, period_key)
     DO UPDATE SET progress = LEAST(pet_mission_progress.target, pet_mission_progress.progress + 1)`,
    [userId, missionId, periodKey, target],
  );
}

async function countWeeklyStudyDays(
  client: SqlClient,
  userId: string,
  dayYmd: string,
): Promise<{ weekKey: string; distinctDays: number }> {
  const bounds = isoWeekBounds(dayYmd);
  const includeLegacy = await hasDailyCreditsTable(client);
  const sql = includeLegacy
    ? `SELECT count(DISTINCT d)::int AS days FROM (
         SELECT credit_day AS d FROM learning_streak_events
         WHERE user_id = $1 AND credit_day >= $2 AND credit_day <= $3
         UNION
         SELECT day AS d FROM daily_credits
         WHERE user_id = $1 AND day >= $2 AND day <= $3
         UNION
         SELECT period_key AS d FROM pet_mission_progress
         WHERE user_id = $1
           AND mission_id IN ('daily_lesson_or_review', 'daily_writing_sprint')
           AND progress >= 1
           AND period_key >= $2 AND period_key <= $3
       ) study_days`
    : `SELECT count(DISTINCT d)::int AS days FROM (
         SELECT credit_day AS d FROM learning_streak_events
         WHERE user_id = $1 AND credit_day >= $2 AND credit_day <= $3
         UNION
         SELECT period_key AS d FROM pet_mission_progress
         WHERE user_id = $1
           AND mission_id IN ('daily_lesson_or_review', 'daily_writing_sprint')
           AND progress >= 1
           AND period_key >= $2 AND period_key <= $3
       ) study_days`;
  const distinctDays =
    (await client.query<{ days: number }>(sql, [userId, bounds.startDay, bounds.endDay]))
      .rows[0]?.days ?? 0;
  return { weekKey: bounds.weekKey, distinctDays };
}

async function syncWeeklyThreeDayStreak(
  tx: SqlClient,
  userId: string,
  dayYmd: string,
): Promise<void> {
  const { weekKey, distinctDays } = await countWeeklyStudyDays(tx, userId, dayYmd);
  if (distinctDays > 0) {
    await tx.query(
      `INSERT INTO pet_mission_progress(user_id, mission_id, period_key, progress, target)
       VALUES ($1, 'weekly_three_day_streak', $2, LEAST(3, $3::int), 3)
       ON CONFLICT (user_id, mission_id, period_key)
       DO UPDATE SET progress = LEAST(
         pet_mission_progress.target,
         GREATEST(pet_mission_progress.progress, EXCLUDED.progress)
       )`,
      [userId, weekKey, distinctDays],
    );
  }
}

async function computeAuthoritativeStreak(
  tx: SqlClient,
  userId: string,
  todayYmd: string,
): Promise<number> {
  const includeLegacy = await hasDailyCreditsTable(tx);
  const sql = includeLegacy
    ? `SELECT d AS day FROM (
         SELECT credit_day AS d FROM learning_streak_events WHERE user_id = $1
         UNION
         SELECT day AS d FROM daily_credits WHERE user_id = $1
       ) s ORDER BY d DESC LIMIT 366`
    : `SELECT DISTINCT credit_day AS day FROM learning_streak_events
       WHERE user_id = $1 ORDER BY day DESC LIMIT 366`;
  const days = (await tx.query<{ day: string }>(sql, [userId])).rows.map(
    (row) => row.day,
  );
  const cursor = new Date(`${todayYmd}T00:00:00Z`);
  if (!days.includes(todayYmd)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  for (const day of days) {
    if (day > todayYmd) continue;
    if (day !== utcDayKey(cursor)) break;
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export async function recordPetMissionEvent(
  tx: SqlClient,
  principal: Principal,
  kind: PetMissionEventKind,
  sourceId: string,
): Promise<{ credited: boolean; day: string; weekKey: string }> {
  const clock = await streakClock(tx, principal);
  const weekKey = isoWeekKey(clock.day);
  const inserted = await tx.query<{ source_id: string }>(
    `INSERT INTO pet_activity_receipts(user_id, event_kind, source_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, event_kind, source_id) DO NOTHING
     RETURNING source_id`,
    [principal.userId, kind, sourceId],
  );
  if (!inserted.rows.length) {
    return { credited: false, day: clock.day, weekKey };
  }

  switch (kind) {
    case "adaptive_session":
      await incrementMissionProgress(
        tx,
        principal.userId,
        "daily_lesson_or_review",
        clock.day,
        1,
      );
      await incrementMissionProgress(
        tx,
        principal.userId,
        "weekly_five_lessons",
        weekKey,
        5,
      );
      break;
    case "lesson_pass":
      await incrementMissionProgress(
        tx,
        principal.userId,
        "daily_lesson_or_review",
        clock.day,
        1,
      );
      await incrementMissionProgress(
        tx,
        principal.userId,
        "weekly_five_lessons",
        weekKey,
        5,
      );
      break;
    case "srs_review":
      await incrementMissionProgress(
        tx,
        principal.userId,
        "daily_lesson_or_review",
        clock.day,
        1,
      );
      break;
    case "writing_sprint":
      await incrementMissionProgress(
        tx,
        principal.userId,
        "daily_writing_sprint",
        clock.day,
        1,
      );
      break;
    case "study_share":
      await incrementMissionProgress(
        tx,
        principal.userId,
        "daily_study_share",
        clock.day,
        1,
      );
      await incrementMissionProgress(
        tx,
        principal.userId,
        "weekly_share_two",
        weekKey,
        2,
      );
      break;
  }

  await syncWeeklyThreeDayStreak(tx, principal.userId, clock.day);
  if (kind === "lesson_pass" || kind === "srs_review" || kind === "adaptive_session") {
    await recordPetRecoveryStudyDay(tx, principal.userId, clock.day, clock.now);
  }
  return { credited: true, day: clock.day, weekKey };
}

async function hydratePetProfiles(
  tx: SqlClient,
  userId: string,
  now: Date,
): Promise<PetProfile[]> {
  let rows = (
    await tx.query<CollectionPetRow>(
      `SELECT id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp, vitals_at, last_active_at, last_fed_at, locked_at, offline_duration_ms, locked_until, recovery_streak_target, recovery_streak_days, last_recovery_day, created_at FROM learner_pet_collection
       WHERE user_id = $1
       ORDER BY is_active DESC, created_at ASC`,
      [userId],
    )
  ).rows;

  if (!rows.length) {
    const legacy = (
      await tx.query<PetRow>(
        "SELECT user_id, species, pet_name, hunger, mood_score, bond_xp, vitals_at, created_at FROM learner_pets WHERE user_id = $1",
        [userId],
      )
    ).rows[0];
    if (legacy) {
      await tx.query(
        `INSERT INTO learner_pet_collection (
           id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp,
           vitals_at, last_active_at, last_fed_at, recovery_streak_target, created_at
         )
         VALUES ($1, $1, $2, $3, TRUE, $4, $5, 85, $6, $7, $7, $7, $9, $8)
         ON CONFLICT (user_id, species) DO NOTHING`,
        [
          legacy.user_id,
          legacy.species,
          legacy.pet_name,
          legacy.hunger,
          legacy.mood_score,
          legacy.bond_xp,
          legacy.vitals_at.toISOString(),
          legacy.created_at.toISOString(),
          PET_HIBERNATION_WAKE_DAYS,
        ],
      );
      rows = (
        await tx.query<CollectionPetRow>(
          `SELECT id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp, vitals_at, last_active_at, last_fed_at, locked_at, offline_duration_ms, locked_until, recovery_streak_target, recovery_streak_days, last_recovery_day, created_at FROM learner_pet_collection
           WHERE user_id = $1
           ORDER BY is_active DESC, created_at ASC`,
          [userId],
        )
      ).rows;
    }
  }

  const profiles: PetProfile[] = [];
  const updateIds: string[] = [];
  const updateOps: string[] = [];
  const updateLockedAt: (string | null)[] = [];
  const updateOfflineMs: number[] = [];
  const updateLockedUntil: (string | null)[] = [];
  const updateAffinity: number[] = [];
  const nowIso = now.toISOString();

  for (const row of rows) {
    const evalState = computePetAffinityAndLock({
      hunger: row.hunger,
      moodScore: row.mood_score,
      affinity: row.affinity,
      vitalsAt: row.vitals_at,
      lastActiveAt: row.last_active_at,
      now,
      isActive: Boolean(row.is_active),
      lockedAt: row.locked_at,
      offlineDurationMs: Number(row.offline_duration_ms ?? 0),
      lockedUntil: row.locked_until,
      recoveryStreakDays: row.recovery_streak_days,
      recoveryStreakTarget: row.recovery_streak_target,
      lastRecoveryDay: row.last_recovery_day,
    });

    if (evalState.justLocked && evalState.lockState.lockedAt && evalState.lockState.lockedUntil) {
      updateIds.push(row.id);
      updateOps.push("lock");
      updateLockedAt.push(evalState.lockState.lockedAt);
      updateOfflineMs.push(evalState.lockState.offlineDurationMs);
      updateLockedUntil.push(evalState.lockState.lockedUntil);
      updateAffinity.push(evalState.affinity);
    } else if (row.locked_at && !evalState.lockState.isLocked) {
      updateIds.push(row.id);
      updateOps.push("unlock");
      updateLockedAt.push(null);
      updateOfflineMs.push(0);
      updateLockedUntil.push(null);
      updateAffinity.push(0);
    }

    const stageInfo = computePetStage(row.bond_xp);
    profiles.push({
      id: row.id,
      species: row.species,
      petName: row.pet_name,
      isActive: Boolean(row.is_active),
      hunger: evalState.hunger,
      moodScore: evalState.moodScore,
      mood: evalState.mood,
      affinity: evalState.affinity,
      bondXp: row.bond_xp,
      stage: stageInfo.stage,
      nextStageXp: stageInfo.nextStageXp,
      vitalsAt: new Date(row.vitals_at).toISOString(),
      lastActiveAt: new Date(row.last_active_at).toISOString(),
      lastFedAt: new Date(row.last_fed_at).toISOString(),
      warningLevel: evalState.warningLevel,
      warningReasons: evalState.warningReasons,
      lockState: evalState.lockState,
      createdAt: new Date(row.created_at).toISOString(),
    });
  }

  if (updateIds.length > 0) {
    await tx.query(
      `UPDATE learner_pet_collection AS p
       SET locked_at = CASE WHEN u.op = 'lock' THEN u.locked_at ELSE NULL END,
           offline_duration_ms = CASE WHEN u.op = 'lock' THEN u.offline_duration_ms ELSE 0 END,
           locked_until = CASE WHEN u.op = 'lock' THEN u.locked_until ELSE NULL END,
           recovery_streak_days = CASE WHEN u.op = 'lock' THEN p.recovery_streak_days ELSE 0 END,
           last_recovery_day = CASE WHEN u.op = 'lock' THEN p.last_recovery_day ELSE NULL END,
           affinity = CASE WHEN u.op = 'lock' THEN u.affinity ELSE GREATEST(p.affinity, 50) END,
           hunger = CASE WHEN u.op = 'lock' THEN p.hunger ELSE GREATEST(p.hunger, 60) END,
           mood_score = CASE WHEN u.op = 'lock' THEN p.mood_score ELSE GREATEST(p.mood_score, 65) END,
           vitals_at = CASE WHEN u.op = 'lock' THEN p.vitals_at ELSE $7::timestamptz END,
           last_active_at = CASE WHEN u.op = 'lock' THEN p.last_active_at ELSE $7::timestamptz END
       FROM unnest(
         $1::uuid[],
         $2::text[],
         $3::timestamptz[],
         $4::bigint[],
         $5::timestamptz[],
         $6::integer[]
       ) AS u(id, op, locked_at, offline_duration_ms, locked_until, affinity)
       WHERE p.id = u.id
         AND p.user_id = $8
         AND (u.op <> 'lock' OR p.locked_at IS NULL)`,
      [
        updateIds,
        updateOps,
        updateLockedAt,
        updateOfflineMs,
        updateLockedUntil,
        updateAffinity,
        nowIso,
        userId,
      ],
    );
  }

  return profiles;
}

async function buildPetSnapshot(
  tx: SqlClient,
  principal: Principal,
  clock: { now: Date; timezone: string; day: string },
  options: { readOnly?: boolean } = {},
): Promise<PetSnapshot> {
  const weekKey = isoWeekKey(clock.day);
  let liveWeeklyDays = 0;
  if (options.readOnly) {
    liveWeeklyDays = (await countWeeklyStudyDays(tx, principal.userId, clock.day)).distinctDays;
  } else {
    await syncWeeklyThreeDayStreak(tx, principal.userId, clock.day);
  }

  const pets = await hydratePetProfiles(tx, principal.userId, clock.now);

  const invRows = (
    await tx.query<{ food_kind: FoodKind; quantity: number }>(
      "SELECT food_kind, quantity FROM pet_food_inventory WHERE user_id = $1",
      [principal.userId],
    )
  ).rows;
  const inventory: PetInventory = {
    star_kibble: 0,
    ink_biscuit: 0,
    prism_nectar: 0,
  };
  for (const row of invRows) {
    if (FOOD_KINDS.includes(row.food_kind)) {
      inventory[row.food_kind] = row.quantity;
    }
  }

  const progressRows = (
    await tx.query<{
      mission_id: string;
      period_key: string;
      progress: number;
      target: number;
      claimed_at: Date | null;
    }>(
      `SELECT mission_id, period_key, progress, target, claimed_at
       FROM pet_mission_progress
       WHERE user_id = $1 AND period_key IN ($2, $3)`,
      [principal.userId, clock.day, weekKey],
    )
  ).rows;

  const progressMap = new Map(
    progressRows.map((row) => [`${row.mission_id}::${row.period_key}`, row]),
  );

  const rosterBonusMultiplier = computeRosterBonusMultiplier(pets.length);
  const missions: PetMissionProgress[] = PET_MISSIONS.map((def) => {
    const periodKey = def.cadence === "daily" ? clock.day : weekKey;
    const row = progressMap.get(`${def.id}::${periodKey}`);
    const progress =
      def.id === "weekly_three_day_streak" && options.readOnly
        ? Math.min(def.target, Math.max(row?.progress ?? 0, liveWeeklyDays))
        : (row?.progress ?? 0);
    const claimedAt = row?.claimed_at ? row.claimed_at.toISOString() : null;
    return {
      ...def,
      rewards: def.rewards.map((r) => ({
        foodKind: r.foodKind,
        quantity: scaleRewardQuantity(r.quantity, rosterBonusMultiplier),
      })),
      periodKey,
      progress,
      claimedAt,
      claimable: progress >= def.target && claimedAt === null,
    };
  });

  const ownedSpecies = pets.map((p) => p.species);
  const availableSpecies = PET_SPECIES.filter((sp) => !ownedSpecies.includes(sp));

  if (!pets.length) {
    return {
      adopted: false,
      pet: null,
      pets: [],
      activePetId: null,
      ownedSpecies: [],
      availableSpecies: [...PET_SPECIES],
      rosterBonusMultiplier,
      inventory,
      missions,
      serverTime: clock.now.toISOString(),
      day: clock.day,
      weekKey,
      timezone: clock.timezone,
    };
  }

  const activePet = pets.find((p) => p.isActive) ?? pets[0]!;

  return {
    adopted: true,
    pet: activePet,
    pets,
    activePetId: activePet.id,
    ownedSpecies,
    availableSpecies,
    rosterBonusMultiplier,
    inventory,
    missions,
    serverTime: clock.now.toISOString(),
    day: clock.day,
    weekKey,
    timezone: clock.timezone,
  };
}

export async function registerPetRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
): Promise<void> {
  await migratePet(db);

  app.get("/v1/pet", async (request, reply) => {
    const principal = principalOf(request, secret);
    reply.header("cache-control", "private, no-store");
    const clock = await readStreakClock(db, principal);
    const data = await buildPetSnapshot(db, principal, clock, { readOnly: true });
    return { data };
  });

  app.post<{ Body: { species: PetSpecies; petName: string } }>(
    "/v1/pet/adopt",
    {
      schema: {
        body: objectSchema({
          species: { type: "string", enum: [...PET_SPECIES] },
          petName: stringSchema(64, 1),
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const cleanName = request.body.petName.trim().replace(/\s+/g, " ");
      if (
        cleanName.length < 1 ||
        cleanName.length > 32 ||
        /[\u0000-\u001F\u007F]/.test(cleanName)
      ) {
        throw new AppError(400, "INVALID_INPUT", "Invalid pet name.");
      }

      const data = await db.transaction(async (tx) => {
        const clock = await streakClock(tx, principal);
        const nowIso = clock.now.toISOString();
        const inserted = await tx.query<{ user_id: string }>(
          `INSERT INTO learner_pets(user_id, species, pet_name, vitals_at, created_at)
           VALUES ($1, $2, $3, $4, $4)
           ON CONFLICT (user_id) DO NOTHING
           RETURNING user_id`,
          [principal.userId, request.body.species, cleanName, nowIso],
        );
        if (inserted.rows.length > 0) {
          await tx.query(
            `INSERT INTO learner_pet_collection(
               id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp,
               vitals_at, last_active_at, last_fed_at, recovery_streak_target, created_at
             )
             VALUES ($1, $2, $3, $4, TRUE, 80, 85, 85, 0, $5, $5, $5, $6, $5)
             ON CONFLICT (user_id, species) DO NOTHING`,
            [
              randomUUID(),
              principal.userId,
              request.body.species,
              cleanName,
              nowIso,
              PET_RECOVERY_STREAK_TARGET,
            ],
          );
          await tx.query(
            `INSERT INTO pet_food_inventory(user_id, food_kind, quantity)
             VALUES ($1, 'star_kibble', 2)
             ON CONFLICT (user_id, food_kind)
             DO UPDATE SET quantity = pet_food_inventory.quantity + 2`,
            [principal.userId],
          );
        }
        return buildPetSnapshot(tx, principal, clock);
      });
      return { data };
    },
  );

  app.post<{ Body: { species: PetSpecies; petName: string; setActive?: boolean } }>(
    "/v1/pet/collection/adopt",
    {
      schema: {
        body: objectSchema(
          {
            species: { type: "string", enum: [...PET_SPECIES] },
            petName: stringSchema(64, 1),
            setActive: { type: "boolean" },
          },
          ["species", "petName"],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const cleanName = request.body.petName.trim().replace(/\s+/g, " ");
      if (
        cleanName.length < 1 ||
        cleanName.length > 32 ||
        /[\u0000-\u001F\u007F]/.test(cleanName)
      ) {
        throw new AppError(400, "INVALID_INPUT", "Invalid pet name.");
      }

      const data = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `pet:${principal.userId}`);
        const clock = await streakClock(tx, principal);
        const nowIso = clock.now.toISOString();
        const existing = (
          await tx.query<CollectionPetRow>(
            "SELECT id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp, vitals_at, last_active_at, last_fed_at, locked_at, offline_duration_ms, locked_until, recovery_streak_target, recovery_streak_days, last_recovery_day, created_at FROM learner_pet_collection WHERE user_id = $1 FOR UPDATE",
            [principal.userId],
          )
        ).rows;
        if (existing.some((r) => r.species === request.body.species)) {
          throw new AppError(
            409,
            "PET_SPECIES_ALREADY_OWNED",
            "This companion species is already in your collection.",
          );
        }
        const currentActive = existing.find((r) => r.is_active) ?? existing[0];
        if (currentActive) {
          const evalActive = computePetAffinityAndLock({
            hunger: currentActive.hunger,
            moodScore: currentActive.mood_score,
            affinity: currentActive.affinity,
            vitalsAt: currentActive.vitals_at,
            lastActiveAt: currentActive.last_active_at,
            now: clock.now,
            isActive: Boolean(currentActive.is_active),
            lockedAt: currentActive.locked_at,
            offlineDurationMs: Number(currentActive.offline_duration_ms ?? 0),
            lockedUntil: currentActive.locked_until,
            recoveryStreakDays: currentActive.recovery_streak_days,
            recoveryStreakTarget: currentActive.recovery_streak_target,
            lastRecoveryDay: currentActive.last_recovery_day,
          });
          if (evalActive.lockState.isLocked) {
            throw new AppError(
              423,
              "PET_LOCKED",
              "Your companion is resting in hibernation. Study 3 consecutive days to wake them up.",
            );
          }
        }

        const makeActive = existing.length === 0 || request.body.setActive !== false;
        if (makeActive && existing.length > 0) {
          await tx.query(
            "UPDATE learner_pet_collection SET is_active = FALSE WHERE user_id = $1",
            [principal.userId],
          );
        }
        const newId = randomUUID();
        await tx.query(
          `INSERT INTO learner_pet_collection(
             id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp,
             vitals_at, last_active_at, last_fed_at, recovery_streak_target, created_at
           )
           VALUES ($1, $2, $3, $4, $5, 80, 85, 85, 0, $6, $6, $6, $7, $6)`,
          [
            newId,
            principal.userId,
            request.body.species,
            cleanName,
            makeActive,
            nowIso,
            PET_RECOVERY_STREAK_TARGET,
          ],
        );
        if (makeActive) {
          await tx.query(
            `INSERT INTO learner_pets(user_id, species, pet_name, hunger, mood_score, bond_xp, vitals_at, created_at)
             VALUES ($1, $2, $3, 80, 85, 0, $4, $4)
             ON CONFLICT (user_id) DO UPDATE SET
               species = EXCLUDED.species,
               pet_name = EXCLUDED.pet_name,
               hunger = EXCLUDED.hunger,
               mood_score = EXCLUDED.mood_score,
               bond_xp = EXCLUDED.bond_xp,
               vitals_at = EXCLUDED.vitals_at`,
            [principal.userId, request.body.species, cleanName, nowIso],
          );
        }
        if (existing.length === 0) {
          await tx.query(
            `INSERT INTO pet_food_inventory(user_id, food_kind, quantity)
             VALUES ($1, 'star_kibble', 2)
             ON CONFLICT (user_id, food_kind)
             DO UPDATE SET quantity = pet_food_inventory.quantity + 2`,
            [principal.userId],
          );
        }
        return buildPetSnapshot(tx, principal, clock);
      });
      return { data };
    },
  );

  app.post<{ Body: { species?: PetSpecies; petId?: string } }>(
    "/v1/pet/active",
    {
      schema: {
        body: objectSchema(
          {
            species: { type: "string", enum: [...PET_SPECIES] },
            petId: { type: "string", format: "uuid" },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      if (!request.body?.species && !request.body?.petId) {
        throw new AppError(400, "INVALID_INPUT", "Provide species or petId.");
      }

      const data = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `pet:${principal.userId}`);
        const clock = await streakClock(tx, principal);
        const rows = (
          await tx.query<CollectionPetRow>(
            "SELECT id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp, vitals_at, last_active_at, last_fed_at, locked_at, offline_duration_ms, locked_until, recovery_streak_target, recovery_streak_days, last_recovery_day, created_at FROM learner_pet_collection WHERE user_id = $1 FOR UPDATE",
            [principal.userId],
          )
        ).rows;
        const target = rows.find((r) =>
          request.body.petId ? r.id === request.body.petId : r.species === request.body.species,
        );
        if (!target) {
          throw new AppError(404, "PET_NOT_FOUND", "Companion not found in collection.");
        }
        await tx.query(
          "UPDATE learner_pet_collection SET is_active = (id = $2) WHERE user_id = $1",
          [principal.userId, target.id],
        );
        await tx.query(
          `INSERT INTO learner_pets(user_id, species, pet_name, hunger, mood_score, bond_xp, vitals_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (user_id) DO UPDATE SET
             species = EXCLUDED.species,
             pet_name = EXCLUDED.pet_name,
             hunger = EXCLUDED.hunger,
             mood_score = EXCLUDED.mood_score,
             bond_xp = EXCLUDED.bond_xp,
             vitals_at = EXCLUDED.vitals_at`,
          [
            principal.userId,
            target.species,
            target.pet_name,
            target.hunger,
            target.mood_score,
            target.bond_xp,
            new Date(target.vitals_at).toISOString(),
            new Date(target.created_at).toISOString(),
          ],
        );
        return buildPetSnapshot(tx, principal, clock);
      });
      return { data };
    },
  );

  app.post<{ Body: { missionId: string; periodKey: string; requestId: string } }>(
    "/v1/pet/missions/claim",
    {
      schema: {
        body: objectSchema({
          missionId: stringSchema(64, 1),
          periodKey: stringSchema(16, 8),
          requestId: { type: "string", format: "uuid" },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const { missionId, periodKey, requestId } = request.body;
      const mission = PET_MISSIONS.find((m) => m.id === missionId);
      if (!mission) {
        throw new AppError(404, "MISSION_NOT_FOUND", "Mission not found.");
      }
      const expectedPeriodRe =
        mission.cadence === "daily" ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-W\d{2}$/;
      if (!expectedPeriodRe.test(periodKey)) {
        throw new AppError(400, "INVALID_INPUT", "Invalid mission period.");
      }

      const fingerprint = hashPayload(["claim", missionId, periodKey]);
      const data = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `pet:${principal.userId}`);
        const clock = await streakClock(tx, principal);
        await tx.query(
          "SELECT user_id FROM learner_pets WHERE user_id = $1 FOR UPDATE",
          [principal.userId],
        );

        const receipt = (
          await tx.query<{ payload_hash: string; result: PetSnapshot }>(
            "SELECT payload_hash, result FROM pet_commands WHERE user_id = $1 AND request_id = $2",
            [principal.userId, requestId],
          )
        ).rows[0];
        if (receipt) {
          if (receipt.payload_hash !== fingerprint) {
            throw new AppError(
              409,
              "IDEMPOTENCY_CONFLICT",
              "Request ID already used with a different claim payload.",
            );
          }
          return receipt.result;
        }

        if (
          missionId === "weekly_three_day_streak" &&
          periodKey === isoWeekKey(clock.day)
        ) {
          await syncWeeklyThreeDayStreak(tx, principal.userId, clock.day);
        }

        const row = (
          await tx.query<{
            progress: number;
            target: number;
            claimed_at: Date | null;
          }>(
            `SELECT progress, target, claimed_at
             FROM pet_mission_progress
             WHERE user_id = $1 AND mission_id = $2 AND period_key = $3
             FOR UPDATE`,
            [principal.userId, missionId, periodKey],
          )
        ).rows[0];

        if (!row || row.progress < row.target) {
          throw new AppError(
            409,
            "MISSION_NOT_COMPLETE",
            "Mission target is not yet met.",
          );
        }
        if (row.claimed_at !== null) {
          throw new AppError(
            409,
            "MISSION_ALREADY_CLAIMED",
            "Mission reward already claimed.",
          );
        }

        await tx.query(
          `UPDATE pet_mission_progress
           SET claimed_at = clock_timestamp()
           WHERE user_id = $1 AND mission_id = $2 AND period_key = $3 AND claimed_at IS NULL`,
          [principal.userId, missionId, periodKey],
        );

        if (mission.rewards.length > 0) {
          const ownedCount =
            (
              await tx.query<{ cnt: number }>(
                "SELECT count(*)::int AS cnt FROM learner_pet_collection WHERE user_id = $1",
                [principal.userId],
              )
            ).rows[0]?.cnt ?? 1;
          const rosterMultiplier = computeRosterBonusMultiplier(ownedCount);
          await tx.query(
            `INSERT INTO pet_food_inventory(user_id, food_kind, quantity)
             SELECT $1, r.food_kind, r.quantity
             FROM UNNEST($2::text[], $3::integer[]) AS r(food_kind, quantity)
             ON CONFLICT (user_id, food_kind)
             DO UPDATE SET quantity = pet_food_inventory.quantity + EXCLUDED.quantity`,
            [
              principal.userId,
              mission.rewards.map((r) => r.foodKind),
              mission.rewards.map((r) => scaleRewardQuantity(r.quantity, rosterMultiplier)),
            ],
          );
        }

        const snapshot = await buildPetSnapshot(tx, principal, clock);
        await tx.query(
          `INSERT INTO pet_commands(user_id, request_id, payload_hash, result)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, request_id) DO NOTHING`,
          [principal.userId, requestId, fingerprint, JSON.stringify(snapshot)],
        );
        return snapshot;
      });
      return { data };
    },
  );

  app.post<{ Body: { foodKind: FoodKind; requestId: string } }>(
    "/v1/pet/feed",
    {
      schema: {
        body: objectSchema({
          foodKind: { type: "string", enum: [...FOOD_KINDS] },
          requestId: { type: "string", format: "uuid" },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const { foodKind, requestId } = request.body;
      if (!(foodKind in FOOD_CATALOG)) {
        throw new AppError(400, "INVALID_INPUT", "Invalid food kind.");
      }

      const fingerprint = hashPayload(["feed", foodKind]);
      const data = await db.transaction(async (tx) => {
        const clock = await streakClock(tx, principal);
        const collectionRows = (
          await tx.query<CollectionPetRow>(
            `SELECT id, user_id, species, pet_name, is_active, hunger, mood_score, affinity, bond_xp, vitals_at, last_active_at, last_fed_at, locked_at, offline_duration_ms, locked_until, recovery_streak_target, recovery_streak_days, last_recovery_day, created_at FROM learner_pet_collection
             WHERE user_id = $1
             ORDER BY is_active DESC, created_at ASC
             FOR UPDATE`,
            [principal.userId],
          )
        ).rows;
        const activeRow = collectionRows.find((r) => r.is_active) ?? collectionRows[0];

        const receipt = (
          await tx.query<{ payload_hash: string; result: PetSnapshot }>(
            "SELECT payload_hash, result FROM pet_commands WHERE user_id = $1 AND request_id = $2",
            [principal.userId, requestId],
          )
        ).rows[0];
        if (receipt) {
          if (receipt.payload_hash !== fingerprint) {
            throw new AppError(
              409,
              "IDEMPOTENCY_CONFLICT",
              "Request ID already used with a different feed payload.",
            );
          }
          return receipt.result;
        }

        if (!activeRow) {
          throw new AppError(404, "PET_NOT_FOUND", "Adopt a companion pet first.");
        }

        const nowAfter = (
          await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")
        ).rows[0]!.now;

        const evalState = computePetAffinityAndLock({
          hunger: activeRow.hunger,
          moodScore: activeRow.mood_score,
          affinity: activeRow.affinity,
          vitalsAt: activeRow.vitals_at,
          lastActiveAt: activeRow.last_active_at,
          now: nowAfter,
          isActive: Boolean(activeRow.is_active),
          lockedAt: activeRow.locked_at,
          offlineDurationMs: Number(activeRow.offline_duration_ms ?? 0),
          lockedUntil: activeRow.locked_until,
          recoveryStreakDays: activeRow.recovery_streak_days,
          recoveryStreakTarget: activeRow.recovery_streak_target,
          lastRecoveryDay: activeRow.last_recovery_day,
        });
        if (evalState.lockState.isLocked) {
          if (evalState.justLocked && evalState.lockState.lockedAt && evalState.lockState.lockedUntil) {
            await tx.query(
              `UPDATE learner_pet_collection
               SET locked_at = $2, offline_duration_ms = $3, locked_until = $4, affinity = $5
               WHERE id = $1 AND user_id = $6 AND locked_at IS NULL`,
              [
                activeRow.id,
                evalState.lockState.lockedAt,
                evalState.lockState.offlineDurationMs,
                evalState.lockState.lockedUntil,
                evalState.affinity,
                principal.userId,
              ],
            );
          }
          throw new AppError(
            423,
            "PET_LOCKED",
            "Your companion is resting in hibernation. Study 3 consecutive days to wake them up.",
          );
        }

        const updatedInv = await tx.query<{ quantity: number }>(
          `UPDATE pet_food_inventory
           SET quantity = quantity - 1
           WHERE user_id = $1 AND food_kind = $2 AND quantity >= 1
           RETURNING quantity`,
          [principal.userId, foodKind],
        );
        if (!updatedInv.rows.length) {
          throw new AppError(
            409,
            "INSUFFICIENT_FOOD",
            "Insufficient food in inventory.",
          );
        }

        const rosterMultiplier = computeRosterBonusMultiplier(collectionRows.length);
        const foodSpec = FOOD_CATALOG[foodKind];
        const fed = applyFeedToVitals(
          {
            hunger: evalState.hunger,
            moodScore: evalState.moodScore,
            bondXp: activeRow.bond_xp,
          },
          foodKind,
          rosterMultiplier,
        );
        const nextAffinity = Math.min(
          100,
          evalState.affinity + Math.round(foodSpec.moodDelta * 0.8),
        );
        const nowIso = nowAfter.toISOString();

        const spilloverHunger = Math.round(foodSpec.hungerDelta * FEED_SPILLOVER_RATIO);
        const spilloverMood = Math.round(foodSpec.moodDelta * FEED_SPILLOVER_RATIO);
        const spilloverAffinity = Math.round(foodSpec.moodDelta * 0.8 * FEED_SPILLOVER_RATIO);
        const feedIds: string[] = [activeRow.id];
        const feedHungers: number[] = [fed.hunger];
        const feedMoods: number[] = [fed.moodScore];
        const feedAffinities: number[] = [nextAffinity];
        const feedBondXps: number[] = [fed.bondXp];

        for (const row of collectionRows) {
          if (row.id === activeRow.id) continue;
          const restEval = computePetAffinityAndLock({
            hunger: row.hunger,
            moodScore: row.mood_score,
            affinity: row.affinity,
            vitalsAt: row.vitals_at,
            lastActiveAt: row.last_active_at,
            now: nowAfter,
            isActive: false,
            lockedAt: row.locked_at,
            offlineDurationMs: Number(row.offline_duration_ms ?? 0),
            lockedUntil: row.locked_until,
            recoveryStreakDays: row.recovery_streak_days,
            recoveryStreakTarget: row.recovery_streak_target,
            lastRecoveryDay: row.last_recovery_day,
          });
          if (restEval.lockState.isLocked) continue;
          feedIds.push(row.id);
          feedHungers.push(Math.min(100, restEval.hunger + spilloverHunger));
          feedMoods.push(Math.min(100, restEval.moodScore + spilloverMood));
          feedAffinities.push(Math.min(100, restEval.affinity + spilloverAffinity));
          feedBondXps.push(row.bond_xp);
        }

        await tx.query(
          `UPDATE learner_pet_collection AS p
           SET hunger = u.hunger,
               mood_score = u.mood_score,
               affinity = u.affinity,
               bond_xp = u.bond_xp,
               vitals_at = $6::timestamptz,
               last_active_at = CASE WHEN p.id = $8 THEN $6::timestamptz ELSE p.last_active_at END,
               last_fed_at = $6::timestamptz
           FROM unnest(
             $1::uuid[],
             $2::integer[],
             $3::integer[],
             $4::integer[],
             $5::integer[]
           ) AS u(id, hunger, mood_score, affinity, bond_xp)
           WHERE p.id = u.id
             AND p.user_id = $7`,
          [
            feedIds,
            feedHungers,
            feedMoods,
            feedAffinities,
            feedBondXps,
            nowIso,
            principal.userId,
            activeRow.id,
          ],
        );

        await tx.query(
          `UPDATE learner_pets
           SET hunger = $2, mood_score = $3, bond_xp = $4, vitals_at = $5
           WHERE user_id = $1`,
          [principal.userId, fed.hunger, fed.moodScore, fed.bondXp, nowIso],
        );

        const snapshot = await buildPetSnapshot(tx, principal, {
          ...clock,
          now: nowAfter,
        });
        await tx.query(
          `INSERT INTO pet_commands(user_id, request_id, payload_hash, result)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, request_id) DO NOTHING`,
          [principal.userId, requestId, fingerprint, JSON.stringify(snapshot)],
        );
        return snapshot;
      });
      return { data };
    },
  );

  app.post<{ Body: { courseLanguage?: string; streakDays?: number } }>(
    "/v1/pet/share",
    {
      schema: {
        body: objectSchema(
          {
            courseLanguage: { type: "string", enum: ["en", "zh", "vi"] },
            streakDays: { type: "integer", minimum: 0, maximum: 36500 },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const courseLanguage = request.body?.courseLanguage ?? "en";

      const data = await db.transaction(async (tx) => {
        const clock = await streakClock(tx, principal);
        const shareDay = clock.day;
        const petRow = (
          await tx.query<PetRow>(
            "SELECT user_id, species, pet_name, hunger, mood_score, bond_xp, vitals_at, created_at FROM learner_pets WHERE user_id = $1 FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];
        const serverStreak = await computeAuthoritativeStreak(
          tx,
          principal.userId,
          shareDay,
        );
        const cardPayload: PetShareCard = {
          shareId: randomUUID(),
          shareDay,
          species: petRow?.species ?? null,
          petName: petRow?.pet_name ?? null,
          stage: petRow ? computePetStage(petRow.bond_xp).stage : null,
          bondXp: petRow?.bond_xp ?? 0,
          streak: serverStreak,
          courseLanguage,
          createdAt: clock.now.toISOString(),
        };

        const inserted = (
          await tx.query<{ payload: PetShareCard }>(
            `INSERT INTO study_share_cards(id, user_id, share_day, payload)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, share_day) DO NOTHING
             RETURNING payload`,
            [
              cardPayload.shareId,
              principal.userId,
              shareDay,
              JSON.stringify(cardPayload),
            ],
          )
        ).rows[0];

        let credited = false;
        let shareCard: PetShareCard;
        if (inserted) {
          credited = true;
          shareCard = inserted.payload;
          await recordPetMissionEvent(tx, principal, "study_share", shareDay);
        } else {
          shareCard = (
            await tx.query<{ payload: PetShareCard }>(
              "SELECT payload FROM study_share_cards WHERE user_id = $1 AND share_day = $2",
              [principal.userId, shareDay],
            )
          ).rows[0]!.payload;
        }

        const snapshot = await buildPetSnapshot(tx, principal, clock);
        return { snapshot, shareCard, credited };
      });
      return { data };
    },
  );

  app.post<{
    Body: {
      kind: "writing_sprint";
      roundsCompleted: number;
      requestId: string;
    };
  }>(
    "/v1/pet/activity",
    {
      schema: {
        body: objectSchema({
          kind: { type: "string", enum: ["writing_sprint"] },
          roundsCompleted: { type: "integer", minimum: 1, maximum: 20 },
          requestId: { type: "string", format: "uuid" },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const { kind, roundsCompleted, requestId } = request.body;
      const fingerprint = hashPayload(["activity", kind, roundsCompleted]);

      const data = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `pet:${principal.userId}`);
        const clock = await streakClock(tx, principal);
        const receipt = (
          await tx.query<{
            payload_hash: string;
            result: { snapshot: PetSnapshot; credited: boolean };
          }>(
            "SELECT payload_hash, result FROM pet_commands WHERE user_id = $1 AND request_id = $2",
            [principal.userId, requestId],
          )
        ).rows[0];
        if (receipt) {
          if (receipt.payload_hash !== fingerprint) {
            throw new AppError(
              409,
              "IDEMPOTENCY_CONFLICT",
              "Request ID already used with a different activity payload.",
            );
          }
          return receipt.result;
        }

        const recorded = await recordPetMissionEvent(
          tx,
          principal,
          "writing_sprint",
          `sprint:${clock.day}`,
        );
        const snapshot = await buildPetSnapshot(tx, principal, clock);
        const result = { snapshot, credited: recorded.credited };
        await tx.query(
          `INSERT INTO pet_commands(user_id, request_id, payload_hash, result)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, request_id) DO NOTHING`,
          [principal.userId, requestId, fingerprint, JSON.stringify(result)],
        );
        return result;
      });
      return { data };
    },
  );

  app.post(
    "/v1/admin/sandbox/pet-food",
    {
      schema: {
        body: objectSchema({}),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      reply.header("cache-control", "private, no-store");
      const grantedQuantity = 9999;

      const data = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `pet:${principal.userId}`);
        const clock = await streakClock(tx, principal);
        await tx.query(
          `INSERT INTO pet_food_inventory(user_id, food_kind, quantity)
           SELECT $1, kind, $3
           FROM UNNEST($2::text[]) AS kind
           ON CONFLICT (user_id, food_kind)
           DO UPDATE SET quantity = $3`,
          [principal.userId, [...FOOD_KINDS], grantedQuantity],
        );
        const hasAudit = (
          await tx.query<{ reg: string | null }>(
            "SELECT to_regclass('public.account_audit')::text AS reg",
          )
        ).rows[0]?.reg;
        if (hasAudit) {
          await tx.query(
            "INSERT INTO account_audit(id, actor, target, action) VALUES($1, $2, $3, $4)",
            [
              randomUUID(),
              principal.userId,
              principal.userId,
              "admin.sandbox.pet_food_9999",
            ],
          );
        }
        const snapshot = await buildPetSnapshot(tx, principal, clock);
        return {
          grantedQuantity,
          inventory: snapshot.inventory,
          snapshot,
        };
      });
      return { data };
    },
  );
}
