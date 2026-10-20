export interface MediaPreferences {
  sendCamera: boolean;
  receiveCamera: boolean;
  microphone: boolean;
  recordingRequested: boolean;
}
export const DEFAULT_MEDIA_PREFERENCES: Readonly<MediaPreferences> =
  Object.freeze({
    sendCamera: false,
    receiveCamera: false,
    microphone: false,
    recordingRequested: false,
  });
export const MEDIA_LIMITS = {
  sdpBytes: 64 * 1024,
  candidateBytes: 2048,
  signalsPerEpoch: 128,
  descriptionsPerEpoch: 8,
  signalPage: 32,
  signalSeconds: 120,
  leaseSeconds: 15,
  heartbeatSeconds: 5,
  devicesPerDay: 8,
  recordingSeconds: 120,
  recordingBytes: 32 * 1024 * 1024,
  recordingRequestSeconds: 30,
  recordingRequestsPerAccount: 8,
  recordingControlBytes: 512,
  recordingControlsPerConnection: 32,
} as const;

export type MediaSignal = {
  requestId: string;
  toSessionEpoch: string;
} & (
  | {
      kind: "offer" | "answer";
      data: { type: "offer" | "answer"; sdp: string };
    }
  | {
      kind: "candidate";
      data: {
        candidate: string;
        sdpMid?: string | null;
        sdpMLineIndex?: number | null;
        usernameFragment?: string | null;
      };
    }
);
export interface RoomRecordingGrant {
  roomId: string;
  requestId: string;
  requesterId: string;
  kind: "audio" | "video";
  revision: number;
  state: "requested" | "approved" | "recording" | "denied" | "stopped";
  participants: { userId: string; sessionEpoch: string; allowed: boolean }[];
  expiresAt: string;
}
export interface CurrentRoomMedia {
  roomId: string;
  ownerId: string;
  state: string;
  consentRevision: number;
  participants: { userId: string; sessionEpoch: string }[];
  serverTime: string;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const keys = (value: Record<string, unknown>, allowed: string[]) =>
  Object.keys(value).every((key) => allowed.includes(key));
const identifier = (value: unknown): value is string =>
  typeof value === "string" && uuid.test(value);
const bytes = (value: string) => new TextEncoder().encode(value).length;

export function recordingRevokeMessage(
  requestId: string,
  fromSessionEpoch: string,
  toSessionEpoch: string,
): string | null {
  if (![requestId, fromSessionEpoch, toSessionEpoch].every(identifier))
    return null;
  return JSON.stringify({
    type: "recording-revoke",
    requestId: requestId.toLowerCase(),
    fromSessionEpoch: fromSessionEpoch.toLowerCase(),
    toSessionEpoch: toSessionEpoch.toLowerCase(),
  });
}
export function parseRecordingRevoke(
  value: unknown,
  ownEpoch: string,
  peerEpoch: string,
): string | null {
  if (
    typeof value !== "string" ||
    value.length > MEDIA_LIMITS.recordingControlBytes ||
    bytes(value) > MEDIA_LIMITS.recordingControlBytes
  )
    return null;
  try {
    const message: unknown = JSON.parse(value);
    if (
      !record(message) ||
      !keys(message, [
        "type",
        "requestId",
        "fromSessionEpoch",
        "toSessionEpoch",
      ]) ||
      message.type !== "recording-revoke" ||
      !identifier(message.requestId) ||
      !identifier(message.fromSessionEpoch) ||
      !identifier(message.toSessionEpoch) ||
      message.fromSessionEpoch.toLowerCase() !== peerEpoch.toLowerCase() ||
      message.toSessionEpoch.toLowerCase() !== ownEpoch.toLowerCase()
    )
      return null;
    return message.requestId.toLowerCase();
  } catch {
    return null;
  }
}

export function validMediaPreferences(
  value: unknown,
): value is MediaPreferences {
  return (
    record(value) &&
    Object.keys(value).length === 4 &&
    keys(value, Object.keys(DEFAULT_MEDIA_PREFERENCES)) &&
    Object.keys(DEFAULT_MEDIA_PREFERENCES).every(
      (key) => typeof value[key] === "boolean",
    )
  );
}

export function validMediaSignal(value: unknown): value is MediaSignal {
  if (
    !record(value) ||
    !keys(value, ["requestId", "toSessionEpoch", "kind", "data"]) ||
    !identifier(value.requestId) ||
    !identifier(value.toSessionEpoch) ||
    !record(value.data)
  )
    return false;
  const data = value.data;
  if (value.kind === "offer" || value.kind === "answer")
    return (
      keys(data, ["type", "sdp"]) &&
      data.type === value.kind &&
      typeof data.sdp === "string" &&
      data.sdp.startsWith("v=0") &&
      bytes(data.sdp) <= MEDIA_LIMITS.sdpBytes
    );
  return (
    value.kind === "candidate" &&
    keys(data, ["candidate", "sdpMid", "sdpMLineIndex", "usernameFragment"]) &&
    typeof data.candidate === "string" &&
    bytes(data.candidate) <= MEDIA_LIMITS.candidateBytes &&
    (data.sdpMid == null ||
      (typeof data.sdpMid === "string" && data.sdpMid.length <= 64)) &&
    (data.sdpMLineIndex == null ||
      (Number.isInteger(data.sdpMLineIndex) &&
        Number(data.sdpMLineIndex) >= 0 &&
        Number(data.sdpMLineIndex) <= 32)) &&
    (data.usernameFragment == null ||
      (typeof data.usernameFragment === "string" &&
        data.usernameFragment.length <= 256))
  );
}

export function recordingGrantIsCurrent(
  grant: unknown,
  current: unknown,
): grant is RoomRecordingGrant {
  if (
    !record(grant) ||
    !record(current) ||
    !keys(grant, [
      "roomId",
      "requestId",
      "requesterId",
      "kind",
      "revision",
      "state",
      "participants",
      "expiresAt",
    ]) ||
    !identifier(grant.roomId) ||
    !identifier(grant.requestId) ||
    !identifier(grant.requesterId) ||
    (grant.kind !== "audio" && grant.kind !== "video") ||
    (grant.state !== "approved" && grant.state !== "recording") ||
    !Number.isSafeInteger(grant.revision) ||
    Number(grant.revision) < 1 ||
    grant.revision !== current.consentRevision ||
    current.roomId !== grant.roomId ||
    current.ownerId !== grant.requesterId ||
    current.state !== "active" ||
    typeof current.serverTime !== "string" ||
    typeof grant.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(current.serverTime)) ||
    !Number.isFinite(Date.parse(grant.expiresAt)) ||
    Date.parse(grant.expiresAt) <= Date.parse(current.serverTime) ||
    !Array.isArray(grant.participants) ||
    grant.participants.length !== 2 ||
    !Array.isArray(current.participants) ||
    current.participants.length !== 2
  )
    return false;
  const peers = current.participants;
  if (
    !peers.every(
      (peer) =>
        record(peer) &&
        identifier(peer.userId) &&
        identifier(peer.sessionEpoch),
    ) ||
    new Set(peers.map((peer) => peer.userId)).size !== 2 ||
    !peers.some((peer) => peer.userId === current.ownerId)
  )
    return false;
  return (
    new Set(
      grant.participants.map((peer) => (record(peer) ? peer.userId : null)),
    ).size === 2 &&
    grant.participants.every(
      (peer) =>
        record(peer) &&
        keys(peer, ["userId", "sessionEpoch", "allowed"]) &&
        peer.allowed === true &&
        peers.some(
          (currentPeer) =>
            currentPeer.userId === peer.userId &&
            currentPeer.sessionEpoch === peer.sessionEpoch,
        ),
    )
  );
}
