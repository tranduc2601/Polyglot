import { randomUUID, createHash, randomBytes } from "node:crypto";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  lessons,
  normalizeAnswer,
  type ContentQuestion,
} from "../learning/content.js";
import { chineseRankedQuestions } from "./questions.js";
import { publicQuestion } from "../../packages/contracts/index.js";
import { migrateAntiChurn, matchmakingCooldown, requireMatchmakingAvailable, recordChurn } from "./anti-churn.js";
import { migrateRoomSafety, freezeRoomSafety } from "./safety.js";
import type {
  RankingPreferenceInput,
  RankingPreference,
  RankingDisplayMode,
} from "../../packages/contracts/ranking.js";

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
  async function serialized<T>(
    work: (tx: SqlClient) => Promise<T>,
  ): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.query("SELECT pg_advisory_xact_lock(734511)");
      await sweep(tx);
      return work(tx);
    });
  }
  async function ownedMatch(tx: SqlClient, p: Principal, id: string) {
    const m = (
      await tx.query<Match>(
        "SELECT * FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2) FOR UPDATE",
        [id, p.userId],
      )
    ).rows[0];
    if (!m) throw new AppError(404, "ROOM_NOT_FOUND", "Không tìm thấy phòng.");
    return m;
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
    await tx.query(
      "UPDATE queue_tickets SET state='expired' WHERE state='queued' AND expires_at<=now()",
    );
    const expired = (
      await tx.query<Match>(
        "SELECT * FROM matches WHERE state IN ('offered','active') AND deadline<=now() FOR UPDATE",
      )
    ).rows;
    for (const m of expired) {
      await purgePracticeMessages(tx, m);
      if (m.state === "active" && m.mode === "ranked") {
        for (const userId of [m.user_a, m.user_b])
          await tx.query(
            "INSERT INTO match_submissions(match_id,user_id,score,payload_hash) VALUES($1,$2,0,'timeout') ON CONFLICT DO NOTHING",
            [m.id, userId],
          );
        await settle(tx, m);
      } else if (m.state === "offered") {
        await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [
          m.id,
        ]);
        for (const [userId, ready] of [
          [m.user_a, m.ready_a],
          [m.user_b, m.ready_b],
        ] as const) {
          await tx.query(
            "UPDATE queue_tickets SET state=$3,match_id=NULL,expires_at=now()+interval '5 minutes' WHERE match_id=$1 AND user_id=$2",
            [m.id, userId, ready ? "queued" : "expired"],
          );
          if (!ready) await strike(tx, userId);
        }
      } else {
        await tx.query("UPDATE matches SET state='cancelled' WHERE id=$1", [
          m.id,
        ]);
        await tx.query(
          "UPDATE queue_tickets SET state='expired' WHERE match_id=$1 AND state IN ('offered','accepted')",
          [m.id],
        );
      }
    }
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
    if (m.mode === "ranked")
      for (const [own, peer] of [
        [a, b],
        [b, a],
      ])
        await tx.query(
          "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,$3,'foundation-v1',$4,$5) ON CONFLICT DO NOTHING",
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
        );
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
          "SELECT * FROM queue_tickets WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1",
          [p.userId],
        )
      ).rows[0] ?? null;
    const match = ticket?.match_id
      ? ((
          await tx.query<Match>("SELECT * FROM matches WHERE id=$1", [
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
    const candidates = (
      await tx.query<Ticket>(
        "SELECT q.* FROM queue_tickets q WHERE q.user_id<>$1 AND q.mode=$2 AND q.state='queued' AND ($3::text IS NULL OR q.language IS NULL OR q.language=$3) AND NOT EXISTS(SELECT 1 FROM restrictions r WHERE r.user_id=q.user_id AND r.until_at>now()) AND NOT EXISTS(SELECT 1 FROM matchmaking_device_cooldowns d WHERE d.device_fingerprint=q.device_fingerprint AND d.until_at>clock_timestamp()) ORDER BY q.created_at,q.id FOR UPDATE",
        [p.userId, input.mode, input.language],
      )
    ).rows;
    for (const peer of candidates) {
      if (await isBlocked(tx, p.userId, peer.user_id)) continue;
      const language = input.language ?? peer.language ?? "en";
      const questions =
        input.mode === "ranked"
          ? structuredClone(
              language === "zh"
                ? chineseRankedQuestions
                : lessons.find((l) => l.id === "en-introductions")!.questions,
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
      break;
    }
    return state(tx, p);
  }
  return {
    async current(p: Principal) {
      return serialized((tx) => state(tx, p));
    },
    async enqueue(
      p: Principal,
      input: { mode: "practice" | "ranked"; language: string | null },
    ) {
      return serialized((tx) => enqueue(tx, p, input));
    },
    async cancel(p: Principal) {
      return serialized(async (tx) => {
        const ticket = (
          await tx.query<Ticket>(
            "SELECT * FROM queue_tickets WHERE user_id=$1 AND state IN ('queued','offered','accepted') FOR UPDATE",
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
      return serialized(async (tx) => {
        await checkRestriction(tx, p.userId);
        const m = await ownedMatch(tx, p, id);
        await checkRestriction(tx, m.user_a);
        await checkRestriction(tx, m.user_b);
        if (m.state === "active") return publicMatch(m);
        if (m.state !== "offered")
          throw new AppError(409, "OFFER_ENDED", "Lời mời đã kết thúc.");
        await requireMatchmakingAvailable(tx, p);
        if (await isBlocked(tx, m.user_a, m.user_b))
          throw new AppError(409, "PARTNER_BLOCKED", "Không thể kết nối.");
        await tx.query(
          `UPDATE matches SET ${p.userId === m.user_a ? "ready_a" : "ready_b"}=true WHERE id=$1`,
          [id],
        );
        const updated = await ownedMatch(tx, p, id);
        if (updated.ready_a && updated.ready_b) {
          if (
            (
              await tx.query(
                "SELECT 1 FROM schema_migrations WHERE version='community-004'",
              )
            ).rows.length
          )
            await tx.query(
              "WITH stamp AS (SELECT clock_timestamp() AS at) UPDATE matches SET state='active',activated_at=stamp.at,exam_started_at=stamp.at,deadline=stamp.at+interval '10 minutes' FROM stamp WHERE id=$1",
              [id],
            );
          else
            await tx.query(
              "UPDATE matches SET state='active',activated_at=clock_timestamp(),deadline=clock_timestamp()+interval '10 minutes' WHERE id=$1",
              [id],
            );
          await tx.query(
            "UPDATE queue_tickets SET state='accepted' WHERE match_id=$1",
            [id],
          );
        }
        return publicMatch(await ownedMatch(tx, p, id));
      });
    },
    async match(p: Principal, id: string) {
      return serialized(async (tx) => {
        const m = await ownedMatch(tx, p, id);
        const result = (
          await tx.query(
            "SELECT user_id,score FROM match_submissions WHERE match_id=$1",
            [id],
          )
        ).rows;
        return {
          ...publicMatch(m),
          partnerId: p.userId === m.user_a ? m.user_b : m.user_a,
          results: m.state === "finished" ? result : [],
          yourSubmitted: result.some((r) => r.user_id === p.userId),
          ending:
            (
              await tx.query(
                'SELECT user_id AS "userId",reason FROM match_endings WHERE match_id=$1',
                [id],
              )
            ).rows[0] ?? null,
        };
      });
    },
    async submit(p: Principal, id: string, answers: Record<string, string>) {
      return serialized(async (tx) => {
        await checkRestriction(tx, p.userId);
        const m = await ownedMatch(tx, p, id);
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
            "SELECT * FROM match_submissions WHERE match_id=$1 AND user_id=$2",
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
        await tx.query(
          "INSERT INTO match_submissions(match_id,user_id,score,payload_hash) VALUES($1,$2,$3,$4)",
          [id, p.userId, score, digest],
        );
        if (
          (
            await tx.query(
              "SELECT 1 FROM schema_migrations WHERE version='community-004'",
            )
          ).rows.length
        )
          await tx.query(
            "UPDATE match_submissions SET observation_answered_ids=$3 WHERE match_id=$1 AND user_id=$2",
            [
              id,
              p.userId,
              JSON.stringify(
                m.questions
                  .filter((q) => answers[q.id]?.trim())
                  .map((q) => q.id),
              ),
            ],
          );
        await settle(tx, m);
        return { score, submitted: true };
      });
    },
    async messages(p: Principal, id: string, _after: string | null) {
      return serialized(async (tx) => {
        const m = await ownedMatch(tx, p, id);
        if (m.mode === "practice" && !["active", "offered"].includes(m.state))
          return [];
        return (
          await tx.query(
            'SELECT * FROM (SELECT id,user_id AS "userId",text,created_at AS "createdAt" FROM room_messages WHERE match_id=$1 ORDER BY created_at DESC,id DESC LIMIT 100) recent ORDER BY "createdAt",id',
            [id],
          )
        ).rows;
      });
    },
    async send(
      p: Principal,
      id: string,
      input: { clientId: string; text: string },
    ) {
      return serialized(async (tx) => {
        await checkRestriction(tx, p.userId);
        const m = await ownedMatch(tx, p, id);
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
          );
        await tx.query(
          "INSERT INTO room_messages(id,match_id,user_id,client_id,text) VALUES($1,$2,$3,$4,$5)",
          [randomUUID(), id, p.userId, input.clientId, input.text],
        );
        return { sent: true };
      });
    },
    async leave(p: Principal, id: string) {
      return serialized(async (tx) => {
        const m = await ownedMatch(tx, p, id);
        await endParticipation(tx, m, p.userId, "leave");
        return { left: true };
      });
    },
    async skip(p: Principal, id: string) {
      return serialized(async (tx) => {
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
        const cooldown = (
          await tx.query(
            "SELECT 1 FROM cooldowns WHERE user_id=$1 AND until_at>now()",
            [p.userId],
          )
        ).rows.length;
        // Commit closure even when the third skip starts a cooldown.
        return cooldown
          ? state(tx, p)
          : enqueue(tx, p, { mode: "practice", language: m.language });
      });
    },
    async block(p: Principal, targetId: string) {
      if (p.userId === targetId)
        throw new AppError(400, "SELF_BLOCK", "Không thể chặn chính mình.");
      return serialized(async (tx) => {
        await tx.query(
          "INSERT INTO blocks(user_id,target_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [p.userId, targetId],
        );
        const active = (
          await tx.query<Match>(
            "SELECT * FROM matches WHERE state IN ('active','offered') AND ((user_a=$1 AND user_b=$2) OR (user_a=$2 AND user_b=$1))",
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
        await db.query(
          'SELECT target_id AS "targetId",created_at AS "createdAt" FROM blocks WHERE user_id=$1',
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
      return serialized(async (tx) => {
        const m = await ownedMatch(tx, p, input.matchId);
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
          );
        const id = randomUUID();
        await tx.query(
          "INSERT INTO reports(id,reporter,target_id,match_id,reason) VALUES($1,$2,$3,$4,$5)",
          [id, p.userId, input.targetId, input.matchId, input.reason],
        );
        await freezeRoomSafety(tx, m, p.userId, "report");
        await purgePracticeMessages(tx, m);
        return { id, state: "open" };
      });
    },
    async reports() {
      return (
        await db.query(
          "SELECT * FROM reports ORDER BY created_at DESC LIMIT 100",
        )
      ).rows;
    },
    async restrict(
      p: Principal,
      input: { userId: string; reason: string; hours: number },
    ) {
      return serialized(async (tx) => {
        const id = randomUUID();
        await tx.query(
          "INSERT INTO restrictions(id,user_id,actor,reason,until_at) VALUES($1,$2,$3,$4,now()+$5*interval '1 hour')",
          [id, input.userId, p.userId, input.reason, input.hours],
        );
        const matches = (
          await tx.query<Match>(
            "SELECT * FROM matches WHERE state IN ('active','offered') AND (user_a=$1 OR user_b=$1) FOR UPDATE",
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
      const row = (
        await db.query("UPDATE reports SET state=$2 WHERE id=$1 RETURNING id", [
          id,
          state,
        ])
      ).rows[0];
      if (!row)
        throw new AppError(404, "REPORT_NOT_FOUND", "Không tìm thấy báo cáo.");
      await db.query(
        "INSERT INTO moderation_audit(id,actor,action,resource) VALUES($1,$2,$3,$4)",
        [randomUUID(), p.userId, `report.${state}`, id],
      );
      return { id, state };
    },
    async ranking(language: string) {
      return (
        await db.query(
          "SELECT CASE WHEN p.display_mode='anonymous' THEN p.anonymous_label ELSE p.display_name END AS \"name\",sum(r.points)::integer AS points,count(*)::integer AS matches FROM ranked_results r JOIN ranking_preferences p ON p.user_id=r.user_id AND p.opt_in=true WHERE r.language=$1 AND r.ruleset='foundation-v1' GROUP BY r.user_id,p.display_mode,p.anonymous_label,p.display_name ORDER BY points DESC,matches DESC,\"name\" ASC LIMIT 100",
          [language],
        )
      ).rows;
    },
    async rankingPreference(p: Principal, input: RankingPreferenceInput) {
      return db.transaction(async (tx) => {
        await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
          `ranking:${p.userId}`,
        ]);
        const current = (
          await tx.query<RankingRow>(
            "SELECT * FROM ranking_preferences WHERE user_id=$1 FOR UPDATE",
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
          await db.query<RankingRow>(
            "SELECT * FROM ranking_preferences WHERE user_id=$1",
            [p.userId],
          )
        ).rows[0],
      );
    },
    async policy(p: Principal) {
      return serialized(async (tx) => ({
        examActive:
          (
            await tx.query(
              "SELECT id FROM matches WHERE mode='ranked' AND state IN ('offered','active') AND (user_a=$1 OR user_b=$1)",
              [p.userId],
            )
          ).rows.length > 0,
      }));
    },
  };
}
