import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  objectSchema,
  principalOf,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  FOOD_CATALOG,
  FOOD_KINDS,
  PET_MISSIONS,
  PET_SPECIES,
  applyFeedToVitals,
  computeDecayedVitals,
  computePetStage,
  isoWeekBounds,
  isoWeekKey,
  type FoodKind,
  type PetInventory,
  type PetMissionProgress,
  type PetShareCard,
  type PetSnapshot,
  type PetSpecies,
} from "../../packages/contracts/pet.js";
import { migrateStreaks, streakClock } from "./streak.js";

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
}

let cachedHasDailyCredits: boolean | undefined;
async function hasDailyCreditsTable(tx: SqlClient): Promise<boolean> {
  if (cachedHasDailyCredits === true) return true;
  const exists = Boolean(
    (
      await tx.query<{ exists: boolean }>(
        "SELECT to_regclass('public.daily_credits') IS NOT NULL AS exists",
      )
    ).rows[0]?.exists,
  );
  if (exists) cachedHasDailyCredits = true;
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

async function syncWeeklyThreeDayStreak(
  tx: SqlClient,
  userId: string,
  dayYmd: string,
): Promise<void> {
  const bounds = isoWeekBounds(dayYmd);
  const includeLegacy = await hasDailyCreditsTable(tx);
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
    (await tx.query<{ days: number }>(sql, [userId, bounds.startDay, bounds.endDay]))
      .rows[0]?.days ?? 0;

  if (distinctDays > 0) {
    await tx.query(
      `INSERT INTO pet_mission_progress(user_id, mission_id, period_key, progress, target)
       VALUES ($1, 'weekly_three_day_streak', $2, LEAST(3, $3::int), 3)
       ON CONFLICT (user_id, mission_id, period_key)
       DO UPDATE SET progress = LEAST(
         pet_mission_progress.target,
         GREATEST(pet_mission_progress.progress, EXCLUDED.progress)
       )`,
      [userId, bounds.weekKey, distinctDays],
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
    if (day !== cursor.toISOString().slice(0, 10)) break;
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
  return { credited: true, day: clock.day, weekKey };
}

async function buildPetSnapshot(
  tx: SqlClient,
  principal: Principal,
  clock: { now: Date; timezone: string; day: string },
): Promise<PetSnapshot> {
  const weekKey = isoWeekKey(clock.day);
  await syncWeeklyThreeDayStreak(tx, principal.userId, clock.day);

  const petRow = (
    await tx.query<PetRow>(
      "SELECT * FROM learner_pets WHERE user_id = $1",
      [principal.userId],
    )
  ).rows[0];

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

  const missions: PetMissionProgress[] = PET_MISSIONS.map((def) => {
    const periodKey = def.cadence === "daily" ? clock.day : weekKey;
    const row = progressMap.get(`${def.id}::${periodKey}`);
    const progress = row?.progress ?? 0;
    const claimedAt = row?.claimed_at ? row.claimed_at.toISOString() : null;
    return {
      ...def,
      periodKey,
      progress,
      claimedAt,
      claimable: progress >= def.target && claimedAt === null,
    };
  });

  if (!petRow) {
    return {
      adopted: false,
      pet: null,
      inventory,
      missions,
      serverTime: clock.now.toISOString(),
      day: clock.day,
      weekKey,
      timezone: clock.timezone,
    };
  }

  const decayed = computeDecayedVitals({
    hunger: petRow.hunger,
    moodScore: petRow.mood_score,
    lastUpdatedAt: petRow.vitals_at,
    now: clock.now,
  });
  const stageInfo = computePetStage(petRow.bond_xp);

  return {
    adopted: true,
    pet: {
      species: petRow.species,
      petName: petRow.pet_name,
      hunger: decayed.hunger,
      moodScore: decayed.moodScore,
      mood: decayed.mood,
      bondXp: petRow.bond_xp,
      stage: stageInfo.stage,
      nextStageXp: stageInfo.nextStageXp,
      vitalsAt: petRow.vitals_at.toISOString(),
      createdAt: petRow.created_at.toISOString(),
    },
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
    const data = await db.transaction(async (tx) => {
      const clock = await streakClock(tx, principal);
      return buildPetSnapshot(tx, principal, clock);
    });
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
        const inserted = await tx.query<{ user_id: string }>(
          `INSERT INTO learner_pets(user_id, species, pet_name, vitals_at, created_at)
           VALUES ($1, $2, $3, $4, $4)
           ON CONFLICT (user_id) DO NOTHING
           RETURNING user_id`,
          [principal.userId, request.body.species, cleanName, clock.now.toISOString()],
        );
        if (inserted.rows.length > 0) {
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

        for (const reward of mission.rewards) {
          await tx.query(
            `INSERT INTO pet_food_inventory(user_id, food_kind, quantity)
             VALUES ($1, $2, $3)
             ON CONFLICT (user_id, food_kind)
             DO UPDATE SET quantity = pet_food_inventory.quantity + EXCLUDED.quantity`,
            [principal.userId, reward.foodKind, reward.quantity],
          );
        }

        const snapshot = await buildPetSnapshot(tx, principal, clock);
        await tx.query(
          `INSERT INTO pet_commands(user_id, request_id, payload_hash, result)
           VALUES ($1, $2, $3, $4)`,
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
        const petRow = (
          await tx.query<PetRow>(
            "SELECT * FROM learner_pets WHERE user_id = $1 FOR UPDATE",
            [principal.userId],
          )
        ).rows[0];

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

        if (!petRow) {
          throw new AppError(404, "PET_NOT_FOUND", "Adopt a companion pet first.");
        }

        const invRow = (
          await tx.query<{ quantity: number }>(
            "SELECT quantity FROM pet_food_inventory WHERE user_id = $1 AND food_kind = $2 FOR UPDATE",
            [principal.userId, foodKind],
          )
        ).rows[0];
        if (!invRow || invRow.quantity < 1) {
          throw new AppError(
            409,
            "INSUFFICIENT_FOOD",
            "Insufficient food in inventory.",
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

        const nowAfter = (
          await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")
        ).rows[0]!.now;
        const decayed = computeDecayedVitals({
          hunger: petRow.hunger,
          moodScore: petRow.mood_score,
          lastUpdatedAt: petRow.vitals_at,
          now: nowAfter,
        });
        const fed = applyFeedToVitals(
          {
            hunger: decayed.hunger,
            moodScore: decayed.moodScore,
            bondXp: petRow.bond_xp,
          },
          foodKind,
        );

        await tx.query(
          `UPDATE learner_pets
           SET hunger = $2, mood_score = $3, bond_xp = $4, vitals_at = $5
           WHERE user_id = $1`,
          [
            principal.userId,
            fed.hunger,
            fed.moodScore,
            fed.bondXp,
            nowAfter.toISOString(),
          ],
        );

        const snapshot = await buildPetSnapshot(tx, principal, {
          ...clock,
          now: nowAfter,
        });
        await tx.query(
          `INSERT INTO pet_commands(user_id, request_id, payload_hash, result)
           VALUES ($1, $2, $3, $4)`,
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
            "SELECT * FROM learner_pets WHERE user_id = $1 FOR UPDATE",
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
           VALUES ($1, $2, $3, $4)`,
          [principal.userId, requestId, fingerprint, JSON.stringify(result)],
        );
        return result;
      });
      return { data };
    },
  );
}
