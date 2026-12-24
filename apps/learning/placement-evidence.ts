import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import { AppError } from "../../packages/runtime/security.js";
import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import { recognizedComparison } from "../../packages/contracts/speaking-feedback.js";
import type {
  PlacementEvidence,
  PlacementEvidenceCommand,
} from "../../packages/contracts/placement.js";
import type { ContentLesson } from "./content.js";
import { FairScheduler } from "../../packages/runtime/scheduler.js";
import type { SpeechProvider } from "../../packages/runtime/local-speech.js";

export type PlacementPronunciation = (input: {
  wav: string;
  reference: string;
  locale: string;
  signal: AbortSignal;
}) => Promise<{
  score: number;
  provider: string;
  requiresHumanCalibration: true;
}>;
export async function migratePlacementEvidence(db: Database) {
  await db.migrate(
    "learning-placement-evidence-001",
    `
    CREATE TABLE learning_placement_evidence(attempt_id UUID NOT NULL REFERENCES learning_attempts(id),user_id UUID NOT NULL,
      section TEXT NOT NULL CHECK(section IN('speaking','handwriting')),evidence JSONB NOT NULL,PRIMARY KEY(attempt_id,section));
    CREATE INDEX placement_evidence_owner ON learning_placement_evidence(user_id,attempt_id);
    CREATE TABLE learning_placement_evidence_commands(user_id UUID NOT NULL,request_id UUID NOT NULL,attempt_id UUID NOT NULL REFERENCES learning_attempts(id),
      input_hash TEXT NOT NULL,result JSONB NOT NULL,PRIMARY KEY(user_id,request_id));
  `,
  );
  await db.migrate(
    "learning-placement-evidence-002",
    `ALTER TABLE learning_placement_evidence_commands ALTER COLUMN result DROP NOT NULL;
    ALTER TABLE learning_placement_evidence_commands ADD COLUMN lease_owner UUID;
    ALTER TABLE learning_placement_evidence_commands ADD COLUMN lease_until TIMESTAMPTZ;`,
  );
}
export async function readPlacementEvidence(
  tx: SqlClient,
  userId: string,
  id: string,
) {
  const rows = (
    await tx.query<{
      section: "speaking" | "handwriting";
      evidence: PlacementEvidence;
    }>(
      "SELECT section,evidence FROM learning_placement_evidence WHERE attempt_id=$1 AND user_id=$2",
      [id, userId],
    )
  ).rows;
  return Object.fromEntries(
    rows.map((row) => [row.section, row.evidence]),
  ) as Partial<Record<"speaking" | "handwriting", PlacementEvidence>>;
}
type EvidenceOptions = {
  speech?: SpeechProvider;
  pronunciation?: PlacementPronunciation;
};
export function registerPlacementEvidence(
  app: FastifyInstance,
  db: Database,
  secret: string,
  options: EvidenceOptions = {},
) {
  const scheduler = new FairScheduler(1, 4);
  const recordingSlots = new Set<string>();
  const common = { requestId: { type: "string", format: "uuid" } };
  const skip = objectSchema({
    ...common,
    action: { const: "skip", type: "string" },
    reason: {
      type: "string",
      enum: ["no-microphone", "declined", "device-error"],
    },
  });
  const record = objectSchema({
    ...common,
    action: { const: "record", type: "string" },
    consent: { const: true, type: "boolean" },
    wav: { type: "string", minLength: 1, maxLength: 1280060 },
  });
  const strokes = objectSchema({
    ...common,
    action: { const: "strokes", type: "string" },
    strokes: {
      type: "array",
      minItems: 1,
      maxItems: 64,
      items: {
        type: "array",
        minItems: 1,
        maxItems: 256,
        items: {
          type: "array",
          minItems: 2,
          maxItems: 2,
          items: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },
  });
  app.put<{
    Params: { id: string; section: "speaking" | "handwriting" };
    Body: PlacementEvidenceCommand;
  }>(
    "/v1/attempts/:id/placement/:section",
    {
      bodyLimit: 1400000,
      schema: {
        params: objectSchema({
          id: { type: "string", format: "uuid" },
          section: { type: "string", enum: ["speaking", "handwriting"] },
        }),
        body: { oneOf: [skip, record, strokes] },
      },
    },
    async (request, reply) => {
      const p = principalOf(request, secret),
        input = request.body,
        { id, section } = request.params;
      if (
        (section === "handwriting" && input.action === "record") ||
        (section === "speaking" && input.action === "strokes")
      )
        throw new AppError(
          400,
          "INVALID_INPUT",
          "Kiểu dữ liệu không đúng kỹ năng.",
        );
      const controller = new AbortController();
      const close = () => {
        if (!reply.raw.writableEnded) controller.abort();
      };
      reply.raw.once("close", close);
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(18000),
      ]);
      let ownsRecordingSlot = false;
      try {
        const work = async () => {
          const digest = createHash("sha256")
            .update(
              JSON.stringify([
                id,
                section,
                input.action,
                input.action === "skip"
                  ? input.reason
                  : input.action === "record"
                    ? input.wav
                    : input.strokes,
              ]),
            )
            .digest("hex");
          const prior = async (tx: SqlClient) => {
            const row = (
              await tx.query<{
                input_hash: string;
                result: PlacementEvidence | null;
              }>(
                "SELECT input_hash,result FROM learning_placement_evidence_commands WHERE user_id=$1 AND request_id=$2",
                [p.userId, input.requestId],
              )
            ).rows[0];
            if (row && row.input_hash !== digest)
              throw new AppError(
                409,
                "PLACEMENT_EVIDENCE_REPLAY",
                "Mã yêu cầu đã được dùng với nội dung khác.",
              );
            return row?.result;
          };
          const replay = await prior(db);
          if (replay) return replay;
          const owned = async (tx: SqlClient, lock = false) => {
            const row = (
              await tx.query<{
                content: ContentLesson;
                language: string;
                mode: string;
                submitted_at: Date | null;
                cancelled_at: Date | null;
                alive: boolean;
              }>(
                `SELECT content,language,mode,submitted_at,cancelled_at,expires_at>clock_timestamp() AS alive FROM learning_attempts WHERE id=$1 AND user_id=$2${lock ? " FOR UPDATE" : ""}`,
                [id, p.userId],
              )
            ).rows[0];
            if (!row)
              throw new AppError(
                404,
                "ATTEMPT_NOT_FOUND",
                "Không tìm thấy lượt bài.",
              );
            if (lock)
              row.alive = (
                await tx.query<{ alive: boolean }>(
                  "SELECT expires_at>clock_timestamp() AS alive FROM learning_attempts WHERE id=$1",
                  [id],
                )
              ).rows[0]!.alive;
            if (row.mode !== "placement" || !row.content.fourSkills)
              throw new AppError(
                409,
                "NOT_PLACEMENT",
                "Lượt này không hỗ trợ hồ sơ bốn kỹ năng.",
              );
            if (row.submitted_at || row.cancelled_at || !row.alive)
              throw new AppError(
                409,
                "ATTEMPT_CLOSED",
                "Lượt kiểm tra đã kết thúc.",
              );
            return row;
          };
          let result: PlacementEvidence = {
            requestId: input.requestId,
            section,
            createdAt: new Date().toISOString(),
            status: "unassessed",
            score: null,
            assessedItems: 0,
          };
          if (input.action === "record") {
            try {
              pcm16WavDuration(input.wav, 30);
            } catch {
              throw new AppError(
                400,
                "SPEECH_AUDIO_INVALID",
                "Cần WAV PCM16 mono 16kHz, tối đa 30 giây.",
              );
            }
          }
          const lease = randomUUID();
          if (input.action === "record") {
            if (recordingSlots.has(p.userId) || recordingSlots.size >= 5)
              throw new AppError(
                429,
                "PLACEMENT_EVIDENCE_PENDING",
                "Phần Nói đang được xử lý. Bạn có thể bỏ qua ngay.",
              );
            recordingSlots.add(p.userId);
            ownsRecordingSlot = true;
          }
          const admitted = await db.transaction(async (tx) => {
            const row = await owned(tx, true);
            const cached = await prior(tx);
            if (cached) return { row, cached };
            const superseded = (
              await tx.query(
                `SELECT 1 FROM learning_placement_evidence_commands c JOIN learning_placement_evidence e ON e.attempt_id=c.attempt_id AND e.user_id=c.user_id
               WHERE c.user_id=$1 AND c.request_id=$2 AND e.section=$3 AND e.evidence->>'requestId'<>c.request_id::text`,
                [p.userId, input.requestId, section],
              )
            ).rows.length;
            if (superseded) {
              const receipt: PlacementEvidence = {
                ...result,
                reason: "superseded",
              };
              await tx.query(
                "UPDATE learning_placement_evidence_commands SET result=$3,lease_until=NULL WHERE user_id=$1 AND request_id=$2",
                [p.userId, input.requestId, JSON.stringify(receipt)],
              );
              return { row, cached: receipt };
            }
            const claimed = await tx.query(
              `INSERT INTO learning_placement_evidence_commands(user_id,request_id,attempt_id,input_hash,result,lease_owner,lease_until)
            VALUES($1,$2,$3,$4,NULL,$5,clock_timestamp()+interval '90 seconds') ON CONFLICT(user_id,request_id) DO UPDATE SET
            lease_owner=EXCLUDED.lease_owner,lease_until=EXCLUDED.lease_until
            WHERE learning_placement_evidence_commands.result IS NULL AND learning_placement_evidence_commands.lease_until<clock_timestamp() RETURNING request_id`,
              [p.userId, input.requestId, id, digest, lease],
            );
            if (!claimed.rows.length)
              throw new AppError(
                429,
                "PLACEMENT_EVIDENCE_PENDING",
                "Yêu cầu đang được xử lý. Có thể bỏ qua phần Nói.",
              );
            await tx.query(
              `INSERT INTO learning_placement_evidence(attempt_id,user_id,section,evidence) VALUES($1,$2,$3,$4)
            ON CONFLICT(attempt_id,section) DO UPDATE SET evidence=EXCLUDED.evidence`,
              [
                id,
                p.userId,
                section,
                JSON.stringify({ ...result, reason: "assessment-pending" }),
              ],
            );
            return { row, cached: undefined };
          });
          if (admitted.cached) return admitted.cached;
          const row = admitted.row;
          if (input.action === "skip")
            result = { ...result, status: "skipped", reason: input.reason };
          else if (input.action === "strokes")
            result = {
              ...result,
              reason: "handwriting-recognition-unavailable",
              handwriting: {
                strokeCount: input.strokes.length,
                pointCount: input.strokes.reduce(
                  (sum, stroke) => sum + stroke.length,
                  0,
                ),
              },
            };
          else {
            await scheduler.run(
              p.userId,
              async () => {
                await owned(db);
                const current = (
                  await db.query<{ request_id: string }>(
                    "SELECT evidence->>'requestId' AS request_id FROM learning_placement_evidence WHERE attempt_id=$1 AND user_id=$2 AND section=$3",
                    [id, p.userId, section],
                  )
                ).rows[0];
                if (current?.request_id !== input.requestId) {
                  result.reason = "superseded";
                  return;
                }
                let durationSeconds: number;
                try {
                  durationSeconds = pcm16WavDuration(input.wav, 30);
                } catch {
                  throw new AppError(
                    400,
                    "SPEECH_AUDIO_INVALID",
                    "Cần WAV PCM16 mono 16kHz, tối đa 30 giây.",
                  );
                }
                result.recording = {
                  durationSeconds,
                  sha256: createHash("sha256")
                    .update(Buffer.from(input.wav, "base64"))
                    .digest("hex"),
                };
                result.reason = "assessment-provider-unavailable";
                const reference =
                  row.content.fourSkills!.public.sections[3].referenceText;
                if (options.speech) {
                  try {
                    const recognized = await options.speech({
                      wav: input.wav,
                      language: row.language,
                      signal,
                    });
                    if (
                      !recognized.transcript.trim() ||
                      recognized.transcript.length > 2000 ||
                      !recognized.engine.trim()
                    )
                      throw Error("Invalid recognition");
                    result = {
                      ...result,
                      reason: "recognition-only",
                      transcript: recognized.transcript,
                      engine: recognized.engine,
                      comparison: recognizedComparison(
                        reference,
                        recognized.transcript,
                        row.language,
                      ),
                    };
                  } catch {
                    result.reason = "assessment-provider-unavailable";
                  }
                }
                if (options.pronunciation) {
                  try {
                    const assessed = await options.pronunciation({
                      wav: input.wav,
                      reference,
                      locale: row.language === "zh" ? "zh-CN" : "en-US",
                      signal,
                    });
                    if (
                      !Number.isFinite(assessed.score) ||
                      assessed.score < 0 ||
                      assessed.score > 100 ||
                      !assessed.provider.trim()
                    )
                      throw Error("Invalid acoustic assessment");
                    const { reason: _reason, ...observed } = result;
                    result = {
                      ...observed,
                      status: "assessed",
                      score: assessed.score,
                      assessedItems: 1,
                      engine: assessed.provider,
                      requiresHumanCalibration: true,
                    };
                  } catch {
                    result.reason = "assessment-provider-unavailable";
                  }
                }
              },
              { signal },
            );
          }
          signal.throwIfAborted();
          return db.transaction(async (tx) => {
            await owned(tx, true);
            const duplicate = await prior(tx);
            if (duplicate) return duplicate;
            const active = (
              await tx.query(
                "SELECT 1 FROM learning_placement_evidence_commands WHERE user_id=$1 AND request_id=$2 AND lease_owner=$3 FOR UPDATE",
                [p.userId, input.requestId, lease],
              )
            ).rows.length;
            if (!active)
              throw new AppError(
                409,
                "PLACEMENT_EVIDENCE_REPLAY",
                "Yêu cầu đã được thay thế.",
              );
            const stored = await tx.query(
              `UPDATE learning_placement_evidence SET evidence=$4 WHERE attempt_id=$1 AND user_id=$2 AND section=$3 AND evidence->>'requestId'=$5 RETURNING attempt_id`,
              [id, p.userId, section, JSON.stringify(result), input.requestId],
            );
            if (!stored.rows.length)
              result = {
                requestId: input.requestId,
                section,
                createdAt: result.createdAt,
                status: "unassessed",
                score: null,
                assessedItems: 0,
                reason: "superseded",
              };
            await tx.query(
              "UPDATE learning_placement_evidence_commands SET result=$4,lease_until=NULL WHERE user_id=$1 AND request_id=$2 AND lease_owner=$3",
              [p.userId, input.requestId, lease, JSON.stringify(result)],
            );
            return result;
          });
        };
        const data = await work();
        reply.header("cache-control", "private, no-store");
        return { data };
      } finally {
        if (ownsRecordingSlot) recordingSlots.delete(p.userId);
        reply.raw.removeListener("close", close);
      }
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/attempts/:id/placement/evidence",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request, reply) => {
      const p = principalOf(request, secret);
      if (
        !(
          await db.query(
            "SELECT 1 FROM learning_attempts WHERE id=$1 AND user_id=$2",
            [request.params.id, p.userId],
          )
        ).rows.length
      )
        throw new AppError(
          404,
          "ATTEMPT_NOT_FOUND",
          "Không tìm thấy lượt bài.",
        );
      reply.header("cache-control", "private, no-store");
      return {
        data: await readPlacementEvidence(db, p.userId, request.params.id),
      };
    },
  );
  app.get("/v1/placement/capabilities", async (request, reply) => {
    principalOf(request, secret);
    reply.header("cache-control", "private, no-store");
    return {
      data: {
        recordingConsentRequired: true,
        recognitionAvailable: Boolean(options.speech),
        pronunciationAvailable: Boolean(options.pronunciation),
        pronunciationRequiresHumanCalibration: true,
        speakingMayBeSkipped: true,
        rawRecordingsPersisted: false,
      },
    };
  });
}
