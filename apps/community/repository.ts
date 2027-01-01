import { randomUUID, createHash, randomBytes } from "node:crypto";
import { advisoryLock, hasMigration, readClientOf, runRead, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { withTransaction } from "../../packages/runtime/concurrency.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  EN_INTRODUCTIONS_QUESTIONS,
  normalizeAnswer,
  type StarterQuestion,
} from "../../packages/contracts/starter-snippets.js";
type ContentQuestion = StarterQuestion;
import { chineseRankedQuestions, selectRankedQuestions } from "./questions.js";
import { publicQuestion } from "../../packages/contracts/index.js";
import { migrateAntiChurn, matchmakingCooldown, requireMatchmakingAvailable, recordChurn } from "./anti-churn.js";
import { migrateRoomSafety, freezeRoomSafety } from "./safety.js";
import type {
  RankingPreferenceInput,
  RankingPreference,
  RankingDisplayMode,
} from "../../packages/contracts/ranking.js";
import {
  INITIAL_RATING,
  INITIAL_RD,
  computeEloUpdate,
  computeWinRate,
  tierForRating,
  updateStreakAndForm,
  type FormResult,
  type RankingInsightEntry,
  type RankingInsightsResponse,
} from "../../packages/contracts/ranking-engine.js";

interface RankingRow {
  opt_in: boolean;
  display_name: string;
  display_mode: RankingDisplayMode;
  anonymous_label: string;
  revision: number;
}
const publicPreference = (row?: RankingRow): RankingPreference =>
  row
    ? {
        optIn: row.opt_in,
        displayName:
          row.display_mode === "anonymous"
            ? row.anonymous_label
            : row.display_name,
        displayMode: row.display_mode,
        anonymousLabel: row.anonymous_label,
        revision: row.revision,
      }
    : {
        optIn: false,
        displayName: "",
        displayMode: "anonymous",
        anonymousLabel: null,
        revision: 0,
      };
type Ticket = {
  id: string;
  user_id: string;
  mode: "practice" | "ranked";
  language: string | null;
  state: string;
  match_id: string | null;
  created_at: Date;
  expires_at: Date;
};
type Match = {
  id: string;
  user_a: string;
  user_b: string;
  mode: string;
  language: string;
  state: string;
  ready_a: boolean;
  ready_b: boolean;
  questions: ContentQuestion[];
  deadline: Date;
  created_at: Date;
};
const publicMatch = (m: Match) => ({
  id: m.id,
  mode: m.mode,
  language: m.language,
  state: m.state,
  readyA: m.ready_a,
  readyB: m.ready_b,
  deadline: new Date(m.deadline).toISOString(),
  questions: m.questions.map(publicQuestion),
  media: {
    available: false,
    sendCamera: false,
    receiveCamera: false,
    microphone: false,
    recording: false,
  },
  ruleset: "foundation-v1",
});
const publicTicket = (t: Ticket | null) =>
  t
    ? {
        id: t.id,
        mode: t.mode,
        language: t.language,
        state: t.state,
        matchId: t.match_id,
        createdAt: new Date(t.created_at).toISOString(),
        expiresAt: new Date(t.expires_at).toISOString(),
      }
    : null;

export async function createCommunityRepository(db: Database) {
  await db.migrate(
    "community-001",
    `
    CREATE TABLE queue_tickets(id UUID PRIMARY KEY,user_id UUID NOT NULL,mode TEXT NOT NULL CHECK(mode IN ('practice','ranked')),language TEXT,state TEXT NOT NULL CHECK(state IN ('queued','offered','accepted','cancelled','expired','finished')),match_id UUID,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),expires_at TIMESTAMPTZ NOT NULL DEFAULT now()+interval '5 minutes');
    CREATE UNIQUE INDEX queue_one_active ON queue_tickets(user_id) WHERE state IN ('queued','offered','accepted');
    CREATE INDEX queue_candidates ON queue_tickets(mode,language,created_at) WHERE state='queued';
    CREATE TABLE matches(id UUID PRIMARY KEY,user_a UUID NOT NULL,user_b UUID NOT NULL,mode TEXT NOT NULL,language TEXT NOT NULL,state TEXT NOT NULL CHECK(state IN ('offered','active','finished','cancelled')),ready_a BOOLEAN NOT NULL DEFAULT false,ready_b BOOLEAN NOT NULL DEFAULT false,questions JSONB NOT NULL,deadline TIMESTAMPTZ NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE cancellations(user_id UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());CREATE INDEX cancellations_user ON cancellations(user_id,created_at);
    CREATE TABLE cooldowns(user_id UUID PRIMARY KEY,until_at TIMESTAMPTZ NOT NULL);
    CREATE TABLE blocks(user_id UUID NOT NULL,target_id UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,target_id),CHECK(user_id<>target_id));
    CREATE TABLE room_messages(id UUID PRIMARY KEY,match_id UUID NOT NULL REFERENCES matches(id),user_id UUID NOT NULL,client_id TEXT NOT NULL,text TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(match_id,user_id,client_id));
    CREATE TABLE match_submissions(match_id UUID NOT NULL REFERENCES matches(id),user_id UUID NOT NULL,score INTEGER NOT NULL,payload_hash TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(match_id,user_id));
    CREATE TABLE ranked_results(match_id UUID NOT NULL,user_id UUID NOT NULL,language TEXT NOT NULL,ruleset TEXT NOT NULL,score INTEGER NOT NULL,points INTEGER NOT NULL,PRIMARY KEY(match_id,user_id));
    CREATE TABLE ranking_preferences(user_id UUID PRIMARY KEY,opt_in BOOLEAN NOT NULL DEFAULT false,display_name TEXT NOT NULL);
    CREATE TABLE reports(id UUID PRIMARY KEY,reporter UUID NOT NULL,target_id UUID NOT NULL,match_id UUID NOT NULL,reason TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'open',created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE restrictions(id UUID PRIMARY KEY,user_id UUID NOT NULL,actor UUID NOT NULL,reason TEXT NOT NULL,until_at TIMESTAMPTZ NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE moderation_audit(id UUID PRIMARY KEY,actor UUID NOT NULL,action TEXT NOT NULL,resource TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
  `,
  );
  await db.migrate(
    "community-002",
    "CREATE TABLE match_endings(match_id UUID PRIMARY KEY REFERENCES matches(id),user_id UUID NOT NULL,reason TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());",
  );
  await db.migrate(
    "community-003",
    `
    ALTER TABLE ranking_preferences ADD COLUMN display_mode TEXT NOT NULL DEFAULT 'named' CHECK(display_mode IN ('named','anonymous')),
      ADD COLUMN anonymous_label TEXT NOT NULL DEFAULT ('Learner-'||substr(replace(gen_random_uuid()::text,'-',''),1,12)),
      ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1);
    CREATE UNIQUE INDEX ranking_anonymous_label ON ranking_preferences(anonymous_label);
    CREATE INDEX ranked_results_board ON ranked_results(language,ruleset,user_id) INCLUDE(points);
  `,
  );
  await db.migrate(
    "community-practice-sessions-001",
    `CREATE TABLE practice_skips(match_id UUID NOT NULL REFERENCES matches(id),user_id UUID NOT NULL,PRIMARY KEY(match_id,user_id));
     CREATE TABLE purged_chat_usage(user_id UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL);
     CREATE INDEX purged_chat_usage_user ON purged_chat_usage(user_id,created_at);`,
  );
  await migrateAntiChurn(db);
  await migrateRoomSafety(db);
  await db.migrate(
    "community-indexes-v6-001",
    `
    CREATE INDEX IF NOT EXISTS matches_ranked_finished_pair_idx ON matches(LEAST(user_a, user_b), GREATEST(user_a, user_b), language, created_at DESC) WHERE mode='ranked' AND state='finished';
    CREATE INDEX IF NOT EXISTS blocks_target_user_idx ON blocks(target_id, user_id);
    CREATE INDEX IF NOT EXISTS match_safety_events_actor_created_idx ON match_safety_events(actor, created_at DESC);
    `,
  );
  await db.migrate(
    "community-indexes-v5c-001",
    `
    CREATE INDEX IF NOT EXISTS matches_active_deadline ON matches(deadline) WHERE state IN ('offered','active');
    CREATE INDEX IF NOT EXISTS matches_active_user_a ON matches(user_a) WHERE state IN ('offered','active');
    CREATE INDEX IF NOT EXISTS matches_active_user_b ON matches(user_b) WHERE state IN ('offered','active');
    CREATE INDEX IF NOT EXISTS restrictions_user_until ON restrictions(user_id, until_at);
    CREATE INDEX IF NOT EXISTS queue_tickets_match_idx ON queue_tickets(match_id);
    CREATE INDEX IF NOT EXISTS queue_tickets_user_recent ON queue_tickets(user_id, created_at DESC, id DESC);
    CREATE INDEX IF NOT EXISTS queue_tickets_queued_expires ON queue_tickets(expires_at) WHERE state='queued';
    CREATE INDEX IF NOT EXISTS room_messages_match_recent ON room_messages(match_id, created_at DESC, id DESC);
    CREATE INDEX IF NOT EXISTS room_messages_user_time ON room_messages(user_id, created_at);
    CREATE INDEX IF NOT EXISTS reports_reporter_time ON reports(reporter, created_at);
    CREATE INDEX IF NOT EXISTS reports_recent ON reports(created_at DESC);
    `,
  );
  await db.migrate(
    "community-ranking-standings-v5c-001",
    `
    CREATE TABLE IF NOT EXISTS ranking_standings(
      language TEXT NOT NULL,
      ruleset TEXT NOT NULL,
      user_id UUID NOT NULL,
      points INTEGER NOT NULL DEFAULT 0,
      matches INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(language, ruleset, user_id)
    );
    CREATE INDEX IF NOT EXISTS ranking_standings_board
      ON ranking_standings(language, ruleset, points DESC, matches DESC, user_id);
    INSERT INTO ranking_standings(language, ruleset, user_id, points, matches)
    SELECT language, ruleset, user_id, sum(points)::integer, count(*)::integer
    FROM ranked_results
    GROUP BY language, ruleset, user_id
    ON CONFLICT (language, ruleset, user_id) DO NOTHING;
    `,
  );
  await db.migrate(
    "community-ranking-elo-v1",
    `
    CREATE TABLE IF NOT EXISTS ranking_ratings(
      language TEXT NOT NULL,
      ruleset TEXT NOT NULL DEFAULT 'foundation-v1',
      user_id UUID NOT NULL,
      rating INTEGER NOT NULL DEFAULT 1200,
      rd INTEGER NOT NULL DEFAULT 200,
      matches INTEGER NOT NULL DEFAULT 0,
      wins INTEGER NOT NULL DEFAULT 0,
      draws INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      win_streak INTEGER NOT NULL DEFAULT 0,
      best_streak INTEGER NOT NULL DEFAULT 0,
      recent_form JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY(language, ruleset, user_id)
    );
    CREATE INDEX IF NOT EXISTS ranking_ratings_board
      ON ranking_ratings(language, ruleset, rating DESC, wins DESC, user_id);
    INSERT INTO ranking_ratings(language, ruleset, user_id, rating, rd, matches, wins, draws, losses, win_streak, best_streak, recent_form)
    SELECT
      language,
      ruleset,
      user_id,
      GREATEST(100, 1200 + SUM(CASE WHEN points = 3 THEN 18 WHEN points = 1 THEN 0 ELSE -14 END)::integer),
      GREATEST(50, ROUND(200 * POWER(0.92, COUNT(*)))::integer),
      COUNT(*)::integer,
      COUNT(*) FILTER (WHERE points = 3)::integer,
      COUNT(*) FILTER (WHERE points = 1)::integer,
      COUNT(*) FILTER (WHERE points = 0)::integer,
      0,
      0,
      '[]'::jsonb
    FROM ranked_results
    GROUP BY language, ruleset, user_id
    ON CONFLICT (language, ruleset, user_id) DO NOTHING;
    `,
  );
  await db.migrate(
    "community-perf-001",
    `
    CREATE INDEX IF NOT EXISTS ranking_preferences_optin_idx ON ranking_preferences(user_id) INCLUDE (display_mode, display_name, anonymous_label) WHERE opt_in = true;
    CREATE INDEX IF NOT EXISTS purged_chat_usage_created_idx ON purged_chat_usage(created_at);
    CREATE INDEX IF NOT EXISTS cooldowns_until_idx ON cooldowns(until_at);
    CREATE INDEX IF NOT EXISTS matchmaking_device_cooldowns_until_idx ON matchmaking_device_cooldowns(until_at);
    CREATE INDEX IF NOT EXISTS matchmaking_ip_cooldowns_until_idx ON matchmaking_ip_cooldowns(until_at);
    CREATE INDEX IF NOT EXISTS moderation_audit_created_idx ON moderation_audit(created_at DESC);
    DROP INDEX IF EXISTS ranked_results_board;
    `,
  );
  await db.migrate(
    "community-ranked-results-hardening-v1",
    `
    ALTER TABLE ranked_results ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ NOT NULL DEFAULT now();
    CREATE OR REPLACE FUNCTION immutable_ranked_result() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'UPDATE'
        AND current_setting('polyglot.allow_erasure_anonymize', true) = '1'
        AND NEW.match_id = OLD.match_id
        AND NEW.language = OLD.language
        AND NEW.ruleset = OLD.ruleset
        AND NEW.score = OLD.score
        AND NEW.points = OLD.points
        AND NEW.settled_at = OLD.settled_at
        AND NEW.user_id IS DISTINCT FROM OLD.user_id
      THEN
        RETURN NEW;
      END IF;
      RAISE EXCEPTION 'Ranked results are immutable';
    END $$;
    DROP TRIGGER IF EXISTS immutable_ranked_result ON ranked_results;
    CREATE TRIGGER immutable_ranked_result BEFORE UPDATE OR DELETE ON ranked_results FOR EACH ROW EXECUTE FUNCTION immutable_ranked_result();
    `,
  );
  async function expireSingleMatch(tx: SqlClient, m: Match) {
    await purgePracticeMessages(tx, m);
    if (m.state === "active" && m.mode === "ranked") {
      await tx.query(
        "INSERT INTO match_submissions(match_id,user_id,score,payload_hash) VALUES($1,$2,0,'timeout'),($1,$3,0,'timeout') ON CONFLICT DO NOTHING",
        [m.id, m.user_a, m.user_b],
      );
      await settle(tx, m);
    } else if (m.state === "offered") {
      await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [
        m.id,
      ]);
      await tx.query(
        "UPDATE queue_tickets SET state=CASE WHEN user_id=$2 THEN $4 ELSE $5 END,match_id=NULL,expires_at=now()+interval '5 minutes' WHERE match_id=$1 AND user_id IN ($2,$3)",
        [
          m.id,
          m.user_a,
          m.user_b,
          m.ready_a ? "queued" : "expired",
          m.ready_b ? "queued" : "expired",
        ],
      );
      if (!m.ready_a) await strike(tx, m.user_a);
      if (!m.ready_b) await strike(tx, m.user_b);
    } else if (m.state === "active") {
      await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [
        m.id,
      ]);
      await tx.query(
        "UPDATE queue_tickets SET state='expired' WHERE match_id=$1 AND state IN ('offered','accepted')",
        [m.id],
      );
    }
  }
  async function sweepExpiredBatch(tx: SqlClient, limit = 50) {
    await tx.query(
      `UPDATE queue_tickets SET state='expired'
       WHERE id IN (
         SELECT id FROM queue_tickets
         WHERE state='queued' AND expires_at<=now()
         ORDER BY expires_at
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )`,
      [limit],
    );
    const expired = (
      await tx.query<Match>(
        `SELECT id, user_a, user_b, mode, language, state, ready_a, ready_b, questions, deadline, created_at FROM matches
         WHERE state IN ('offered','active') AND deadline<=now()
         ORDER BY deadline
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [limit],
      )
    ).rows;
    for (const m of expired) {
      await expireSingleMatch(tx, m);
    }
    return expired.length;
  }
  async function ownedMatch(tx: SqlClient, p: Principal, id: string) {
    const m = (
      await tx.query<Match>(
        "SELECT id, user_a, user_b, mode, language, state, ready_a, ready_b, questions, deadline, created_at FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2) FOR UPDATE",
        [id, p.userId],
      )
    ).rows[0];
    if (!m) throw new AppError(404, "ROOM_NOT_FOUND", "Không tìm thấy phòng.");
    return m;
  }
  async function withMatchLock<T>(
    p: Principal,
    id: string,
    work: (tx: SqlClient, m: Match) => Promise<T>,
  ): Promise<T> {
    return db.transaction(async (tx) => {
      let m = await ownedMatch(tx, p, id);
      if (["offered", "active"].includes(m.state)) {
        const at = (
          await tx.query<{ at: Date }>("SELECT clock_timestamp() AS at")
        ).rows[0]!.at;
        if (+new Date(m.deadline) <= +new Date(at)) {
          await expireSingleMatch(tx, m);
          m = await ownedMatch(tx, p, id);
        }
      }
      return work(tx, m);
    });
  }
  const lastSweepByMode = new Map<string, number>();
  async function withMatchmakingLock<T>(
    mode: string,
    language: string | null | undefined,
    work: (tx: SqlClient) => Promise<T>,
  ): Promise<T> {
    const lockKey =
      mode === "practice"
        ? "matchmaking:practice"
        : `matchmaking:${mode}:${language ?? "any"}`;
    return withTransaction(
      db,
      async (tx) => {
        const nowMs = Date.now();
        if (nowMs - (lastSweepByMode.get(mode) ?? 0) >= 2000) {
          lastSweepByMode.set(mode, nowMs);
          await sweepExpiredBatch(tx, 50);
        }
        return work(tx);
      },
      { lockKeys: [lockKey] },
    );
  }
  async function checkRestriction(tx: SqlClient, userId: string) {
    if (
      (
        await tx.query(
          "SELECT id FROM restrictions WHERE user_id=$1 AND until_at>now()",
          [userId],
        )
      ).rows.length
    )
      throw new AppError(
        403,
        "COMMUNITY_RESTRICTED",
        "Quyền cộng đồng đang bị hạn chế. Học cá nhân vẫn sử dụng được.",
      );
  }
  async function isBlocked(tx: SqlClient, a: string, b: string) {
    return (
      (
        await tx.query(
          "SELECT 1 FROM blocks WHERE (user_id=$1 AND target_id=$2) OR (user_id=$2 AND target_id=$1) UNION ALL SELECT 1 FROM match_safety_pairs WHERE user_low=LEAST($1::uuid,$2::uuid) AND user_high=GREATEST($1::uuid,$2::uuid)",
          [a, b],
        )
      ).rows.length > 0
    );
  }
  async function purgePracticeMessages(tx: SqlClient, m: Match) {
    if (m.mode !== "practice") return;
    // Keep only rate-limit timestamps; closing a session must erase its text.
    await tx.query(
      "DELETE FROM purged_chat_usage WHERE created_at<=now()-interval '1 minute'",
    );
    await tx.query(
      "INSERT INTO purged_chat_usage(user_id,created_at) SELECT user_id,created_at FROM room_messages WHERE match_id=$1 AND created_at>now()-interval '1 minute'",
      [m.id],
    );
    await tx.query("DELETE FROM room_messages WHERE match_id=$1", [m.id]);
  }
  async function sweep(tx: SqlClient) {
    await sweepExpiredBatch(tx, 50);
  }
  async function strike(tx: SqlClient, userId: string) {
    await recordChurn(tx, userId);
  }
  async function cancelOffer(
    tx: SqlClient,
    m: Match,
    userId: string,
    penalty = true,
  ) {
    await purgePracticeMessages(tx, m);
    await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [m.id]);
    await tx.query(
      "UPDATE queue_tickets SET state='queued',match_id=NULL,expires_at=now()+interval '5 minutes' WHERE match_id=$1 AND user_id<>$2",
      [m.id, userId],
    );
    await tx.query(
      "UPDATE queue_tickets SET state='cancelled' WHERE match_id=$1 AND user_id=$2",
      [m.id, userId],
    );
    if (penalty) await strike(tx, userId);
  }
  async function endParticipation(
    tx: SqlClient,
    m: Match,
    userId: string,
    reason: string,
    penalty = true,
  ) {
    if (m.state === "offered") return cancelOffer(tx, m, userId, penalty);
    if (m.state !== "active") return;
    if (penalty && (reason === "skip" || (reason === "leave" &&
        (await tx.query("SELECT 1 FROM matches WHERE id=$1 AND COALESCE(activated_at,created_at)>clock_timestamp()-interval '60 seconds'", [m.id])).rows.length)))
      await strike(tx, userId);
    await purgePracticeMessages(tx, m);
    if (m.mode === "ranked") {
      for (const id of [m.user_a, m.user_b])
        await tx.query(
          "INSERT INTO match_submissions(match_id,user_id,score,payload_hash) VALUES($1,$2,0,'forfeit') ON CONFLICT DO NOTHING",
          [m.id, id],
        );
      await settle(tx, m, userId);
      await tx.query(
        "INSERT INTO match_endings(match_id,user_id,reason) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        [m.id, userId, reason],
      );
    } else {
      await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [
        m.id,
      ]);
      await tx.query(
        "UPDATE queue_tickets SET state='cancelled' WHERE match_id=$1",
        [m.id],
      );
    }
  }
  async function settle(tx: SqlClient, m: Match, forfeiter?: string) {
    const submissions = (
      await tx.query<{ user_id: string; score: number }>(
        "SELECT user_id,score FROM match_submissions WHERE match_id=$1",
        [m.id],
      )
    ).rows;
    if (submissions.length !== 2) return;
    const a = submissions.find((s) => s.user_id === m.user_a)!,
      b = submissions.find((s) => s.user_id === m.user_b)!;
    if (m.mode === "ranked") {
      const insertedRows: Array<{ user_id: string; points: number }> = [];
      for (const [own, peer] of [
        [a, b],
        [b, a],
      ]) {
        const inserted = (
          await tx.query<{ user_id: string; points: number }>(
            "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,$3,'foundation-v1',$4,$5) ON CONFLICT DO NOTHING RETURNING user_id,points",
            [
              m.id,
              own!.user_id,
              m.language,
              own!.score,
              forfeiter
                ? own!.user_id === forfeiter
                  ? 0
                  : 3
                : own!.score > peer!.score
                  ? 3
                  : own!.score === peer!.score
                    ? 1
                    : 0,
            ],
          )
        ).rows[0];
        if (inserted) {
          insertedRows.push(inserted);
          await tx.query(
            `INSERT INTO ranking_standings(language,ruleset,user_id,points,matches)
             VALUES($1,'foundation-v1',$2,$3,1)
             ON CONFLICT(language,ruleset,user_id) DO UPDATE
             SET points=ranking_standings.points+EXCLUDED.points,
                 matches=ranking_standings.matches+1`,
            [m.language, inserted.user_id, inserted.points],
          );
        }
      }
      if (insertedRows.length === 2) {
        const orderedIds = [m.user_a, m.user_b].sort();
        await tx.query(
          `INSERT INTO ranking_ratings(language,ruleset,user_id,rating,rd,matches,wins,draws,losses,win_streak,best_streak,recent_form)
           SELECT $1,'foundation-v1',uid,$3,$4,0,0,0,0,0,0,'[]'::jsonb
           FROM unnest($2::uuid[]) AS uid
           ON CONFLICT(language,ruleset,user_id) DO NOTHING`,
          [m.language, orderedIds, INITIAL_RATING, INITIAL_RD],
        );
        const ratingRows = (
          await tx.query<{
            user_id: string;
            rating: number;
            rd: number;
            matches: number;
            wins: number;
            draws: number;
            losses: number;
            win_streak: number;
            best_streak: number;
            recent_form: FormResult[];
          }>(
            `SELECT user_id,rating,rd,matches,wins,draws,losses,win_streak,best_streak,recent_form
             FROM ranking_ratings
             WHERE language=$1 AND ruleset='foundation-v1' AND user_id = ANY($2::uuid[])
             ORDER BY user_id ASC
             FOR UPDATE`,
            [m.language, orderedIds],
          )
        ).rows;
        const rateA = ratingRows.find((r) => r.user_id === m.user_a)!;
        const rateB = ratingRows.find((r) => r.user_id === m.user_b)!;
        const repeatCount = Number(
          (
            await tx.query<{ n: string }>(
              `SELECT count(*)::text AS n
               FROM matches
               WHERE id<>$1
                 AND mode='ranked'
                 AND state='finished'
                 AND language=$4
                 AND LEAST(user_a, user_b) = LEAST($2::uuid, $3::uuid)
                 AND GREATEST(user_a, user_b) = GREATEST($2::uuid, $3::uuid)
                 AND created_at>=now()-interval '24 hours'`,
              [m.id, m.user_a, m.user_b, m.language],
            )
          ).rows[0]?.n ?? 0,
        );
        const elo = computeEloUpdate({
          ratingA: rateA.rating,
          rdA: rateA.rd,
          matchesA: rateA.matches,
          ratingB: rateB.rating,
          rdB: rateB.rd,
          matchesB: rateB.matches,
          scoreA: a.score,
          scoreB: b.score,
          forfeiter:
            forfeiter === m.user_a
              ? "A"
              : forfeiter === m.user_b
                ? "B"
                : null,
          repeatMatches24h: repeatCount,
        });
        const formA = updateStreakAndForm(
          rateA.win_streak,
          rateA.best_streak,
          Array.isArray(rateA.recent_form) ? rateA.recent_form : [],
          elo.resultA,
        );
        const formB = updateStreakAndForm(
          rateB.win_streak,
          rateB.best_streak,
          Array.isArray(rateB.recent_form) ? rateB.recent_form : [],
          elo.resultB,
        );
        for (const [uid, nextRating, nextRd, res, sf] of [
          [m.user_a, elo.nextRatingA, elo.nextRdA, elo.resultA, formA],
          [m.user_b, elo.nextRatingB, elo.nextRdB, elo.resultB, formB],
        ] as const) {
          await tx.query(
            `UPDATE ranking_ratings
             SET rating=$3,
                 rd=$4,
                 matches=matches+1,
                 wins=wins+$5,
                 draws=draws+$6,
                 losses=losses+$7,
                 win_streak=$8,
                 best_streak=$9,
                 recent_form=$10::jsonb,
                 updated_at=now()
             WHERE language=$1 AND ruleset='foundation-v1' AND user_id=$2`,
            [
              m.language,
              uid,
              nextRating,
              nextRd,
              res === "W" ? 1 : 0,
              res === "D" ? 1 : 0,
              res === "L" ? 1 : 0,
              sf.winStreak,
              sf.bestStreak,
              JSON.stringify(sf.recentForm),
            ],
          );
        }
      }
    }
    await tx.query("UPDATE matches SET state='finished' WHERE id=$1", [m.id]);
    await tx.query(
      "UPDATE queue_tickets SET state='finished' WHERE match_id=$1",
      [m.id],
    );
  }
  async function state(tx: SqlClient, p: Principal) {
    const ticket =
      (
        await tx.query<Ticket>(
          "SELECT id, user_id, mode, language, state, match_id, created_at, expires_at FROM queue_tickets WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1",
          [p.userId],
        )
      ).rows[0] ?? null;
    const match = ticket?.match_id
      ? ((
          await tx.query<Match>("SELECT id, user_a, user_b, mode, language, state, ready_a, ready_b, questions, deadline, created_at FROM matches WHERE id=$1", [
            ticket.match_id,
          ])
        ).rows[0] ?? null)
      : null;
    const cooldown = await matchmakingCooldown(tx, p);
    return {
      ticket: publicTicket(ticket),
      match: match
        ? {
            ...publicMatch(match),
            partnerId: p.userId === match.user_a ? match.user_b : match.user_a,
          }
        : null,
      cooldownUntil: cooldown
        ? new Date(cooldown.until_at).toISOString()
        : null,
      cooldownReason: cooldown?.reason ?? null,
      serverTime: new Date().toISOString(),
    };
  }
  let usersTablePresent = false;
  async function hasUsersTable(client: Pick<Database, "query"> = db): Promise<boolean> {
    if (usersTablePresent) return true;
    const row = (
      await client.query<{ reg: string | null }>(
        "SELECT to_regclass('public.users')::text AS reg",
      )
    ).rows[0];
    if (row?.reg) {
      usersTablePresent = true;
      return true;
    }
    return false;
  }
  async function enqueue(
    tx: SqlClient,
    p: Principal,
    input: { mode: "practice" | "ranked"; language: string | null },
  ) {
    await checkRestriction(tx, p.userId);
    if (input.mode === "ranked" && !["en", "zh"].includes(input.language ?? ""))
      throw new AppError(
        400,
        "RANKED_LANGUAGE_REQUIRED",
        "Thi cần chọn cùng ngôn ngữ Anh hoặc Trung.",
      );
    if (input.language !== null && !["en", "zh"].includes(input.language))
      throw new AppError(
        400,
        "LANGUAGE_UNAVAILABLE",
        "Ngôn ngữ chưa có ngân hàng câu hỏi.",
      );
    await requireMatchmakingAvailable(tx, p);
    if (
      (
        await tx.query(
          "SELECT id FROM queue_tickets WHERE user_id=$1 AND state IN ('queued','offered','accepted')",
          [p.userId],
        )
      ).rows.length
    )
      return state(tx, p);
    const ticket = (
      await tx.query<Ticket>(
        "INSERT INTO queue_tickets(id,user_id,mode,language,state,device_fingerprint,ip_fingerprint) VALUES($1,$2,$3,$4,'queued',$5,$6) RETURNING *",
        [randomUUID(), p.userId, input.mode, input.language, p.deviceFingerprint ?? null, p.ipFingerprint ?? null],
      )
    ).rows[0]!;
    const myRatingRow =
      input.mode === "ranked"
        ? (
            await tx.query<{ rating: number }>(
              "SELECT rating FROM ranking_ratings WHERE language=$1 AND ruleset='foundation-v1' AND user_id=$2",
              [input.language ?? "en", p.userId],
            )
          ).rows[0]
        : undefined;
    const myRating = myRatingRow?.rating ?? INITIAL_RATING;
    const excludeAdminRanked =
      input.mode === "ranked" && (await hasUsersTable(tx));
    const peer =
      input.mode === "ranked" && p.role === "admin"
        ? undefined
        : (
            await tx.query<Ticket & { peer_rating?: number }>(
              excludeAdminRanked
                ? `SELECT q.id, q.user_id, q.mode, q.language, q.state, q.match_id, q.created_at, q.expires_at, COALESCE(rr.rating, $4) AS peer_rating FROM queue_tickets q
         LEFT JOIN ranking_ratings rr
           ON rr.user_id=q.user_id
           AND rr.language=COALESCE($3::text, q.language, 'en')
           AND rr.ruleset='foundation-v1'
         WHERE q.user_id<>$1
           AND q.mode=$2
           AND q.state='queued'
           AND ($3::text IS NULL OR q.language IS NULL OR q.language=$3)
           AND NOT EXISTS(SELECT 1 FROM users u WHERE u.id=q.user_id AND u.role='admin')
           AND NOT EXISTS(SELECT 1 FROM restrictions r WHERE r.user_id=q.user_id AND r.until_at>now())
           AND NOT EXISTS(SELECT 1 FROM matchmaking_device_cooldowns d WHERE d.device_fingerprint=q.device_fingerprint AND d.until_at>clock_timestamp())
           AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=$1 AND b.target_id=q.user_id) OR (b.user_id=q.user_id AND b.target_id=$1))
           AND NOT EXISTS(SELECT 1 FROM match_safety_pairs sp WHERE sp.user_low=LEAST($1::uuid,q.user_id) AND sp.user_high=GREATEST($1::uuid,q.user_id))
         ORDER BY
           CASE WHEN $2='ranked' THEN
             GREATEST(0, ABS(COALESCE(rr.rating, $4) - $4) - (120 + FLOOR(GREATEST(0, EXTRACT(EPOCH FROM (now() - q.created_at))) / 10) * 60))
           ELSE 0 END ASC,
           q.created_at ASC,
           q.id ASC
         LIMIT 1
         FOR UPDATE OF q SKIP LOCKED`
                : `SELECT q.id, q.user_id, q.mode, q.language, q.state, q.match_id, q.created_at, q.expires_at, COALESCE(rr.rating, $4) AS peer_rating FROM queue_tickets q
         LEFT JOIN ranking_ratings rr
           ON rr.user_id=q.user_id
           AND rr.language=COALESCE($3::text, q.language, 'en')
           AND rr.ruleset='foundation-v1'
         WHERE q.user_id<>$1
           AND q.mode=$2
           AND q.state='queued'
           AND ($3::text IS NULL OR q.language IS NULL OR q.language=$3)
           AND NOT EXISTS(SELECT 1 FROM restrictions r WHERE r.user_id=q.user_id AND r.until_at>now())
           AND NOT EXISTS(SELECT 1 FROM matchmaking_device_cooldowns d WHERE d.device_fingerprint=q.device_fingerprint AND d.until_at>clock_timestamp())
           AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=$1 AND b.target_id=q.user_id) OR (b.user_id=q.user_id AND b.target_id=$1))
           AND NOT EXISTS(SELECT 1 FROM match_safety_pairs sp WHERE sp.user_low=LEAST($1::uuid,q.user_id) AND sp.user_high=GREATEST($1::uuid,q.user_id))
         ORDER BY
           CASE WHEN $2='ranked' THEN
             GREATEST(0, ABS(COALESCE(rr.rating, $4) - $4) - (120 + FLOOR(GREATEST(0, EXTRACT(EPOCH FROM (now() - q.created_at))) / 10) * 60))
           ELSE 0 END ASC,
           q.created_at ASC,
           q.id ASC
         LIMIT 1
         FOR UPDATE OF q SKIP LOCKED`,
              [p.userId, input.mode, input.language, myRating],
            )
          ).rows[0];
    if (peer) {
      const language = input.language ?? peer.language ?? "en";
      const avgRating = Math.round(
        (myRating + Number(peer.peer_rating ?? INITIAL_RATING)) / 2,
      );
      const questions =
        input.mode === "ranked"
          ? selectRankedQuestions(
              language,
              avgRating,
              [...EN_INTRODUCTIONS_QUESTIONS],
            )
          : [];
      const matchId = randomUUID();
      await tx.query(
        "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,$4,$5,'offered',$6,now()+interval '30 seconds')",
        [
          matchId,
          peer.user_id,
          p.userId,
          input.mode,
          language,
          JSON.stringify(questions),
        ],
      );
      await tx.query(
        "UPDATE queue_tickets SET state='offered',match_id=$3 WHERE id IN ($1,$2)",
        [ticket.id, peer.id, matchId],
      );
    }
    return state(tx, p);
  }
  return {
    async sweepExpired(limit = 50) {
      return db.transaction((tx) => sweepExpiredBatch(tx, limit));
    },
    async current(p: Principal) {
      const nowRow = (
        await db.query<{ at: Date }>("SELECT clock_timestamp() AS at")
      ).rows[0]!;
      const ticket = (
        await db.query<Ticket>(
          "SELECT id, user_id, mode, language, state, match_id, created_at, expires_at FROM queue_tickets WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1",
          [p.userId],
        )
      ).rows[0];
      const match = ticket?.match_id
        ? (
            await db.query<Match>("SELECT id, user_a, user_b, mode, language, state, ready_a, ready_b, questions, deadline, created_at FROM matches WHERE id=$1", [
              ticket.match_id,
            ])
          ).rows[0]
        : undefined;
      const ticketExpired =
        Boolean(ticket && ticket.state === "queued" && +new Date(ticket.expires_at) <= +new Date(nowRow.at));
      const matchExpired =
        Boolean(
          match &&
            ["offered", "active"].includes(match.state) &&
            +new Date(match.deadline) <= +new Date(nowRow.at),
        );
      if (ticketExpired || matchExpired) {
        await db.transaction(async (tx) => {
          if (ticketExpired && ticket) {
            await tx.query(
              "UPDATE queue_tickets SET state='expired' WHERE id=$1 AND state='queued' AND expires_at<=now()",
              [ticket.id],
            );
          }
          if (matchExpired && match) {
            const locked = (
              await tx.query<Match>(
                "SELECT id, user_a, user_b, mode, language, state, ready_a, ready_b, questions, deadline, created_at FROM matches WHERE id=$1 AND state IN ('offered','active') AND deadline<=clock_timestamp() FOR UPDATE",
                [match.id],
              )
            ).rows[0];
            if (locked) await expireSingleMatch(tx, locked);
          }
        });
        return state(db, p);
      }
      const cooldown = await matchmakingCooldown(db, p);
      return {
        ticket: publicTicket(ticket ?? null),
        match: match
          ? {
              ...publicMatch(match),
              partnerId: p.userId === match.user_a ? match.user_b : match.user_a,
            }
          : null,
        cooldownUntil: cooldown
          ? new Date(cooldown.until_at).toISOString()
          : null,
        cooldownReason: cooldown?.reason ?? null,
        serverTime: new Date(nowRow.at).toISOString(),
      };
    },
    async enqueue(
      p: Principal,
      input: { mode: "practice" | "ranked"; language: string | null },
    ) {
      return withMatchmakingLock(input.mode, input.language, (tx) => enqueue(tx, p, input));
    },
    async cancel(p: Principal) {
      const pre = (
        await db.query<{ mode: string; language: string | null }>(
          "SELECT mode,language FROM queue_tickets WHERE user_id=$1 AND state IN ('queued','offered','accepted')",
          [p.userId],
        )
      ).rows[0];
      if (!pre) return { cancelled: true };
      return withMatchmakingLock(pre.mode, pre.language, async (tx) => {
        const ticket = (
          await tx.query<Ticket>(
            "SELECT id, user_id, mode, language, state, match_id, created_at, expires_at FROM queue_tickets WHERE user_id=$1 AND state IN ('queued','offered','accepted') FOR UPDATE",
            [p.userId],
          )
        ).rows[0];
        if (!ticket) return { cancelled: true };
        if (!ticket.match_id) await strike(tx, p.userId);
        if (ticket.match_id) {
          const m = await ownedMatch(tx, p, ticket.match_id);
          if (m.state === "active")
            throw new AppError(
              409,
              "MATCH_STARTED",
              "Trận đã bắt đầu. Dùng rời phòng để kết thúc.",
            );
          if (m.state === "offered") {
            await cancelOffer(tx, m, p.userId);
          }
        }
        await tx.query(
          "UPDATE queue_tickets SET state='cancelled' WHERE id=$1",
          [ticket.id],
        );
        return { cancelled: true };
      });
    },
    async ready(p: Principal, id: string) {
      return withMatchLock(p, id, async (tx, m) => {
        if (
          (
            await tx.query(
              "SELECT 1 FROM restrictions WHERE user_id=ANY($1::uuid[]) AND until_at>now() LIMIT 1",
              [[p.userId, m.user_a, m.user_b]],
            )
          ).rows.length
        )
          throw new AppError(
            403,
            "COMMUNITY_RESTRICTED",
            "Quyền cộng đồng đang bị hạn chế. Học cá nhân vẫn sử dụng được.",
          );
        if (m.state === "active") return publicMatch(m);
        if (m.state !== "offered")
          throw new AppError(409, "OFFER_ENDED", "Lời mời đã kết thúc.");
        await requireMatchmakingAvailable(tx, p);
        if (await isBlocked(tx, m.user_a, m.user_b))
          throw new AppError(409, "PARTNER_BLOCKED", "Không thể kết nối.");
        const updated = (
          await tx.query<Match>(
            `UPDATE matches SET ${p.userId === m.user_a ? "ready_a" : "ready_b"}=true WHERE id=$1 RETURNING *`,
            [id],
          )
        ).rows[0]!;
        if (updated.ready_a && updated.ready_b) {
          const activated = (
            (await hasMigration(tx, "community-004"))
              ? await tx.query<Match>(
                  "WITH stamp AS (SELECT clock_timestamp() AS at) UPDATE matches SET state='active',activated_at=stamp.at,exam_started_at=stamp.at,deadline=stamp.at+interval '10 minutes' FROM stamp WHERE id=$1 RETURNING matches.*",
                  [id],
                )
              : await tx.query<Match>(
                  "UPDATE matches SET state='active',activated_at=clock_timestamp(),deadline=clock_timestamp()+interval '10 minutes' WHERE id=$1 RETURNING *",
                  [id],
                )
          ).rows[0]!;
          await tx.query(
            "UPDATE queue_tickets SET state='accepted' WHERE match_id=$1",
            [id],
          );
          return publicMatch(activated);
        }
        return publicMatch(updated);
      });
    },
    async match(p: Principal, id: string) {
      const row = (
        await runRead<{ m: Match; at: Date }>(
          db,
          "SELECT to_jsonb(matches.*) AS m, clock_timestamp() AS at FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2)",
          [id, p.userId],
        )
      ).rows[0];
      if (!row) throw new AppError(404, "ROOM_NOT_FOUND", "Không tìm thấy phòng.");
      let m = row.m;
      let refreshedOnPrimary = false;
      if (
        ["offered", "active"].includes(m.state) &&
        +new Date(m.deadline) <= +new Date(row.at)
      ) {
        m = await withMatchLock(p, id, async (_tx, refreshed) => refreshed);
        refreshedOnPrimary = true;
      }
      const reader = refreshedOnPrimary ? db : readClientOf(db);
      const [submissions, endings] = await Promise.all([
        reader.query(
          "SELECT user_id,score FROM match_submissions WHERE match_id=$1",
          [id],
        ),
        reader.query(
          'SELECT user_id AS "userId",reason FROM match_endings WHERE match_id=$1',
          [id],
        ),
      ]);
      return {
        ...publicMatch(m),
        partnerId: p.userId === m.user_a ? m.user_b : m.user_a,
        results: m.state === "finished" ? submissions.rows : [],
        yourSubmitted: submissions.rows.some((r) => r.user_id === p.userId),
        ending: endings.rows[0] ?? null,
      };
    },
    async submit(p: Principal, id: string, answers: Record<string, string>) {
      return withMatchLock(p, id, async (tx, m) => {
        await checkRestriction(tx, p.userId);
        if (m.mode !== "ranked")
          throw new AppError(409, "NOT_RANKED", "Phòng này không có đề thi.");
        const digest = createHash("sha256")
          .update(
            JSON.stringify(
              Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
            ),
          )
          .digest("hex");
        const previous = (
          await tx.query<{ score: number; payload_hash: string }>(
            "SELECT score, payload_hash FROM match_submissions WHERE match_id=$1 AND user_id=$2",
            [id, p.userId],
          )
        ).rows[0];
        if (previous) {
          if (previous.payload_hash !== digest)
            throw new AppError(409, "ALREADY_SUBMITTED", "Đã nộp đáp án khác.");
          return { score: previous.score, submitted: true };
        }
        if (m.state !== "active")
          throw new AppError(
            409,
            "MATCH_ENDED",
            "Trận chưa mở hoặc đã kết thúc.",
          );
        if (
          Object.keys(answers).some(
            (key) => !m.questions.some((q) => q.id === key),
          )
        )
          throw new AppError(
            400,
            "UNKNOWN_ANSWER",
            "Câu hỏi không thuộc trận.",
          );
        const score = Math.round(
          (m.questions.filter(
            (q) =>
              normalizeAnswer(answers[q.id] ?? "") ===
              normalizeAnswer(q.answer),
          ).length /
            m.questions.length) *
            100,
        );
        const hasObservationCol = await hasMigration(tx, "community-004");
        if (hasObservationCol) {
          await tx.query(
            "INSERT INTO match_submissions(match_id,user_id,score,payload_hash,observation_answered_ids) VALUES($1,$2,$3,$4,$5)",
            [
              id,
              p.userId,
              score,
              digest,
              JSON.stringify(
                m.questions
                  .filter((q) => answers[q.id]?.trim())
                  .map((q) => q.id),
              ),
            ],
          );
        } else {
          await tx.query(
            "INSERT INTO match_submissions(match_id,user_id,score,payload_hash) VALUES($1,$2,$3,$4)",
            [id, p.userId, score, digest],
          );
        }
        await settle(tx, m);
        return { score, submitted: true };
      });
    },
    async messages(p: Principal, id: string, after: string | null) {
      const row = (
        await runRead<{
          mode: string;
          state: string;
          deadline: Date;
          at: Date;
        }>(
          db,
          "SELECT mode,state,deadline,clock_timestamp() AS at FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2)",
          [id, p.userId],
        )
      ).rows[0];
      if (!row) throw new AppError(404, "ROOM_NOT_FOUND", "Không tìm thấy phòng.");
      let state = row.state;
      const mode = row.mode;
      if (
        ["offered", "active"].includes(state) &&
        +new Date(row.deadline) <= +new Date(row.at)
      ) {
        const refreshed = await withMatchLock(p, id, async (_tx, m) => m);
        state = refreshed.state;
      }
      if (mode === "practice" && !["active", "offered"].includes(state))
        return [];
      if (after && !Number.isNaN(Date.parse(after))) {
        return (
          await runRead(
            db,
            'SELECT id,user_id AS "userId",text,created_at AS "createdAt" FROM room_messages WHERE match_id=$1 AND created_at > $2::timestamptz ORDER BY created_at ASC,id ASC LIMIT 100',
            [id, new Date(after).toISOString()],
          )
        ).rows;
      }
      return (
        await runRead(
          db,
          'SELECT id,"userId",text,"createdAt" FROM (SELECT id,user_id AS "userId",text,created_at AS "createdAt" FROM room_messages WHERE match_id=$1 ORDER BY created_at DESC,id DESC LIMIT 100) recent ORDER BY "createdAt",id',
          [id],
        )
      ).rows;
    },
    async send(
      p: Principal,
      id: string,
      input: { clientId: string; text: string },
    ) {
      return withMatchLock(p, id, async (tx, m) => {
        await checkRestriction(tx, p.userId);
        if (m.state !== "active")
          throw new AppError(409, "ROOM_CLOSED", "Phòng không còn hoạt động.");
        if (await isBlocked(tx, m.user_a, m.user_b))
          throw new AppError(409, "PARTNER_BLOCKED", "Người dùng đã bị chặn.");
        const prior = (
          await tx.query<{ text: string }>(
            "SELECT text FROM room_messages WHERE match_id=$1 AND user_id=$2 AND client_id=$3",
            [id, p.userId, input.clientId],
          )
        ).rows[0];
        if (prior) {
          if (prior.text !== input.text)
            throw new AppError(
              409,
              "MESSAGE_CONFLICT",
              "Mã tin nhắn đã được dùng.",
            );
          return { sent: true };
        }
        if (
          Number(
            (
              await tx.query<{ n: string }>(
                "SELECT count(*)::text AS n FROM (SELECT created_at FROM room_messages WHERE user_id=$1 UNION ALL SELECT created_at FROM purged_chat_usage WHERE user_id=$1) usage WHERE created_at>now()-interval '1 minute'",
                [p.userId],
              )
            ).rows[0]!.n,
          ) >= 30
        )
          throw new AppError(
            429,
            "CHAT_RATE_LIMIT",
            "Gửi quá nhanh. Hãy chờ một chút.",
            { retryAfterSeconds: 60 },
          );
        await tx.query(
          "INSERT INTO room_messages(id,match_id,user_id,client_id,text) VALUES($1,$2,$3,$4,$5)",
          [randomUUID(), id, p.userId, input.clientId, input.text],
        );
        return { sent: true };
      });
    },
    async leave(p: Principal, id: string) {
      return withMatchLock(p, id, async (tx, m) => {
        await endParticipation(tx, m, p.userId, "leave");
        return { left: true };
      });
    },
    async skip(p: Principal, id: string) {
      const langRow = (
        await db.query<{ language: string | null }>(
          "SELECT language FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2)",
          [id, p.userId],
        )
      ).rows[0];
      return withMatchmakingLock("practice", langRow?.language ?? null, async (tx) => {
        await checkRestriction(tx, p.userId);
        const m = await ownedMatch(tx, p, id);
        if (m.mode !== "practice")
          throw new AppError(
            409,
            "NOT_PRACTICE",
            "Chỉ bỏ qua phòng luyện tập.",
          );
        const prior = (
          await tx.query(
            "SELECT 1 FROM practice_skips WHERE match_id=$1 AND user_id=$2",
            [id, p.userId],
          )
        ).rows.length;
        if (prior) return state(tx, p);
        await endParticipation(tx, m, p.userId, "skip");
        await tx.query(
          "INSERT INTO practice_skips(match_id,user_id) VALUES($1,$2)",
          [id, p.userId],
        );
        const cooldown = await matchmakingCooldown(tx, p);
        // Commit closure even when the third skip starts a cooldown (account, device, or fresh-device IP).
        return cooldown
          ? state(tx, p)
          : enqueue(tx, p, { mode: "practice", language: m.language });
      });
    },
    async block(p: Principal, targetId: string) {
      if (p.userId === targetId)
        throw new AppError(400, "SELF_BLOCK", "Không thể chặn chính mình.");
      return db.transaction(async (tx) => {
        const currentCount = Number(
          (
            await tx.query<{ n: string }>(
              "SELECT count(*)::text AS n FROM blocks WHERE user_id=$1",
              [p.userId],
            )
          ).rows[0]?.n ?? 0,
        );
        if (currentCount >= 500)
          throw new AppError(429, "BLOCK_LIMIT_REACHED", "Đã đạt giới hạn danh sách chặn (500).");
        await tx.query(
          "INSERT INTO blocks(user_id,target_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [p.userId, targetId],
        );
        const active = (
          await tx.query<Match>(
            "SELECT id,user_a,user_b,mode,language,state,ready_a,ready_b,'[]'::jsonb AS questions,deadline,created_at FROM matches WHERE state IN ('active','offered') AND ((user_a=$1 AND user_b=$2) OR (user_a=$2 AND user_b=$1)) ORDER BY id FOR UPDATE",
            [p.userId, targetId],
          )
        ).rows;
        for (const m of active) {
          await endParticipation(tx, m, p.userId, "block");
        }
        return { blocked: true };
      });
    },
    async blocks(p: Principal) {
      return (
        await runRead(
          db,
          'SELECT target_id AS "targetId",created_at AS "createdAt" FROM blocks WHERE user_id=$1 ORDER BY created_at DESC LIMIT 500',
          [p.userId],
        )
      ).rows;
    },
    async unblock(p: Principal, targetId: string) {
      await db.query("DELETE FROM blocks WHERE user_id=$1 AND target_id=$2", [
        p.userId,
        targetId,
      ]);
      return { unblocked: true };
    },
    async report(
      p: Principal,
      input: { targetId: string; matchId: string; reason: string },
    ) {
      return withMatchLock(p, input.matchId, async (tx, m) => {
        if (
          input.targetId == p.userId ||
          ![m.user_a, m.user_b].includes(input.targetId)
        )
          throw new AppError(
            400,
            "INVALID_TARGET",
            "Chỉ báo cáo người đã tham gia phòng này.",
          );
        if (
          Number(
            (
              await tx.query<{ n: string }>(
                "SELECT count(*)::text AS n FROM reports WHERE reporter=$1 AND created_at>now()-interval '1 hour'",
                [p.userId],
              )
            ).rows[0]!.n,
          ) >= 10
        )
          throw new AppError(
            429,
            "REPORT_RATE_LIMIT",
            "Đã gửi nhiều báo cáo; yêu cầu đang được xem xét.",
            { retryAfterSeconds: 300 },
          );
        const id = randomUUID();
        await tx.query(
          "INSERT INTO reports(id,reporter,target_id,match_id,reason) VALUES($1,$2,$3,$4,$5)",
          [id, p.userId, input.targetId, input.matchId, input.reason],
        );
        await freezeRoomSafety(tx, m, p.userId, "report");
        return { id, state: "open" };
      });
    },
    async reports() {
      return (
        await runRead(
          db,
          "SELECT id, reporter, target_id, match_id, reason, state, created_at FROM reports ORDER BY created_at DESC LIMIT 100",
        )
      ).rows;
    },
    async restrict(
      p: Principal,
      input: { userId: string; reason: string; hours: number },
    ) {
      return db.transaction(async (tx) => {
        const id = randomUUID();
        await tx.query(
          "INSERT INTO restrictions(id,user_id,actor,reason,until_at) VALUES($1,$2,$3,$4,now()+$5*interval '1 hour')",
          [id, input.userId, p.userId, input.reason, input.hours],
        );
        const matches = (
          await tx.query<Match>(
            "SELECT id,user_a,user_b,mode,language,state,ready_a,ready_b,'[]'::jsonb AS questions,deadline,created_at FROM matches WHERE state IN ('active','offered') AND (user_a=$1 OR user_b=$1) ORDER BY id FOR UPDATE",
            [input.userId],
          )
        ).rows;
        for (const m of matches)
          await endParticipation(tx, m, input.userId, "moderation", false);
        await tx.query(
          "UPDATE queue_tickets SET state='cancelled' WHERE user_id=$1 AND state IN ('queued','offered','accepted')",
          [input.userId],
        );
        await tx.query(
          "INSERT INTO moderation_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [randomUUID(), p.userId, "restriction.create", id],
        );
        return { id };
      });
    },
    async resolveReport(
      p: Principal,
      id: string,
      state: "resolved" | "dismissed",
    ) {
      return db.transaction(async (tx) => {
        const row = (
          await tx.query("UPDATE reports SET state=$2 WHERE id=$1 RETURNING id", [
            id,
            state,
          ])
        ).rows[0];
        if (!row)
          throw new AppError(404, "REPORT_NOT_FOUND", "Không tìm thấy báo cáo.");
        await tx.query(
          "INSERT INTO moderation_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
          [randomUUID(), p.userId, `report.${state}`, id],
        );
        return { id, state };
      });
    },
    async ranking(language: string) {
      const hasUsers = await hasUsersTable(db);
      const sql = hasUsers
        ? 'SELECT CASE WHEN p.display_mode=\'anonymous\' THEN p.anonymous_label ELSE p.display_name END AS "name",s.points,s.matches FROM ranking_standings s JOIN ranking_preferences p ON p.user_id=s.user_id AND p.opt_in=true WHERE s.language=$1 AND s.ruleset=\'foundation-v1\' AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=s.user_id AND u.role=\'admin\') ORDER BY s.points DESC,s.matches DESC,"name" ASC LIMIT 100'
        : 'SELECT CASE WHEN p.display_mode=\'anonymous\' THEN p.anonymous_label ELSE p.display_name END AS "name",s.points,s.matches FROM ranking_standings s JOIN ranking_preferences p ON p.user_id=s.user_id AND p.opt_in=true WHERE s.language=$1 AND s.ruleset=\'foundation-v1\' ORDER BY s.points DESC,s.matches DESC,"name" ASC LIMIT 100';
      return (await runRead(db, sql, [language])).rows;
    },
    async rankingInsights(
      p: Principal,
      language: "en" | "zh",
    ): Promise<RankingInsightsResponse> {
      const hasUsers = await hasUsersTable(db);
      const standingsSql = hasUsers
        ? `SELECT
             (s.user_id = $2) AS is_self,
             CASE WHEN p.display_mode='anonymous' THEN p.anonymous_label ELSE p.display_name END AS "name",
             s.points,
             s.matches,
             COALESCE(r.rating, $3)::integer AS rating,
             COALESCE(r.wins, 0)::integer AS wins,
             COALESCE(r.draws, 0)::integer AS draws,
             COALESCE(r.losses, 0)::integer AS losses,
             COALESCE(r.win_streak, 0)::integer AS win_streak,
             COALESCE(r.best_streak, 0)::integer AS best_streak,
             COALESCE(r.recent_form, '[]'::jsonb) AS recent_form
           FROM ranking_standings s
           JOIN ranking_preferences p ON p.user_id=s.user_id AND p.opt_in=true
           LEFT JOIN ranking_ratings r ON r.language=s.language AND r.ruleset=s.ruleset AND r.user_id=s.user_id
           WHERE s.language=$1 AND s.ruleset='foundation-v1'
             AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=s.user_id AND u.role='admin')
           ORDER BY COALESCE(r.rating, $3) DESC, s.points DESC, s.matches DESC, "name" ASC
           LIMIT 100`
        : `SELECT
             (s.user_id = $2) AS is_self,
             CASE WHEN p.display_mode='anonymous' THEN p.anonymous_label ELSE p.display_name END AS "name",
             s.points,
             s.matches,
             COALESCE(r.rating, $3)::integer AS rating,
             COALESCE(r.wins, 0)::integer AS wins,
             COALESCE(r.draws, 0)::integer AS draws,
             COALESCE(r.losses, 0)::integer AS losses,
             COALESCE(r.win_streak, 0)::integer AS win_streak,
             COALESCE(r.best_streak, 0)::integer AS best_streak,
             COALESCE(r.recent_form, '[]'::jsonb) AS recent_form
           FROM ranking_standings s
           JOIN ranking_preferences p ON p.user_id=s.user_id AND p.opt_in=true
           LEFT JOIN ranking_ratings r ON r.language=s.language AND r.ruleset=s.ruleset AND r.user_id=s.user_id
           WHERE s.language=$1 AND s.ruleset='foundation-v1'
           ORDER BY COALESCE(r.rating, $3) DESC, s.points DESC, s.matches DESC, "name" ASC
           LIMIT 100`;
      const rows = (
        await runRead<{
          is_self: boolean;
          name: string;
          points: number;
          matches: number;
          rating: number;
          wins: number;
          draws: number;
          losses: number;
          win_streak: number;
          best_streak: number;
          recent_form: FormResult[];
        }>(db, standingsSql, [language, p.userId, INITIAL_RATING])
      ).rows;

      let selfRank: number | null = null;
      const standings: RankingInsightEntry[] = rows.map((row, idx) => {
        const rank = idx + 1;
        if (row.is_self) selfRank = rank;
        const rating = Number(row.rating ?? INITIAL_RATING);
        const tierInfo = tierForRating(rating);
        const matches = Number(row.matches ?? 0);
        const wins = Number(row.wins ?? 0);
        const recentForm = Array.isArray(row.recent_form)
          ? row.recent_form.filter(
              (f): f is FormResult => f === "W" || f === "D" || f === "L",
            )
          : [];
        return {
          rank,
          name: row.name,
          points: Number(row.points ?? 0),
          matches,
          rating,
          tier: tierInfo.tier,
          division: tierInfo.division,
          tierLabel: tierInfo.label,
          wins,
          draws: Number(row.draws ?? 0),
          losses: Number(row.losses ?? 0),
          winStreak: Number(row.win_streak ?? 0),
          bestStreak: Number(row.best_streak ?? 0),
          recentForm,
          winRate: computeWinRate(wins, matches),
        };
      });

      const [prefRow, standingRow, ratingRow] = await Promise.all([
        runRead<RankingRow>(
          db,
          "SELECT opt_in, display_name, display_mode, anonymous_label, revision FROM ranking_preferences WHERE user_id=$1",
          [p.userId],
        ).then((res) => res.rows[0]),
        runRead<{ points: number; matches: number }>(
          db,
          "SELECT points, matches FROM ranking_standings WHERE language=$1 AND ruleset='foundation-v1' AND user_id=$2",
          [language, p.userId],
        ).then((res) => res.rows[0]),
        runRead<{
          rating: number;
          rd: number;
          matches: number;
          wins: number;
          draws: number;
          losses: number;
          win_streak: number;
          best_streak: number;
          recent_form: FormResult[];
        }>(
          db,
          "SELECT rating, rd, matches, wins, draws, losses, win_streak, best_streak, recent_form FROM ranking_ratings WHERE language=$1 AND ruleset='foundation-v1' AND user_id=$2",
          [language, p.userId],
        ).then((res) => res.rows[0]),
      ]);

      const pref = publicPreference(prefRow);
      const personalRating = Number(ratingRow?.rating ?? INITIAL_RATING);
      const personalTier = tierForRating(personalRating);
      const personalPoints = Number(standingRow?.points ?? 0);
      const personalMatches = Number(
        standingRow?.matches ?? ratingRow?.matches ?? 0,
      );
      if (p.role === "admin") {
        selfRank = null;
      } else if (selfRank === null && pref.optIn && (standingRow || ratingRow)) {
        const personalName =
          pref.displayMode === "anonymous"
            ? pref.anonymousLabel ?? ""
            : pref.displayName;
        const aheadSql = hasUsers
          ? `SELECT count(*)::text AS ahead
             FROM ranking_standings s
             JOIN ranking_preferences p2 ON p2.user_id=s.user_id AND p2.opt_in=true
             LEFT JOIN ranking_ratings r ON r.language=s.language AND r.ruleset=s.ruleset AND r.user_id=s.user_id
             WHERE s.language=$1 AND s.ruleset='foundation-v1' AND s.user_id<>$2
               AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=s.user_id AND u.role='admin')
               AND (
                 COALESCE(r.rating, $3) > $4
                 OR (COALESCE(r.rating, $3) = $4 AND s.points > $5)
                 OR (COALESCE(r.rating, $3) = $4 AND s.points = $5 AND s.matches > $6)
                 OR (COALESCE(r.rating, $3) = $4 AND s.points = $5 AND s.matches = $6
                     AND (CASE WHEN p2.display_mode='anonymous' THEN p2.anonymous_label ELSE p2.display_name END) < $7)
               )`
          : `SELECT count(*)::text AS ahead
             FROM ranking_standings s
             JOIN ranking_preferences p2 ON p2.user_id=s.user_id AND p2.opt_in=true
             LEFT JOIN ranking_ratings r ON r.language=s.language AND r.ruleset=s.ruleset AND r.user_id=s.user_id
             WHERE s.language=$1 AND s.ruleset='foundation-v1' AND s.user_id<>$2
               AND (
                 COALESCE(r.rating, $3) > $4
                 OR (COALESCE(r.rating, $3) = $4 AND s.points > $5)
                 OR (COALESCE(r.rating, $3) = $4 AND s.points = $5 AND s.matches > $6)
                 OR (COALESCE(r.rating, $3) = $4 AND s.points = $5 AND s.matches = $6
                     AND (CASE WHEN p2.display_mode='anonymous' THEN p2.anonymous_label ELSE p2.display_name END) < $7)
               )`;
        const aheadRow = (
          await runRead<{ ahead: string }>(
            db,
            aheadSql,
            [
              language,
              p.userId,
              INITIAL_RATING,
              personalRating,
              personalPoints,
              personalMatches,
              personalName,
            ],
          )
        ).rows[0];
        if (aheadRow) selfRank = Number(aheadRow.ahead) + 1;
      }
      const personalWins = Number(ratingRow?.wins ?? 0);

      return {
        language,
        ruleset: "foundation-v1",
        personal: {
          optedIn: pref.optIn,
          displayMode: pref.displayMode,
          publicName: pref.optIn && pref.displayName ? pref.displayName : null,
          rank: selfRank,
          rating: personalRating,
          rd: Number(ratingRow?.rd ?? INITIAL_RD),
          tier: personalTier.tier,
          division: personalTier.division,
          tierLabel: personalTier.label,
          nextTierRating: personalTier.nextTierRating,
          progressPercent: personalTier.progressPercent,
          points: Number(standingRow?.points ?? 0),
          matches: personalMatches,
          wins: personalWins,
          draws: Number(ratingRow?.draws ?? 0),
          losses: Number(ratingRow?.losses ?? 0),
          winStreak: Number(ratingRow?.win_streak ?? 0),
          bestStreak: Number(ratingRow?.best_streak ?? 0),
          recentForm: Array.isArray(ratingRow?.recent_form)
            ? ratingRow.recent_form.filter(
                (f): f is FormResult => f === "W" || f === "D" || f === "L",
              )
            : [],
          winRate: computeWinRate(personalWins, personalMatches),
        },
        standings,
      };
    },
    async rankingPreference(p: Principal, input: RankingPreferenceInput) {
      return db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `ranking:${p.userId}`);
        const current = (
          await tx.query<RankingRow>(
            "SELECT opt_in, display_name, display_mode, anonymous_label, revision FROM ranking_preferences WHERE user_id=$1 FOR UPDATE",
            [p.userId],
          )
        ).rows[0];
        if (
          input.expectedRevision !== undefined &&
          input.expectedRevision !== (current?.revision ?? 0)
        )
          throw new AppError(
            409,
            "RANKING_PREFERENCE_CHANGED",
            "Your ranking preferences changed. Check the latest choice before saving again.",
          );
        const mode =
          input.displayMode ??
          current?.display_mode ??
          (input.displayName === undefined ? "anonymous" : "named");
        let name = (
          mode === "named"
            ? (input.displayName ?? current?.display_name ?? "Learner")
            : (current?.display_name ?? "")
        )
          .normalize("NFC")
          .trim();
        if (
          mode === "named" &&
          (![...name].length ||
            [...name].length > 60 ||
            /[\u0000-\u001f\u007f]/u.test(name))
        ) {
          if (!input.optIn && current) name = current.display_name;
          else
            throw new AppError(
              400,
              "RANKING_NAME_INVALID",
              "Enter a display name from 1 to 60 characters.",
            );
        }
        if (current) {
          const row = (
            await tx.query<RankingRow>(
              "UPDATE ranking_preferences SET opt_in=$2,display_mode=$3,display_name=$4,revision=revision+1 WHERE user_id=$1 RETURNING *",
              [p.userId, input.optIn, mode, name],
            )
          ).rows[0]!;
          return publicPreference(row);
        }
        for (let attempt = 0; attempt < 3; attempt++) {
          const alias = `Learner-${randomBytes(6).toString("hex")}`;
          const row = (
            await tx.query<RankingRow>(
              "INSERT INTO ranking_preferences(user_id,opt_in,display_name,display_mode,anonymous_label) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING *",
              [
                p.userId,
                input.optIn,
                mode === "anonymous" ? alias : name,
                mode,
                alias,
              ],
            )
          ).rows[0];
          if (row) return publicPreference(row);
        }
        throw new AppError(
          503,
          "RANKING_ALIAS_BUSY",
          "A public label could not be saved. Try again.",
        );
      });
    },
    async readRankingPreference(p: Principal) {
      return publicPreference(
        (
          await runRead<RankingRow>(
            db,
            "SELECT opt_in, display_name, display_mode, anonymous_label, revision FROM ranking_preferences WHERE user_id=$1",
            [p.userId],
          )
        ).rows[0],
      );
    },
    async policy(p: Principal) {
      return {
        examActive:
          (
            await runRead(
              db,
              "SELECT id FROM matches WHERE mode='ranked' AND state IN ('offered','active') AND deadline>now() AND (user_a=$1 OR user_b=$1) LIMIT 1",
              [p.userId],
            )
          ).rows.length > 0,
      };
    },
    async eraseUserData(userId: string, tombstoneUserId: string = randomUUID()) {
      return db.transaction(async (tx) => {
        const hasTable = async (tableName: string) =>
          Boolean(
            (await tx.query<{ name: string | null }>("SELECT to_regclass($1) AS name", [tableName]))
              .rows[0]?.name,
          );
        if (await hasTable("community_room_media_signal_receipts")) {
          await tx.query("DELETE FROM community_room_media_signal_receipts WHERE sender_id=$1", [userId]);
        }
        if (await hasTable("community_room_media_signals")) {
          await tx.query(
            "DELETE FROM community_room_media_signals WHERE sender_id=$1 OR recipient_id=$1",
            [userId],
          );
        }
        if (await hasTable("community_room_media_sessions")) {
          await tx.query("DELETE FROM community_room_media_sessions WHERE user_id=$1", [userId]);
        }
        if (await hasTable("community_room_media_epochs")) {
          await tx.query("DELETE FROM community_room_media_epochs WHERE user_id=$1", [userId]);
        }
        if (await hasTable("community_media_commands")) {
          await tx.query("DELETE FROM community_media_commands WHERE user_id=$1", [userId]);
        }
        if (await hasTable("community_media_preferences")) {
          await tx.query("DELETE FROM community_media_preferences WHERE user_id=$1", [userId]);
        }
        if (await hasTable("community_media_warning_ack")) {
          await tx.query("DELETE FROM community_media_warning_ack WHERE user_id=$1", [userId]);
        }
        if (await hasTable("exam_observation_events")) {
          await tx.query("DELETE FROM exam_observation_events WHERE user_id=$1", [userId]);
        }
        if (await hasTable("exam_observation_epochs")) {
          await tx.query("DELETE FROM exam_observation_epochs WHERE user_id=$1", [userId]);
        }
        await tx.query("DELETE FROM queue_tickets WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM blocks WHERE user_id=$1 OR target_id=$1", [userId]);
        await tx.query("DELETE FROM cooldowns WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM cancellations WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM purged_chat_usage WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM practice_skips WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM ranking_preferences WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM ranking_ratings WHERE user_id=$1", [userId]);
        await tx.query(
          "DELETE FROM match_safety_pairs WHERE user_low=$1 OR user_high=$1",
          [userId],
        );
        await tx.query(
          "UPDATE room_messages SET user_id=$2, text='' WHERE user_id=$1 AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state='open')",
          [userId, tombstoneUserId],
        );
        await tx.query(
          "UPDATE match_submissions SET user_id=$2 WHERE user_id=$1 AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state='open')",
          [userId, tombstoneUserId],
        );
        await tx.query(
          "UPDATE match_endings SET user_id=$2 WHERE user_id=$1 AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state='open')",
          [userId, tombstoneUserId],
        );
        await tx.query("SELECT set_config('polyglot.allow_erasure_anonymize', '1', true)");
        await tx.query(
          "UPDATE ranked_results SET user_id=$2 WHERE user_id=$1 AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state='open')",
          [userId, tombstoneUserId],
        );
        await tx.query("SELECT set_config('polyglot.allow_erasure_anonymize', '0', true)");
        const remainingHeldRanked = (
          await tx.query<{ n: number }>(
            "SELECT count(*)::int AS n FROM ranked_results WHERE user_id=$1",
            [userId],
          )
        ).rows[0]?.n ?? 0;
        if (remainingHeldRanked === 0) {
          await tx.query("UPDATE ranking_standings SET user_id=$2 WHERE user_id=$1", [
            userId,
            tombstoneUserId,
          ]);
        } else {
          await tx.query("DELETE FROM ranking_standings WHERE user_id=$1", [userId]);
          await tx.query(
            "INSERT INTO ranking_standings(language,ruleset,user_id,points,matches) SELECT language,ruleset,user_id,sum(points)::integer,count(*)::integer FROM ranked_results WHERE user_id IN ($1,$2) GROUP BY language,ruleset,user_id ON CONFLICT (language,ruleset,user_id) DO UPDATE SET points=EXCLUDED.points,matches=EXCLUDED.matches",
            [userId, tombstoneUserId],
          );
        }
        if (await hasTable("community_room_recording_requests")) {
          await tx.query(
            "UPDATE community_room_recording_requests SET requester_id=CASE WHEN requester_id=$1 THEN $2 ELSE requester_id END, participants=(SELECT jsonb_agg(CASE WHEN elem=$1::text THEN to_jsonb($2::text) ELSE to_jsonb(elem) END) FROM jsonb_array_elements_text(participants) AS elem) WHERE (requester_id=$1 OR participants ? $1::text) AND room_id NOT IN (SELECT match_id FROM match_safety_events) AND room_id NOT IN (SELECT match_id FROM reports WHERE state='open')",
            [userId, tombstoneUserId],
          );
        }
        await tx.query(
          "UPDATE matches SET user_a=CASE WHEN user_a=$1 THEN $2 ELSE user_a END, user_b=CASE WHEN user_b=$1 THEN $2 ELSE user_b END WHERE (user_a=$1 OR user_b=$1) AND id NOT IN (SELECT match_id FROM match_safety_events) AND id NOT IN (SELECT match_id FROM reports WHERE state='open')",
          [userId, tombstoneUserId],
        );
        return { erased: true, userId, tombstoneUserId };
      });
    },
    async exportUserData(userId: string) {
      const [prefRow, blocks, reports, rankedResults, standings, ratings] = await Promise.all([
        runRead<RankingRow>(
          db,
          "SELECT opt_in, display_name, display_mode, anonymous_label, revision FROM ranking_preferences WHERE user_id=$1",
          [userId],
        ).then((r) => r.rows[0]),
        runRead<{ target_id: string; created_at: Date }>(
          db,
          "SELECT target_id, created_at FROM blocks WHERE user_id=$1 ORDER BY created_at DESC",
          [userId],
        ).then((r) =>
          r.rows.map((b) => ({
            targetId: b.target_id,
            createdAt: new Date(b.created_at).toISOString(),
          })),
        ),
        runRead<{ id: string; match_id: string; reason: string; state: string; created_at: Date }>(
          db,
          "SELECT id, match_id, reason, state, created_at FROM reports WHERE reporter=$1 ORDER BY created_at DESC",
          [userId],
        ).then((r) =>
          r.rows.map((rp) => ({
            id: rp.id,
            matchId: rp.match_id,
            reason: rp.reason,
            state: rp.state,
            createdAt: new Date(rp.created_at).toISOString(),
          })),
        ),
        runRead<{ match_id: string; language: string; ruleset: string; score: number; points: number; settled_at: Date }>(
          db,
          "SELECT match_id, language, ruleset, score, points, settled_at FROM ranked_results WHERE user_id=$1",
          [userId],
        ).then((r) =>
          r.rows.map((rr) => ({
            matchId: rr.match_id,
            language: rr.language,
            ruleset: rr.ruleset,
            score: rr.score,
            points: rr.points,
            settledAt: new Date(rr.settled_at).toISOString(),
          })),
        ),
        runRead<{ language: string; ruleset: string; points: number; matches: number }>(
          db,
          "SELECT language, ruleset, points, matches FROM ranking_standings WHERE user_id=$1",
          [userId],
        ).then((r) => r.rows),
        runRead<{
          language: string;
          ruleset: string;
          rating: number;
          rd: number;
          matches: number;
          wins: number;
          draws: number;
          losses: number;
        }>(
          db,
          "SELECT language, ruleset, rating, rd, matches, wins, draws, losses FROM ranking_ratings WHERE user_id=$1",
          [userId],
        ).then((r) => r.rows),
      ]);
      return {
        rankingPreference: publicPreference(prefRow),
        blocks,
        reportsAuthored: reports,
        rankedResults,
        standings,
        ratings,
      };
    },
  };
}
