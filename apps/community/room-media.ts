import { createHash } from "node:crypto";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { failAppError, type Principal } from "../../packages/runtime/security.js";
import { UUID_RE } from "../../packages/runtime/http.js";
import {
  MEDIA_LIMITS,
  validMediaSignal,
  recordingGrantIsCurrent,
  type MediaSignal,
  type RoomRecordingGrant,
} from "../../packages/contracts/media-consent.js";

type Match = {
  id: string;
  user_a: string;
  user_b: string;
  state: string;
  deadline: Date;
};
type Control = { consent_revision: number; signal_sequence: number };
type Session = {
  user_id: string;
  session_epoch: string;
  auth_session_id: string;
  lease_until: Date;
  closed: boolean;
  epochs_used: number;
  signal_count: number;
  description_count: number;
};
type Context = { match: Match; control: Control; at: Date };
type Receipt = {
  payload_hash: string;
  sequence: number;
  received_at: Date;
  expires_at: Date;
};
type Recording = {
  room_id: string;
  request_id: string;
  requester_id: string;
  kind: "audio" | "video";
  base_revision: number;
  revision: number;
  state: RoomRecordingGrant["state"];
  participants: RoomRecordingGrant["participants"];
  expires_at: Date;
  decision_base_revision: number | null;
  decision_allowed: boolean | null;
  start_base_revision: number | null;
};
function rejectRoomMedia(code: string, status = 409): never {
  return failAppError(status, code, "Room media is unavailable.");
}
function uuid(value: string) {
  if (typeof value !== "string" || !UUID_RE.test(value))
    return rejectRoomMedia("INVALID_INPUT", 400);
  return value.toLowerCase();
}
function canonical(signal: MediaSignal): MediaSignal {
  const identity = {
    requestId: signal.requestId.toLowerCase(),
    toSessionEpoch: signal.toSessionEpoch.toLowerCase(),
  };
  return signal.kind === "candidate"
    ? {
        ...identity,
        kind: "candidate",
        data: {
          candidate: signal.data.candidate,
          sdpMid: signal.data.sdpMid ?? null,
          sdpMLineIndex: signal.data.sdpMLineIndex ?? null,
          usernameFragment: signal.data.usernameFragment ?? null,
        },
      }
    : {
        ...identity,
        kind: signal.kind,
        data: { type: signal.kind, sdp: signal.data.sdp },
      };
}

export async function createCommunityRoomMediaStore(db: Database) {
  await db.migrate(
    "community-media-room-001",
    `
    CREATE TABLE community_room_media(room_id UUID PRIMARY KEY REFERENCES matches(id),consent_revision INTEGER NOT NULL DEFAULT 1 CHECK(consent_revision>0),signal_sequence INTEGER NOT NULL DEFAULT 0 CHECK(signal_sequence>=0));
    CREATE TABLE community_room_media_epochs(room_id UUID NOT NULL REFERENCES community_room_media(room_id),user_id UUID NOT NULL,session_epoch UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL,PRIMARY KEY(room_id,user_id,session_epoch));
    CREATE TABLE community_room_media_sessions(room_id UUID NOT NULL,user_id UUID NOT NULL,session_epoch UUID NOT NULL,auth_session_id UUID NOT NULL,lease_until TIMESTAMPTZ NOT NULL,closed BOOLEAN NOT NULL DEFAULT false,epochs_used INTEGER NOT NULL CHECK(epochs_used BETWEEN 1 AND 16),signal_count INTEGER NOT NULL DEFAULT 0 CHECK(signal_count BETWEEN 0 AND 128),description_count INTEGER NOT NULL DEFAULT 0 CHECK(description_count BETWEEN 0 AND 8),PRIMARY KEY(room_id,user_id),FOREIGN KEY(room_id,user_id,session_epoch) REFERENCES community_room_media_epochs(room_id,user_id,session_epoch));
    CREATE TABLE community_room_media_signals(room_id UUID NOT NULL REFERENCES community_room_media(room_id),sequence INTEGER NOT NULL,sender_id UUID NOT NULL,sender_epoch UUID NOT NULL,recipient_id UUID NOT NULL,recipient_epoch UUID NOT NULL,signal JSONB NOT NULL CHECK(jsonb_typeof(signal)='object'),created_at TIMESTAMPTZ NOT NULL,expires_at TIMESTAMPTZ NOT NULL,PRIMARY KEY(room_id,sequence));
    CREATE INDEX community_room_media_signal_read ON community_room_media_signals(room_id,recipient_id,recipient_epoch,sequence);
    CREATE INDEX community_room_media_signal_expiry ON community_room_media_signals(room_id,expires_at,sequence);
    CREATE TABLE community_room_media_signal_receipts(room_id UUID NOT NULL,sender_id UUID NOT NULL,sender_epoch UUID NOT NULL,request_id UUID NOT NULL,payload_hash TEXT NOT NULL CHECK(length(payload_hash)=64),sequence INTEGER NOT NULL,received_at TIMESTAMPTZ NOT NULL,expires_at TIMESTAMPTZ NOT NULL,PRIMARY KEY(room_id,sender_id,sender_epoch,request_id),FOREIGN KEY(room_id,sender_id,sender_epoch) REFERENCES community_room_media_epochs(room_id,user_id,session_epoch));
  `,
  );
  await db.migrate(
    "community-media-recording-001",
    `
    CREATE TABLE community_room_recording_requests(room_id UUID NOT NULL REFERENCES community_room_media(room_id),request_id UUID NOT NULL,requester_id UUID NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('audio','video')),base_revision INTEGER NOT NULL CHECK(base_revision>0),revision INTEGER NOT NULL CHECK(revision>0),state TEXT NOT NULL CHECK(state IN ('requested','approved','recording','denied','stopped')),participants JSONB NOT NULL CHECK(jsonb_typeof(participants)='array' AND jsonb_array_length(participants)=2),expires_at TIMESTAMPTZ NOT NULL,created_at TIMESTAMPTZ NOT NULL,decision_base_revision INTEGER,decision_allowed BOOLEAN,start_base_revision INTEGER,PRIMARY KEY(room_id,request_id));
    CREATE INDEX community_room_recording_latest ON community_room_recording_requests(room_id,revision DESC);
    CREATE INDEX community_room_recording_requester ON community_room_recording_requests(room_id,requester_id);
  `,
  );
  await db.migrate(
    "community-media-perf-001",
    `
    CREATE INDEX IF NOT EXISTS community_room_media_signals_expires_idx ON community_room_media_signals(expires_at);
    CREATE INDEX IF NOT EXISTS community_room_media_receipts_expires_idx ON community_room_media_signal_receipts(expires_at);
    `,
  );
  async function locked<T>(
    p: Principal,
    roomId: string,
    work: (tx: SqlClient, context: Context) => Promise<T>,
  ) {
    const room = uuid(roomId),
      owner = uuid(p.userId);
    uuid(p.sessionId);
    return db.transaction(async (tx) => {
      const match = (
        await tx.query<Match>(
          "SELECT id,user_a,user_b,state,deadline FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2) FOR SHARE",
          [room, owner],
        )
      ).rows[0];
      if (!match) return rejectRoomMedia("ROOM_NOT_FOUND", 404);
      if (match.state === "offered") return rejectRoomMedia("MEDIA_ROOM_NOT_ACTIVE");
      if (match.state !== "active") return rejectRoomMedia("MEDIA_ROOM_CLOSED");
      await tx.query(
        "INSERT INTO community_room_media(room_id) VALUES($1) ON CONFLICT DO NOTHING",
        [room],
      );
      const control = (
        await tx.query<Control>(
          "SELECT consent_revision,signal_sequence FROM community_room_media WHERE room_id=$1 FOR UPDATE",
          [room],
        )
      ).rows[0]!;
      const at = (
        await tx.query<{ at: Date }>("SELECT clock_timestamp() AS at")
      ).rows[0]!.at;
      if (+match.deadline <= +at) return rejectRoomMedia("MEDIA_ROOM_CLOSED");
      if (
        (
          await tx.query(
            "SELECT 1 FROM restrictions WHERE user_id=ANY($1::uuid[]) AND until_at>$2 LIMIT 1",
            [[match.user_a, match.user_b], at],
          )
        ).rows.length
      )
        return rejectRoomMedia("COMMUNITY_RESTRICTED", 403);
      if (
        (
          await tx.query(
            "SELECT 1 FROM blocks WHERE (user_id=$1 AND target_id=$2) OR (user_id=$2 AND target_id=$1)",
            [match.user_a, match.user_b],
          )
        ).rows.length
      )
        return rejectRoomMedia("PARTNER_BLOCKED");
      await tx.query(
        "DELETE FROM community_room_media_signals WHERE room_id=$1 AND sequence IN (SELECT sequence FROM community_room_media_signals WHERE room_id=$1 AND expires_at<=$2 ORDER BY sequence LIMIT 32)",
        [room, at],
      );
      return work(tx, { match, control, at });
    });
  }
  async function readOnlyContext<T>(
    p: Principal,
    roomId: string,
    work: (client: SqlClient, context: Context) => Promise<T>,
  ) {
    const room = uuid(roomId),
      owner = uuid(p.userId);
    uuid(p.sessionId);
    const [matchRow, controlRow, atRow] = await Promise.all([
      db.query<Match>(
        "SELECT id,user_a,user_b,state,deadline FROM matches WHERE id=$1 AND (user_a=$2 OR user_b=$2)",
        [room, owner],
      ),
      db.query<Control>(
        "SELECT consent_revision,signal_sequence FROM community_room_media WHERE room_id=$1",
        [room],
      ),
      db.query<{ at: Date }>("SELECT clock_timestamp() AS at"),
    ]);
    const match = matchRow.rows[0];
    if (!match) return rejectRoomMedia("ROOM_NOT_FOUND", 404);
    if (match.state === "offered") return rejectRoomMedia("MEDIA_ROOM_NOT_ACTIVE");
    if (match.state !== "active") return rejectRoomMedia("MEDIA_ROOM_CLOSED");
    const at = atRow.rows[0]!.at;
    if (+match.deadline <= +at) return rejectRoomMedia("MEDIA_ROOM_CLOSED");
    const [restricted, blocked] = await Promise.all([
      db.query(
        "SELECT 1 FROM restrictions WHERE user_id=ANY($1::uuid[]) AND until_at>$2 LIMIT 1",
        [[match.user_a, match.user_b], at],
      ),
      db.query(
        "SELECT 1 FROM blocks WHERE (user_id=$1 AND target_id=$2) OR (user_id=$2 AND target_id=$1) LIMIT 1",
        [match.user_a, match.user_b],
      ),
    ]);
    if (restricted.rows.length) return rejectRoomMedia("COMMUNITY_RESTRICTED", 403);
    if (blocked.rows.length) return rejectRoomMedia("PARTNER_BLOCKED");
    const control = controlRow.rows[0] ?? { consent_revision: 0, signal_sequence: 0 };
    return work(db, { match, control, at });
  }
  const session = async (tx: SqlClient, roomId: string, ownerId: string) =>
    (
      await tx.query<Session>(
        "SELECT room_id,user_id,session_epoch,auth_session_id,lease_until,closed,epochs_used,signal_count,description_count FROM community_room_media_sessions WHERE room_id=$1 AND user_id=$2",
        [roomId, ownerId],
      )
    ).rows[0];
  const active = (row: Session | undefined, at: Date) =>
    !!row && !row.closed && +row.lease_until > +at;
  async function owned(
    tx: SqlClient,
    p: Principal,
    context: Context,
    epoch: string,
  ) {
    const row = await session(tx, context.match.id, uuid(p.userId));
    if (
      !row ||
      !active(row, context.at) ||
      row.session_epoch !== uuid(epoch) ||
      row.auth_session_id !== uuid(p.sessionId)
    )
      return rejectRoomMedia("MEDIA_SESSION_ENDED");
    return row;
  }
  const peerId = (context: Context, p: Principal) =>
    context.match.user_a === uuid(p.userId)
      ? context.match.user_b
      : context.match.user_a;
  async function advanceRevision(tx: SqlClient, context: Context) {
    context.control.consent_revision = (
      await tx.query<{ consent_revision: number }>(
        "UPDATE community_room_media SET consent_revision=consent_revision+1 WHERE room_id=$1 RETURNING consent_revision",
        [context.match.id],
      )
    ).rows[0]!.consent_revision;
    return context.control.consent_revision;
  }
  async function invalidate(tx: SqlClient, context: Context) {
    await tx.query(
      "UPDATE community_room_recording_requests SET state='stopped' WHERE room_id=$1 AND state IN ('requested','approved','recording')",
      [context.match.id],
    );
    await advanceRevision(tx, context);
  }
  async function recordingRow(
    tx: SqlClient,
    context: Context,
    requestId?: string,
  ) {
    return (
      await tx.query<Recording>(
        `SELECT room_id,request_id,requester_id,kind,base_revision,revision,state,participants,expires_at,decision_base_revision,decision_allowed,start_base_revision FROM community_room_recording_requests WHERE room_id=$1 ${requestId ? "AND request_id=$2" : ""} ORDER BY revision DESC LIMIT 1`,
        requestId ? [context.match.id, uuid(requestId)] : [context.match.id],
      )
    ).rows[0];
  }
  async function recordingView(
    tx: SqlClient,
    context: Context,
    row: Recording,
  ): Promise<RoomRecordingGrant> {
    let state = row.state;
    if (["requested", "approved", "recording"].includes(state)) {
      const roomSessions = (
        await tx.query<Session>(
          "SELECT room_id,user_id,session_epoch,auth_session_id,lease_until,closed,epochs_used,signal_count,description_count FROM community_room_media_sessions WHERE room_id=$1",
          [context.match.id],
        )
      ).rows;
      const byUser = new Map(roomSessions.map((s) => [s.user_id, s]));
      if (
        row.revision !== context.control.consent_revision ||
        +row.expires_at <= +context.at ||
        row.participants.some((peer) => {
          const current = byUser.get(peer.userId);
          return !active(current, context.at) || current!.session_epoch !== peer.sessionEpoch;
        })
      )
        state = "stopped";
    }
    return {
      roomId: row.room_id,
      requestId: row.request_id,
      requesterId: row.requester_id,
      kind: row.kind,
      revision: row.revision,
      state,
      participants: row.participants,
      expiresAt: row.expires_at.toISOString(),
    };
  }
  function revision(value: number) {
    if (!Number.isSafeInteger(value) || value < 1 || value >= 2147483647)
      return rejectRoomMedia("MEDIA_CONSENT_CHANGED");
  }
  async function recordingFor(
    tx: SqlClient,
    p: Principal,
    context: Context,
    epoch: string,
    requestId: string,
  ) {
    const own = await owned(tx, p, context, epoch);
    const row = await recordingRow(tx, context, requestId);
    if (!row) return rejectRoomMedia("MEDIA_RECORDING_NOT_FOUND", 404);
    if (
      !row.participants.some(
        (peer) =>
          peer.userId === own.user_id &&
          peer.sessionEpoch === own.session_epoch,
      )
    )
      return rejectRoomMedia("MEDIA_CONSENT_ENDED");
    return row;
  }
  async function view(
    tx: SqlClient,
    p: Principal,
    context: Context,
    own: Session,
  ) {
    const otherId = peerId(context, p),
      peer = await session(tx, context.match.id, otherId);
    const currentPeer =
      peer && active(peer, context.at)
        ? {
            userId: peer.user_id,
            sessionEpoch: peer.session_epoch,
            leaseUntil: peer.lease_until.toISOString(),
          }
        : null;
    const latest = await recordingRow(tx, context);
    return {
      roomId: context.match.id,
      ownerId: own.user_id,
      state: context.match.state,
      sessionEpoch: own.session_epoch,
      leaseUntil: own.lease_until.toISOString(),
      serverTime: context.at.toISOString(),
      consentRevision: context.control.consent_revision,
      polite: own.user_id.localeCompare(otherId) > 0,
      peer: currentPeer,
      participants: [
        { userId: own.user_id, sessionEpoch: own.session_epoch },
        ...(currentPeer
          ? [
              {
                userId: currentPeer.userId,
                sessionEpoch: currentPeer.sessionEpoch,
              },
            ]
          : []),
      ],
      recording: latest ? await recordingView(tx, context, latest) : null,
    };
  }
  const receiptView = (receipt: Receipt) => ({
    sequence: receipt.sequence,
    receivedAt: receipt.received_at.toISOString(),
    expiresAt: receipt.expires_at.toISOString(),
  });
  return {
    async requestRecording(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      input: {
        requestId: string;
        kind: "audio" | "video";
        expectedRevision: number;
      },
    ) {
      const requestId = uuid(input.requestId);
      revision(input.expectedRevision);
      if (input.kind !== "audio" && input.kind !== "video")
        return rejectRoomMedia("INVALID_INPUT", 400);
      return locked(p, roomId, async (tx, context) => {
        const own = await owned(tx, p, context, sessionEpoch),
          peer = await session(tx, context.match.id, peerId(context, p));
        if (!peer || !active(peer, context.at))
          return rejectRoomMedia("MEDIA_PEER_CHANGED");
        const participants = [
          {
            userId: own.user_id,
            sessionEpoch: own.session_epoch,
            allowed: true,
          },
          {
            userId: peer.user_id,
            sessionEpoch: peer.session_epoch,
            allowed: false,
          },
        ];
        const prior = await recordingRow(tx, context, requestId);
        if (prior) {
          if (
            prior.requester_id !== own.user_id ||
            prior.kind !== input.kind ||
            prior.base_revision !== input.expectedRevision ||
            !participants.every((p) =>
              prior.participants.some(
                (old) =>
                  old.userId === p.userId &&
                  old.sessionEpoch === p.sessionEpoch,
              ),
            )
          )
            return rejectRoomMedia("IDEMPOTENCY_CONFLICT");
          return recordingView(tx, context, prior);
        }
        if (input.expectedRevision !== context.control.consent_revision)
          return rejectRoomMedia("MEDIA_CONSENT_CHANGED");
        const latest = await recordingRow(tx, context);
        if (
          latest &&
          ["requested", "approved", "recording"].includes(
            (await recordingView(tx, context, latest)).state,
          )
        )
          return rejectRoomMedia("MEDIA_RECORDING_BUSY");
        const count = Number(
          (
            await tx.query<{ count: string }>(
              "SELECT count(*)::text count FROM community_room_recording_requests WHERE room_id=$1 AND requester_id=$2",
              [context.match.id, p.userId],
            )
          ).rows[0]!.count,
        );
        if (count >= MEDIA_LIMITS.recordingRequestsPerAccount)
          return rejectRoomMedia("MEDIA_RECORDING_LIMIT", 429);
        await tx.query(
          "UPDATE community_room_recording_requests SET state='stopped' WHERE room_id=$1 AND state IN ('requested','approved','recording')",
          [context.match.id],
        );
        const current = await advanceRevision(tx, context);
        const row = (
          await tx.query<Recording>(
            "INSERT INTO community_room_recording_requests(room_id,request_id,requester_id,kind,base_revision,revision,state,participants,expires_at,created_at) VALUES($1,$2,$3,$4,$5,$6,'requested',$7,$8,$9) RETURNING *",
            [
              context.match.id,
              requestId,
              p.userId,
              input.kind,
              input.expectedRevision,
              current,
              JSON.stringify(participants),
              new Date(
                Math.min(
                  +context.match.deadline,
                  +context.at + MEDIA_LIMITS.recordingRequestSeconds * 1000,
                ),
              ),
              context.at,
            ],
          )
        ).rows[0]!;
        return recordingView(tx, context, row);
      });
    },
    async decideRecording(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      input: { requestId: string; expectedRevision: number; allow: boolean },
    ) {
      uuid(input.requestId);
      revision(input.expectedRevision);
      if (typeof input.allow !== "boolean") return rejectRoomMedia("INVALID_INPUT", 400);
      return locked(p, roomId, async (tx, context) => {
        const row = await recordingFor(
          tx,
          p,
          context,
          sessionEpoch,
          input.requestId,
        );
        if (row.requester_id === uuid(p.userId))
          return rejectRoomMedia("MEDIA_RECORDING_NOT_PEER", 403);
        if (row.decision_base_revision !== null) {
          if (
            row.decision_base_revision !== input.expectedRevision ||
            row.decision_allowed !== input.allow
          )
            return rejectRoomMedia("IDEMPOTENCY_CONFLICT");
          return recordingView(tx, context, row);
        }
        if (
          (await recordingView(tx, context, row)).state === "stopped" ||
          row.state === "denied"
        )
          return rejectRoomMedia("MEDIA_CONSENT_ENDED");
        if (
          row.state !== "requested" ||
          row.revision !== input.expectedRevision ||
          input.expectedRevision !== context.control.consent_revision
        )
          return rejectRoomMedia("MEDIA_CONSENT_CHANGED");
        const participants = row.participants.map((peer) => ({
          ...peer,
          allowed: peer.userId === uuid(p.userId) ? input.allow : peer.allowed,
        }));
        const current = await advanceRevision(tx, context);
        const updated = (
          await tx.query<Recording>(
            "UPDATE community_room_recording_requests SET state=$3,revision=$4,participants=$5,decision_base_revision=$6,decision_allowed=$7 WHERE room_id=$1 AND request_id=$2 RETURNING *",
            [
              context.match.id,
              row.request_id,
              input.allow ? "approved" : "denied",
              current,
              JSON.stringify(participants),
              input.expectedRevision,
              input.allow,
            ],
          )
        ).rows[0]!;
        return recordingView(tx, context, updated);
      });
    },
    async startRecording(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      input: { requestId: string; expectedRevision: number },
    ) {
      uuid(input.requestId);
      revision(input.expectedRevision);
      return locked(p, roomId, async (tx, context) => {
        const row = await recordingFor(
          tx,
          p,
          context,
          sessionEpoch,
          input.requestId,
        );
        if (row.requester_id !== uuid(p.userId))
          return rejectRoomMedia("MEDIA_RECORDING_NOT_REQUESTER", 403);
        const grant = await recordingView(tx, context, row);
        if (grant.state === "stopped" || grant.state === "denied")
          return rejectRoomMedia("MEDIA_CONSENT_ENDED");
        if (grant.state === "requested") return rejectRoomMedia("MEDIA_CONSENT_PENDING");
        if (
          !recordingGrantIsCurrent(
            grant,
            await view(
              tx,
              p,
              context,
              await owned(tx, p, context, sessionEpoch),
            ),
          )
        )
          return rejectRoomMedia("MEDIA_CONSENT_ENDED");
        if (row.start_base_revision !== null) {
          if (row.start_base_revision !== input.expectedRevision)
            return rejectRoomMedia("IDEMPOTENCY_CONFLICT");
          return grant;
        }
        if (
          row.revision !== input.expectedRevision ||
          input.expectedRevision !== context.control.consent_revision
        )
          return rejectRoomMedia("MEDIA_CONSENT_CHANGED");
        const current = await advanceRevision(tx, context);
        const updated = (
          await tx.query<Recording>(
            "UPDATE community_room_recording_requests SET state='recording',revision=$3,start_base_revision=$4,expires_at=$5 WHERE room_id=$1 AND request_id=$2 RETURNING *",
            [
              context.match.id,
              row.request_id,
              current,
              input.expectedRevision,
              new Date(
                Math.min(
                  +context.match.deadline,
                  +context.at + MEDIA_LIMITS.recordingSeconds * 1000,
                ),
              ),
            ],
          )
        ).rows[0]!;
        return recordingView(tx, context, updated);
      });
    },
    async stopRecording(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      input: { requestId: string },
    ) {
      uuid(input.requestId);
      return locked(p, roomId, async (tx, context) => {
        const row = await recordingFor(
          tx,
          p,
          context,
          sessionEpoch,
          input.requestId,
        );
        if (row.state === "stopped" || row.state === "denied")
          return recordingView(tx, context, row);
        const current = await advanceRevision(tx, context);
        const updated = (
          await tx.query<Recording>(
            "UPDATE community_room_recording_requests SET state='stopped',revision=$3 WHERE room_id=$1 AND request_id=$2 RETURNING *",
            [context.match.id, row.request_id, current],
          )
        ).rows[0]!;
        return recordingView(tx, context, updated);
      });
    },
    async claim(p: Principal, roomId: string, sessionEpoch: string) {
      const epoch = uuid(sessionEpoch);
      return locked(p, roomId, async (tx, context) => {
        const own = await session(tx, context.match.id, uuid(p.userId));
        const until = new Date(
          Math.min(
            +context.match.deadline,
            +context.at + MEDIA_LIMITS.leaseSeconds * 1000,
          ),
        );
        if (own?.session_epoch === epoch) {
          if (!active(own, context.at)) return rejectRoomMedia("MEDIA_SESSION_ENDED");
          if (own.auth_session_id !== uuid(p.sessionId))
            return rejectRoomMedia("MEDIA_WRITER_BUSY");
          const renewed = (
            await tx.query<Session>(
              "UPDATE community_room_media_sessions SET lease_until=$3 WHERE room_id=$1 AND user_id=$2 RETURNING *",
              [context.match.id, p.userId, until],
            )
          ).rows[0]!;
          return view(tx, p, context, renewed);
        }
        if (
          (
            await tx.query(
              "SELECT 1 FROM community_room_media_epochs WHERE room_id=$1 AND user_id=$2 AND session_epoch=$3",
              [context.match.id, p.userId, epoch],
            )
          ).rows.length
        )
          return rejectRoomMedia("MEDIA_SESSION_ENDED");
        if (active(own, context.at)) return rejectRoomMedia("MEDIA_WRITER_BUSY");
        if (own && own.epochs_used >= 16)
          return rejectRoomMedia("MEDIA_SESSION_LIMIT", 429);
        await tx.query(
          "INSERT INTO community_room_media_epochs(room_id,user_id,session_epoch,created_at) VALUES($1,$2,$3,$4)",
          [context.match.id, p.userId, epoch, context.at],
        );
        const current = (
          await tx.query<Session>(
            `INSERT INTO community_room_media_sessions(room_id,user_id,session_epoch,auth_session_id,lease_until,epochs_used) VALUES($1,$2,$3,$4,$5,1)
          ON CONFLICT(room_id,user_id) DO UPDATE SET session_epoch=EXCLUDED.session_epoch,auth_session_id=EXCLUDED.auth_session_id,lease_until=EXCLUDED.lease_until,closed=false,epochs_used=community_room_media_sessions.epochs_used+1,signal_count=0,description_count=0 RETURNING *`,
            [context.match.id, p.userId, epoch, p.sessionId, until],
          )
        ).rows[0]!;
        await invalidate(tx, context);
        return view(tx, p, context, current);
      });
    },
    async state(p: Principal, roomId: string, sessionEpoch: string) {
      return readOnlyContext(p, roomId, async (client, context) =>
        view(client, p, context, await owned(client, p, context, sessionEpoch)),
      );
    },
    async closeSession(p: Principal, roomId: string, sessionEpoch: string) {
      const epoch = uuid(sessionEpoch);
      return locked(p, roomId, async (tx, context) => {
        const own = await session(tx, context.match.id, uuid(p.userId));
        if (
          !own ||
          own.session_epoch !== epoch ||
          own.auth_session_id !== uuid(p.sessionId)
        )
          return rejectRoomMedia("MEDIA_SESSION_ENDED");
        if (!own.closed) {
          await tx.query(
            "UPDATE community_room_media_sessions SET closed=true,lease_until=LEAST(lease_until,$3) WHERE room_id=$1 AND user_id=$2",
            [context.match.id, p.userId, context.at],
          );
          await invalidate(tx, context);
        }
        return { closed: true };
      });
    },
    async signal(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      input: unknown,
    ) {
      if (!validMediaSignal(input)) return rejectRoomMedia("INVALID_INPUT", 400);
      const signal = canonical(input);
      const digest = createHash("sha256")
        .update(JSON.stringify([uuid(sessionEpoch), signal]))
        .digest("hex");
      return locked(p, roomId, async (tx, context) => {
        const own = await owned(tx, p, context, sessionEpoch);
        const otherId = peerId(context, p),
          peer = await session(tx, context.match.id, otherId);
        if (
          !peer ||
          !active(peer, context.at) ||
          peer.session_epoch !== signal.toSessionEpoch
        )
          return rejectRoomMedia("MEDIA_PEER_CHANGED");
        const prior = (
          await tx.query<Receipt>(
            "SELECT payload_hash,sequence,received_at,expires_at FROM community_room_media_signal_receipts WHERE room_id=$1 AND sender_id=$2 AND sender_epoch=$3 AND request_id=$4",
            [context.match.id, p.userId, own.session_epoch, signal.requestId],
          )
        ).rows[0];
        if (prior) {
          if (prior.payload_hash !== digest)
            return rejectRoomMedia("IDEMPOTENCY_CONFLICT");
          return receiptView(prior);
        }
        if (
          own.signal_count >= MEDIA_LIMITS.signalsPerEpoch ||
          (signal.kind !== "candidate" &&
            own.description_count >= MEDIA_LIMITS.descriptionsPerEpoch)
        )
          return rejectRoomMedia("MEDIA_SIGNAL_LIMIT", 429);
        const sequence = (
          await tx.query<{ signal_sequence: number }>(
            "UPDATE community_room_media SET signal_sequence=signal_sequence+1 WHERE room_id=$1 RETURNING signal_sequence",
            [context.match.id],
          )
        ).rows[0]!.signal_sequence;
        const expiresAt = new Date(
          Math.min(
            +context.match.deadline,
            +context.at + MEDIA_LIMITS.signalSeconds * 1000,
          ),
        );
        await tx.query(
          "INSERT INTO community_room_media_signals(room_id,sequence,sender_id,sender_epoch,recipient_id,recipient_epoch,signal,created_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [
            context.match.id,
            sequence,
            p.userId,
            own.session_epoch,
            otherId,
            peer.session_epoch,
            JSON.stringify(signal),
            context.at,
            expiresAt,
          ],
        );
        await tx.query(
          "INSERT INTO community_room_media_signal_receipts(room_id,sender_id,sender_epoch,request_id,payload_hash,sequence,received_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
          [
            context.match.id,
            p.userId,
            own.session_epoch,
            signal.requestId,
            digest,
            sequence,
            context.at,
            expiresAt,
          ],
        );
        await tx.query(
          "UPDATE community_room_media_sessions SET signal_count=signal_count+1,description_count=description_count+$3 WHERE room_id=$1 AND user_id=$2",
          [context.match.id, p.userId, signal.kind === "candidate" ? 0 : 1],
        );
        return receiptView({
          sequence,
          received_at: context.at,
          expires_at: expiresAt,
          payload_hash: digest,
        });
      });
    },
    async signals(
      p: Principal,
      roomId: string,
      sessionEpoch: string,
      after: number,
    ) {
      if (!Number.isSafeInteger(after) || after < 0 || after > 1000000)
        return rejectRoomMedia("INVALID_INPUT", 400);
      return readOnlyContext(p, roomId, async (client, context) => {
        const own = await owned(client, p, context, sessionEpoch);
        if (after > context.control.signal_sequence)
          return rejectRoomMedia("INVALID_INPUT", 400);
        const peer = await session(client, context.match.id, peerId(context, p));
        const rows =
          peer && active(peer, context.at)
            ? (
                await client.query<{
                  sequence: number;
                  sender_epoch: string;
                  signal: MediaSignal;
                  created_at: Date;
                }>(
                  `SELECT sequence,sender_epoch,signal,created_at FROM community_room_media_signals WHERE room_id=$1 AND recipient_id=$2 AND recipient_epoch=$3 AND sender_epoch=$4 AND sequence>$5 AND expires_at>$6 ORDER BY sequence LIMIT ${MEDIA_LIMITS.signalPage}`,
                  [
                    context.match.id,
                    p.userId,
                    own.session_epoch,
                    peer.session_epoch,
                    after,
                    context.at,
                  ],
                )
              ).rows
            : [];
        return {
          items: rows.map((row) => ({
            sequence: row.sequence,
            fromSessionEpoch: row.sender_epoch,
            signal: row.signal,
            createdAt: row.created_at.toISOString(),
          })),
          nextCursor: rows.at(-1)?.sequence ?? after,
          serverTime: context.at.toISOString(),
        };
      });
    },
  };
}
