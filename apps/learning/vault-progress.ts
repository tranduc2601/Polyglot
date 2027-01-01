import type { FastifyInstance } from "fastify";
import { hasMigration, readClientOf, runRead, type Database } from "../../packages/runtime/database.js";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import type { VaultLanguage, VaultLevel, VaultResource } from "../../packages/contracts/vault.js";
import {
  estimateVaultReadMinutes,
  groupVaultReadingPacks,
  type VaultReadingPack,
} from "../../packages/contracts/vault-reader.js";
import { migrateMastery, readOnboardingMode } from "./mastery.js";
import { recordImplicitRecommenderOutcome } from "./recommender.js";
import { createVaultStore } from "./vault.js";

export interface VaultProgressRowPayload {
  resourceId: string;
  sectionIndex: number;
  totalSections: number;
  percent: number;
  completed: boolean;
  lastReadAt: string;
}

async function migrateVaultProgress(db: Database): Promise<void> {
  await migrateMastery(db);
  await db.migrate(
    "learning-vault-progress-v1",
    `
    CREATE TABLE IF NOT EXISTS learning_vault_progress (
      user_id UUID NOT NULL,
      resource_id TEXT NOT NULL,
      section_index INTEGER NOT NULL DEFAULT 0 CHECK (section_index >= 0),
      total_sections INTEGER NOT NULL DEFAULT 1 CHECK (total_sections >= 1),
      percent INTEGER NOT NULL DEFAULT 0 CHECK (percent BETWEEN 0 AND 100),
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, resource_id)
    );
    CREATE INDEX IF NOT EXISTS learning_vault_progress_user_idx
      ON learning_vault_progress(user_id, last_read_at DESC);
    `,
  );
}

function targetVaultLevelsForLearner(
  language: "en" | "zh" | "vi",
  placementLevel: number | null,
  zeroStartLocked: boolean,
): { levels: VaultLevel[]; maxReadMinutes?: number; bandLabel: string } {
  if (zeroStartLocked || placementLevel === null || placementLevel <= 1) {
    if (language === "zh") {
      return { levels: ["HSK1-3"], maxReadMinutes: 8, bandLabel: "HSK1-3" };
    }
    return {
      levels: language === "vi" ? ["A1-A2", "VSTEP1-6"] : ["A1-A2"],
      maxReadMinutes: 8,
      bandLabel: "A1-A2",
    };
  }
  if (placementLevel <= 3) {
    if (language === "zh") {
      return { levels: ["HSK1-3", "HSK4-6"], maxReadMinutes: 15, bandLabel: "HSK4-6" };
    }
    return { levels: ["A1-A2", "B1-B2"], maxReadMinutes: 15, bandLabel: "B1-B2" };
  }
  if (language === "zh") {
    return { levels: ["HSK4-6", "HSK7-9"], bandLabel: "HSK7-9" };
  }
  return { levels: ["B1-B2", "C1-C2"], bandLabel: "C1-C2" };
}

export async function registerVaultProgressRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
  store = createVaultStore(),
) {
  await migrateVaultProgress(db);

  app.get("/v1/vault/progress", async (request, reply) => {
    const principal = principalOf(request, secret);
    reply.header("cache-control", "private, no-store");
    const rows = (
      await runRead<{
        resource_id: string;
        section_index: number;
        total_sections: number;
        percent: number;
        completed: boolean;
        last_read_at: Date;
      }>(
        db,
        `SELECT resource_id, section_index, total_sections, percent, completed, last_read_at
         FROM learning_vault_progress
         WHERE user_id=$1
         ORDER BY last_read_at DESC
         LIMIT 200`,
        [principal.userId],
      )
    ).rows;
    return {
      data: {
        items: rows.map((r) => ({
          resourceId: r.resource_id,
          sectionIndex: r.section_index,
          totalSections: r.total_sections,
          percent: r.percent,
          completed: r.completed,
          lastReadAt: new Date(r.last_read_at).toISOString(),
        })) satisfies VaultProgressRowPayload[],
      },
    };
  });

  app.put<{
    Params: { id: string };
    Body: {
      sectionIndex: number;
      totalSections?: number;
      percent: number;
      completed?: boolean;
      language?: "en" | "zh" | "vi";
    };
  }>(
    "/v1/vault/progress/:id",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^vault-[a-f0-9]{24}$" },
        }),
        body: objectSchema(
          {
            sectionIndex: { type: "integer", minimum: 0, maximum: 500 },
            totalSections: { type: "integer", minimum: 1, maximum: 500 },
            percent: { type: "integer", minimum: 0, maximum: 100 },
            completed: { type: "boolean" },
            language: { type: "string", enum: ["en", "zh", "vi"] },
          },
          ["sectionIndex", "percent"],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const totalSections = Math.max(1, request.body.totalSections ?? 1);
      const sectionIndex = Math.min(totalSections - 1, Math.max(0, request.body.sectionIndex));
      const percent = Math.min(100, Math.max(0, Math.round(request.body.percent)));
      const completed = Boolean(request.body.completed) || percent >= 100;

      const saved = await db.transaction(async (tx) => {
        const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
        await tx.query(
          `INSERT INTO learning_vault_progress(user_id, resource_id, section_index, total_sections, percent, completed, last_read_at)
           VALUES($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (user_id, resource_id) DO UPDATE SET
             section_index = EXCLUDED.section_index,
             total_sections = EXCLUDED.total_sections,
             percent = GREATEST(learning_vault_progress.percent, EXCLUDED.percent),
             completed = learning_vault_progress.completed OR EXCLUDED.completed,
             last_read_at = EXCLUDED.last_read_at`,
          [
            principal.userId,
            request.params.id,
            sectionIndex,
            totalSections,
            percent,
            completed,
            now.toISOString(),
          ],
        );
        if (completed) {
          try {
            await recordImplicitRecommenderOutcome(tx, {
              userId: principal.userId,
              language: request.body.language ?? "en",
              arm: "vault_graded_reading",
              itemId: request.params.id,
              completed: true,
              accuracy: 0.9,
            });
          } catch (err) {
            const code = (err as { code?: string })?.code ?? null;
            if (code !== "42P01") {
              console.warn(
                JSON.stringify({
                  level: "warn",
                  event: "vault_recommender_outcome_failed",
                  code,
                  errorName: err instanceof Error ? err.name : "UnknownError",
                }),
              );
            }
          }
        }
        return {
          resourceId: request.params.id,
          sectionIndex,
          totalSections,
          percent,
          completed,
          lastReadAt: now.toISOString(),
        } satisfies VaultProgressRowPayload;
      });

      return { data: { item: saved } };
    },
  );

  app.get<{ Querystring: { language?: "en" | "zh" | "vi" } }>(
    "/v1/vault/recommendations",
    {
      schema: {
        querystring: objectSchema(
          { language: { type: "string", enum: ["en", "zh", "vi"] } },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");

      const reader = readClientOf(db);
      const hasEnrollments = await hasMigration(reader, "learning-001");
      const [onboarding, enrollments, progressRows] = await Promise.all([
        readOnboardingMode(reader, principal.userId),
        hasEnrollments
          ? runRead<{ language: string; placement_level: number | null }>(
              db,
              "SELECT language, placement_level FROM enrollments WHERE user_id=$1 ORDER BY created_at DESC LIMIT 10",
              [principal.userId],
            ).then((r) => r.rows)
          : Promise.resolve([] as Array<{ language: string; placement_level: number | null }>),
        runRead<{
          resource_id: string;
          section_index: number;
          total_sections: number;
          percent: number;
          completed: boolean;
          last_read_at: Date;
        }>(
          db,
          `SELECT resource_id, section_index, total_sections, percent, completed, last_read_at
           FROM learning_vault_progress
           WHERE user_id=$1
           ORDER BY last_read_at DESC
           LIMIT 20`,
          [principal.userId],
        ).then((r) => r.rows),
      ]);

      const language: "en" | "zh" | "vi" =
        request.query.language ??
        (enrollments[0]?.language === "zh" || enrollments[0]?.language === "vi"
          ? enrollments[0].language
          : "en");
      const maxPlacement = enrollments.reduce<number | null>(
        (acc, e) =>
          e.placement_level === null
            ? acc
            : acc === null
              ? e.placement_level
              : Math.max(acc, e.placement_level),
        null,
      );
      const target = targetVaultLevelsForLearner(
        language,
        maxPlacement,
        onboarding.onboardingMode === "zero_start",
      );

      // Search Vault (lets 503 VAULT_UNAVAILABLE propagate honestly when catalog is missing)
      const langsForVault: VaultLanguage[] = [language, "trilingual"];
      let levelPage = await store.search({
        language: langsForVault,
        level: target.levels,
        includeAcademicDrafts: false,
        maxReadMinutes: target.maxReadMinutes,
        pageSize: 30,
      });
      if (levelPage.items.length < 3) {
        levelPage = await store.search({
          language: langsForVault,
          includeAcademicDrafts: false,
          pageSize: 30,
        });
      }

      const recommendedForLevel = levelPage.items
        .slice(0, 6)
        .map((item) => ({
          ...item,
          readingMinutes: estimateVaultReadMinutes(item),
        }));
      const readingPacks: VaultReadingPack[] = groupVaultReadingPacks(levelPage.items, 6);

      const continueCandidates = progressRows.filter((p) => p.percent > 0 && !p.completed).slice(0, 4);
      const continueReading: Array<{
        resource: VaultResource;
        progress: VaultProgressRowPayload;
      }> = [];
      for (const p of continueCandidates) {
        try {
          const detail = await store.resource(p.resource_id);
          continueReading.push({
            resource: {
              ...detail,
              readingMinutes: estimateVaultReadMinutes(detail),
            },
            progress: {
              resourceId: p.resource_id,
              sectionIndex: p.section_index,
              totalSections: p.total_sections,
              percent: p.percent,
              completed: p.completed,
              lastReadAt: new Date(p.last_read_at).toISOString(),
            },
          });
        } catch (err) {
          // Ignore deleted/missing IDs, but rethrow unexpected store outages
          if ((err as { statusCode?: number }).statusCode === 503) throw err;
        }
      }

      return {
        data: {
          language,
          learnerLevelBand: target.bandLabel,
          continueReading,
          recommendedForLevel,
          readingPacks,
        },
      };
    },
  );
}
