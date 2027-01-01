import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  AppError,
  failAppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import {
  UUID_SCHEMA,
  principalOf,
  objectSchema,
} from "../../packages/runtime/http.js";
import type { RedisClient } from "../../packages/runtime/redis.js";
import {
  FairScheduler,
  RedisAccountLease,
  type DistributedAccountLease,
} from "./scheduler.js";
import type { SpeechProvider } from "./local-speech.js";
import type { CaptionTranslator } from "./caption-translation.js";

type Language = "en" | "zh" | "vi";
type RoomAccess = {
  id: string;
  mode: string;
  state: string;
  partnerId: string;
};
type Consent = {
  enabled: boolean;
  epoch: string | null;
  sourceLanguage: Language;
  sequence: number;
};
type Caption = {
  id: string;
  speakerId: string;
  epoch: string;
  sequence: number;
  sourceLanguage: Language;
  text: string;
  createdAt: string;
};
type Room = {
  touched: number;
  consent: Map<string, Consent>;
  captions: Map<string, Caption>;
  translations: Map<string, string>;
};
type CaptionSnapshotData = {
  state: { enabled: boolean; epoch: string | null; sourceLanguage: Language };
  captions: Caption[];
};

export interface RoomCaptionStore {
  checkRate(userId: string, action: string, limit: number): Promise<void> | void;
  closeRoom(roomId: string, participants?: readonly string[]): Promise<void> | void;
  getSnapshot(
    roomId: string,
    userId: string,
    partnerId: string,
  ): Promise<CaptionSnapshotData> | CaptionSnapshotData;
  setConsent(
    roomId: string,
    userId: string,
    partnerId: string,
    input: { enabled: boolean; sourceLanguage: Language; epoch?: string },
  ): Promise<CaptionSnapshotData> | CaptionSnapshotData;
  checkAudioAdmission(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Promise<Consent> | Consent;
  claimAudioSequence(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Promise<Consent> | Consent;
  commitCaption(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
    caption: Caption,
  ): Promise<void> | void;
  findCaptionForTranslation(
    roomId: string,
    userId: string,
    partnerId: string,
    captionId: string,
    targetLanguage: Language,
  ): Promise<{ caption: Caption; cachedText?: string }> | { caption: Caption; cachedText?: string };
  assertLiveConsent(
    roomId: string,
    speakerId: string,
    epoch: string,
  ): Promise<void> | void;
  storeTranslation(
    roomId: string,
    caption: Caption,
    targetLanguage: Language,
    text: string,
  ): Promise<void> | void;
}

const IDLE_TTL_MS = 15 * 60_000;
const CAPTION_TTL_MS = 120_000;
const RATE_TTL_MS = 60_000;
const initialConsent = (): Consent => ({
  enabled: false,
  epoch: null,
  sourceLanguage: "en",
  sequence: 0,
});
const CAPTION_UNAVAILABLE_MESSAGE =
  "Captions are unavailable or the session has changed.";
const rejectCaption: (status: number, code: string) => never = (status, code) =>
  failAppError(status, code, CAPTION_UNAVAILABLE_MESSAGE);

export class MemoryRoomCaptionStore implements RoomCaptionStore {
  private readonly now: () => number;
  private readonly roomLimit: number;
  private readonly rooms = new Map<string, Room>();
  private readonly rates = new Map<string, { at: number; count: number }>();
  private readonly revoked = new Map<string, { until: number; userId: string }>();
  private readonly revokedPerUser = new Map<string, string[]>();
  private lastPruneAt = -Infinity;
  private readonly maxRevokedPerUser = 64;
  private readonly maxRevokedGlobal = 4000;

  constructor(options: { now?: () => number; maxRooms?: number } = {}) {
    this.now = options.now ?? Date.now;
    this.roomLimit = options.maxRooms ?? 1000;
  }

  private dropRevokedKey(key: string, entry?: { userId: string }): void {
    const target = entry ?? this.revoked.get(key);
    if (!target) return;
    this.revoked.delete(key);
    const list = this.revokedPerUser.get(target.userId);
    if (!list) return;
    const filtered = list.filter((item) => item !== key);
    if (filtered.length) this.revokedPerUser.set(target.userId, filtered);
    else this.revokedPerUser.delete(target.userId);
  }

  private addRevoked(userId: string, key: string, until: number): void {
    if (this.revoked.has(key)) {
      this.revoked.delete(key);
      this.revoked.set(key, { until, userId });
      return;
    }
    const userKeys = this.revokedPerUser.get(userId) ?? [];
    while (userKeys.length >= this.maxRevokedPerUser) {
      const oldest = userKeys.shift();
      if (oldest) this.revoked.delete(oldest);
    }
    while (this.revoked.size >= this.maxRevokedGlobal) {
      const oldest = this.revoked.entries().next().value as
        | [string, { until: number; userId: string }]
        | undefined;
      if (!oldest) break;
      this.dropRevokedKey(oldest[0], oldest[1]);
    }
    userKeys.push(key);
    this.revokedPerUser.set(userId, userKeys);
    this.revoked.set(key, { until, userId });
  }

  private prune(force = false): void {
    const at = this.now();
    if (
      !force &&
      at - this.lastPruneAt < 2000 &&
      this.rooms.size < this.roomLimit &&
      this.rates.size < 4000 &&
      this.revoked.size < this.maxRevokedGlobal
    ) {
      return;
    }
    this.lastPruneAt = at;
    for (const [id, room] of this.rooms) {
      if (room.touched + IDLE_TTL_MS <= at) {
        this.rooms.delete(id);
        continue;
      }
      for (const [speaker, caption] of room.captions) {
        if (Date.parse(caption.createdAt) + CAPTION_TTL_MS <= at) {
          room.captions.delete(speaker);
          for (const key of room.translations.keys()) {
            if (key.startsWith(caption.id)) room.translations.delete(key);
          }
        }
      }
    }
    for (const [key, value] of this.rates) {
      if (value.at + RATE_TTL_MS <= at) this.rates.delete(key);
    }
    for (const [key, entry] of this.revoked) {
      if (entry.until <= at) this.dropRevokedKey(key, entry);
    }
  }

  private room(id: string): Room {
    let value = this.rooms.get(id);
    if (!value) {
      if (this.rooms.size >= this.roomLimit) rejectCaption(503, "CAPTIONS_BUSY");
      value = {
        touched: this.now(),
        consent: new Map(),
        captions: new Map(),
        translations: new Map(),
      };
      this.rooms.set(id, value);
    }
    value.touched = this.now();
    return value;
  }

  private snapshotOf(value: Room | undefined, userId: string): CaptionSnapshotData {
    const { enabled, epoch, sourceLanguage } =
      value?.consent.get(userId) ?? initialConsent();
    return {
      state: { enabled, epoch, sourceLanguage },
      captions: [...(value?.captions.values() ?? [])],
    };
  }

  private live(roomId: string, speakerId: string, epoch: string): Consent {
    this.prune();
    const state = this.rooms.get(roomId)?.consent.get(speakerId);
    if (!state?.enabled || state.epoch !== epoch) {
      rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    }
    return state;
  }

  checkRate(userId: string, action: string, limit: number): void {
    this.prune();
    const key = `${userId}:${action}`;
    const prior = this.rates.get(key);
    if (!prior && this.rates.size >= 4000) rejectCaption(503, "CAPTIONS_BUSY");
    const value = prior ?? { at: this.now(), count: 0 };
    if (value.count >= limit) rejectCaption(429, "CAPTIONS_RATE_LIMIT");
    value.count++;
    this.rates.set(key, value);
  }

  closeRoom(roomId: string): void {
    this.prune();
    this.rooms.delete(roomId);
  }

  getSnapshot(roomId: string, userId: string): CaptionSnapshotData {
    this.prune();
    const value = this.rooms.get(roomId);
    if (value) value.touched = this.now();
    return this.snapshotOf(value, userId);
  }

  setConsent(
    roomId: string,
    userId: string,
    _partnerId: string,
    input: { enabled: boolean; sourceLanguage: Language; epoch?: string },
  ): CaptionSnapshotData {
    this.prune();
    const epoch =
      input.epoch ??
      (!input.enabled
        ? this.rooms.get(roomId)?.consent.get(userId)?.epoch
        : undefined) ??
      randomUUID();
    const key = `${roomId}:${userId}:${epoch}`;
    if (input.enabled && this.revoked.has(key)) {
      rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    }
    if (!input.enabled) {
      this.addRevoked(userId, key, this.now() + IDLE_TTL_MS);
      const existing = this.rooms.get(roomId);
      const consent = existing?.consent.get(userId);
      if (consent && (!input.epoch || consent.epoch === epoch)) {
        consent.enabled = false;
        existing!.captions.delete(userId);
        existing!.translations.clear();
      }
      return this.snapshotOf(existing, userId);
    }
    const value = this.room(roomId);
    const prior = value.consent.get(userId);
    if (
      prior?.epoch === epoch &&
      prior.enabled &&
      prior.sourceLanguage === input.sourceLanguage
    ) {
      return this.snapshotOf(value, userId);
    }
    if (prior?.epoch) {
      this.addRevoked(
        userId,
        `${roomId}:${userId}:${prior.epoch}`,
        this.now() + IDLE_TTL_MS,
      );
    }
    value.consent.set(userId, {
      enabled: true,
      sourceLanguage: input.sourceLanguage,
      epoch,
      sequence: 0,
    });
    value.captions.delete(userId);
    value.translations.clear();
    return this.snapshotOf(value, userId);
  }

  checkAudioAdmission(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Consent {
    this.prune();
    if (!this.rooms.has(roomId)) rejectCaption(409, "CAPTION_CONSENT_REQUIRED");
    const consent = this.live(roomId, userId, epoch);
    if (sequence <= consent.sequence) rejectCaption(409, "CAPTION_SEQUENCE");
    return consent;
  }

  claimAudioSequence(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Consent {
    const consent = this.live(roomId, userId, epoch);
    if (sequence <= consent.sequence) rejectCaption(409, "CAPTION_SEQUENCE");
    consent.sequence = sequence;
    return consent;
  }

  commitCaption(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
    caption: Caption,
  ): void {
    const consent = this.live(roomId, userId, epoch);
    if (consent.sequence !== sequence) rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    const value = this.rooms.get(roomId)!;
    const prior = value.captions.get(userId);
    if (prior) {
      for (const key of value.translations.keys()) {
        if (key.startsWith(prior.id)) value.translations.delete(key);
      }
    }
    value.captions.set(userId, caption);
    value.touched = this.now();
  }

  findCaptionForTranslation(
    roomId: string,
    _userId: string,
    _partnerId: string,
    captionId: string,
    targetLanguage: Language,
  ): { caption: Caption; cachedText?: string } {
    this.prune();
    const value = this.rooms.get(roomId);
    const caption = [...(value?.captions.values() ?? [])].find(
      (c) => c.id === captionId,
    );
    if (!value || !caption) rejectCaption(404, "CAPTION_NOT_FOUND");
    this.live(roomId, caption.speakerId, caption.epoch);
    const cachedText =
      targetLanguage === caption.sourceLanguage
        ? caption.text
        : value.translations.get(`${caption.id}:${targetLanguage}`);
    return { caption, cachedText };
  }

  assertLiveConsent(roomId: string, speakerId: string, epoch: string): void {
    this.live(roomId, speakerId, epoch);
  }

  storeTranslation(
    roomId: string,
    caption: Caption,
    targetLanguage: Language,
    text: string,
  ): void {
    this.prune();
    const value = this.rooms.get(roomId);
    if (value?.captions.get(caption.speakerId)?.id === caption.id) {
      value.translations.set(`${caption.id}:${targetLanguage}`, text);
    }
  }
}

const CAPTION_RATE_LUA = [
  "local c = redis.call('INCR', KEYS[1])",
  "if c == 1 then redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[1])) end",
  "return c",
].join("\n");

const CAPTION_ENABLE_LUA = [
  "if redis.call('EXISTS', KEYS[1]) == 1 then return 'REVOKED' end",
  "local nowMs = tonumber(ARGV[5])",
  "local idleTtl = tonumber(ARGV[6])",
  "local roomLimit = tonumber(ARGV[7])",
  "redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', nowMs - idleTtl)",
  "if not redis.call('ZSCORE', KEYS[2], ARGV[1]) and redis.call('ZCARD', KEYS[2]) >= roomLimit then return 'BUSY' end",
  "redis.call('ZADD', KEYS[2], nowMs, ARGV[1])",
  "local raw = redis.call('HGET', KEYS[3], ARGV[2])",
  "if raw then",
  "  local prior = cjson.decode(raw)",
  "  if prior.epoch == ARGV[3] and prior.enabled == true and prior.sourceLanguage == ARGV[4] then",
  "    redis.call('PEXPIRE', KEYS[3], idleTtl)",
  "    return 'IDEMPOTENT'",
  "  end",
  "  if prior.epoch then",
  "    redis.call('SET', ARGV[9] .. prior.epoch, '1', 'PX', idleTtl)",
  "  end",
  "end",
  "local nextConsent = cjson.encode({enabled=true, epoch=ARGV[3], sourceLanguage=ARGV[4], sequence=0})",
  "redis.call('HSET', KEYS[3], ARGV[2], nextConsent)",
  "redis.call('PEXPIRE', KEYS[3], idleTtl)",
  "local oldCap = redis.call('GET', KEYS[4])",
  "if oldCap then",
  "  local parsed = cjson.decode(oldCap)",
  "  if parsed and parsed.id then",
  "    redis.call('UNLINK', ARGV[8] .. parsed.id .. ':en', ARGV[8] .. parsed.id .. ':zh', ARGV[8] .. parsed.id .. ':vi')",
  "  end",
  "  redis.call('UNLINK', KEYS[4])",
  "end",
  "return 'OK'",
].join("\n");

const CAPTION_DISABLE_LUA = [
  "local idleTtl = tonumber(ARGV[4])",
  "redis.call('SET', KEYS[1], '1', 'PX', idleTtl)",
  "local raw = redis.call('HGET', KEYS[2], ARGV[1])",
  "if raw then",
  "  local c = cjson.decode(raw)",
  "  if ARGV[3] == '0' or c.epoch == ARGV[2] then",
  "    c.enabled = false",
  "    redis.call('HSET', KEYS[2], ARGV[1], cjson.encode(c))",
  "    redis.call('PEXPIRE', KEYS[2], idleTtl)",
  "    local oldCap = redis.call('GET', KEYS[3])",
  "    if oldCap then",
  "      local parsed = cjson.decode(oldCap)",
  "      if parsed and parsed.id then",
  "        redis.call('UNLINK', ARGV[5] .. parsed.id .. ':en', ARGV[5] .. parsed.id .. ':zh', ARGV[5] .. parsed.id .. ':vi')",
  "      end",
  "      redis.call('UNLINK', KEYS[3])",
  "    end",
  "  end",
  "end",
  "return 'OK'",
].join("\n");

const CAPTION_CLAIM_SEQ_LUA = [
  "local raw = redis.call('HGET', KEYS[1], ARGV[1])",
  "if not raw then return 'EPOCH' end",
  "local c = cjson.decode(raw)",
  "if not c.enabled or c.epoch ~= ARGV[2] then return 'EPOCH' end",
  "local seq = tonumber(ARGV[3])",
  "if seq <= tonumber(c.sequence) then return 'SEQ' end",
  "c.sequence = seq",
  "local enc = cjson.encode(c)",
  "redis.call('HSET', KEYS[1], ARGV[1], enc)",
  "redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[4]))",
  "return enc",
].join("\n");

const CAPTION_COMMIT_LUA = [
  "local raw = redis.call('HGET', KEYS[1], ARGV[1])",
  "if not raw then return 'EPOCH' end",
  "local c = cjson.decode(raw)",
  "if not c.enabled or c.epoch ~= ARGV[2] or tonumber(c.sequence) ~= tonumber(ARGV[3]) then return 'EPOCH' end",
  "local oldCap = redis.call('GET', KEYS[2])",
  "if oldCap then",
  "  local parsed = cjson.decode(oldCap)",
  "  if parsed and parsed.id then",
  "    redis.call('UNLINK', ARGV[9] .. parsed.id .. ':en', ARGV[9] .. parsed.id .. ':zh', ARGV[9] .. parsed.id .. ':vi')",
  "  end",
  "end",
  "redis.call('SET', KEYS[2], ARGV[4], 'PX', tonumber(ARGV[5]))",
  "redis.call('ZADD', KEYS[3], tonumber(ARGV[7]), ARGV[8])",
  "redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[6]))",
  "return 'OK'",
].join("\n");

export class RedisRoomCaptionStore implements RoomCaptionStore {
  private readonly now: () => number;
  private readonly roomLimit: number;
  private readonly prefix: string;

  constructor(
    private readonly redis: RedisClient,
    options: { now?: () => number; maxRooms?: number; keyPrefix?: string } = {},
  ) {
    this.now = options.now ?? Date.now;
    this.roomLimit = options.maxRooms ?? 1000;
    this.prefix = options.keyPrefix ?? "pg:cap:";
  }

  private roomsKey(): string {
    return `${this.prefix}rooms`;
  }

  private consentKey(roomId: string): string {
    return `${this.prefix}room:${roomId}:consent`;
  }

  private capKey(roomId: string, speakerId: string): string {
    return `${this.prefix}room:${roomId}:cap:${speakerId}`;
  }

  private revKey(roomId: string, userId: string, epoch: string): string {
    return `${this.prefix}rev:${roomId}:${userId}:${epoch}`;
  }

  private trKey(captionId: string, lang: Language): string {
    return `${this.prefix}tr:${captionId}:${lang}`;
  }

  private rateKey(userId: string, action: string): string {
    return `${this.prefix}rl:${userId}:${action}`;
  }

  private async readConsent(roomId: string, userId: string): Promise<Consent | null> {
    const raw = await this.redis.cmd<string | null>(
      "HGET",
      this.consentKey(roomId),
      userId,
    );
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Consent;
    } catch {
      return null;
    }
  }

  private async readCaptions(
    roomId: string,
    userId: string,
    partnerId: string,
  ): Promise<Caption[]> {
    const ids = partnerId && partnerId !== userId ? [userId, partnerId] : [userId];
    const rawList = await this.redis.cmd<(string | null)[]>(
      "MGET",
      ...ids.map((id) => this.capKey(roomId, id)),
    );
    if (!Array.isArray(rawList)) return [];
    const at = this.now();
    const captions: Caption[] = [];
    for (const raw of rawList) {
      if (!raw) continue;
      try {
        const cap = JSON.parse(raw) as Caption;
        if (Date.parse(cap.createdAt) + CAPTION_TTL_MS > at) {
          captions.push(cap);
        }
      } catch {
        continue;
      }
    }
    return captions;
  }

  async checkRate(userId: string, action: string, limit: number): Promise<void> {
    const count = Number(
      await this.redis.eval<number>(
        CAPTION_RATE_LUA,
        [this.rateKey(userId, action)],
        [RATE_TTL_MS],
      ),
    );
    if (count > limit) rejectCaption(429, "CAPTIONS_RATE_LIMIT");
  }

  async closeRoom(roomId: string, participants: readonly string[] = []): Promise<void> {
    const cmds: (string | number)[][] = [
      ["ZREM", this.roomsKey(), roomId],
      ["UNLINK", this.consentKey(roomId)],
    ];
    for (const uid of new Set(participants)) {
      cmds.push(["UNLINK", this.capKey(roomId, uid)]);
    }
    await this.redis.pipeline(cmds);
  }

  async getSnapshot(
    roomId: string,
    userId: string,
    partnerId: string,
  ): Promise<CaptionSnapshotData> {
    const score = await this.redis.cmd<string | null>(
      "ZSCORE",
      this.roomsKey(),
      roomId,
    );
    if (score !== null && Number(score) + IDLE_TTL_MS > this.now()) {
      await this.redis.pipeline([
        ["ZADD", this.roomsKey(), this.now(), roomId],
        ["PEXPIRE", this.consentKey(roomId), IDLE_TTL_MS],
      ]);
    }
    const [consent, captions] = await Promise.all([
      this.readConsent(roomId, userId),
      this.readCaptions(roomId, userId, partnerId),
    ]);
    const active = consent ?? initialConsent();
    return {
      state: {
        enabled: active.enabled,
        epoch: active.epoch,
        sourceLanguage: active.sourceLanguage,
      },
      captions,
    };
  }

  async setConsent(
    roomId: string,
    userId: string,
    partnerId: string,
    input: { enabled: boolean; sourceLanguage: Language; epoch?: string },
  ): Promise<CaptionSnapshotData> {
    let epoch = input.epoch;
    if (!epoch && !input.enabled) {
      const prior = await this.readConsent(roomId, userId);
      epoch = prior?.epoch ?? undefined;
    }
    const resolvedEpoch = epoch ?? randomUUID();
    if (!input.enabled) {
      await this.redis.eval<string>(
        CAPTION_DISABLE_LUA,
        [
          this.revKey(roomId, userId, resolvedEpoch),
          this.consentKey(roomId),
          this.capKey(roomId, userId),
        ],
        [
          userId,
          resolvedEpoch,
          input.epoch ? "1" : "0",
          IDLE_TTL_MS,
          `${this.prefix}tr:`,
        ],
      );
      return this.getSnapshot(roomId, userId, partnerId);
    }
    const status = await this.redis.eval<string>(
      CAPTION_ENABLE_LUA,
      [
        this.revKey(roomId, userId, resolvedEpoch),
        this.roomsKey(),
        this.consentKey(roomId),
        this.capKey(roomId, userId),
      ],
      [
        roomId,
        userId,
        resolvedEpoch,
        input.sourceLanguage,
        this.now(),
        IDLE_TTL_MS,
        this.roomLimit,
        `${this.prefix}tr:`,
        `${this.prefix}rev:${roomId}:${userId}:`,
      ],
    );
    if (status === "REVOKED") rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    if (status === "BUSY") rejectCaption(503, "CAPTIONS_BUSY");
    return this.getSnapshot(roomId, userId, partnerId);
  }

  async checkAudioAdmission(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Promise<Consent> {
    const score = await this.redis.cmd<string | null>(
      "ZSCORE",
      this.roomsKey(),
      roomId,
    );
    if (score === null || Number(score) + IDLE_TTL_MS <= this.now()) {
      rejectCaption(409, "CAPTION_CONSENT_REQUIRED");
    }
    const consent = await this.readConsent(roomId, userId);
    if (!consent?.enabled || consent.epoch !== epoch) {
      rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    }
    if (sequence <= consent.sequence) rejectCaption(409, "CAPTION_SEQUENCE");
    return consent;
  }

  async claimAudioSequence(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
  ): Promise<Consent> {
    const reply = await this.redis.eval<string>(
      CAPTION_CLAIM_SEQ_LUA,
      [this.consentKey(roomId)],
      [userId, epoch, sequence, IDLE_TTL_MS],
    );
    if (reply === "EPOCH") rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    if (reply === "SEQ") rejectCaption(409, "CAPTION_SEQUENCE");
    return JSON.parse(reply) as Consent;
  }

  async commitCaption(
    roomId: string,
    userId: string,
    epoch: string,
    sequence: number,
    caption: Caption,
  ): Promise<void> {
    const reply = await this.redis.eval<string>(
      CAPTION_COMMIT_LUA,
      [this.consentKey(roomId), this.capKey(roomId, userId), this.roomsKey()],
      [
        userId,
        epoch,
        sequence,
        JSON.stringify(caption),
        CAPTION_TTL_MS,
        IDLE_TTL_MS,
        this.now(),
        roomId,
        `${this.prefix}tr:`,
      ],
    );
    if (reply !== "OK") rejectCaption(409, "CAPTION_EPOCH_CHANGED");
  }

  async findCaptionForTranslation(
    roomId: string,
    userId: string,
    partnerId: string,
    captionId: string,
    targetLanguage: Language,
  ): Promise<{ caption: Caption; cachedText?: string }> {
    const captions = await this.readCaptions(roomId, userId, partnerId);
    const caption = captions.find((c) => c.id === captionId);
    if (!caption) rejectCaption(404, "CAPTION_NOT_FOUND");
    await this.assertLiveConsent(roomId, caption.speakerId, caption.epoch);
    if (targetLanguage === caption.sourceLanguage) {
      return { caption, cachedText: caption.text };
    }
    const cached = await this.redis.cmd<string | null>(
      "GET",
      this.trKey(caption.id, targetLanguage),
    );
    return { caption, cachedText: cached ?? undefined };
  }

  async assertLiveConsent(
    roomId: string,
    speakerId: string,
    epoch: string,
  ): Promise<void> {
    const consent = await this.readConsent(roomId, speakerId);
    if (!consent?.enabled || consent.epoch !== epoch) {
      rejectCaption(409, "CAPTION_EPOCH_CHANGED");
    }
  }

  async storeTranslation(
    roomId: string,
    caption: Caption,
    targetLanguage: Language,
    text: string,
  ): Promise<void> {
    const currentRaw = await this.redis.cmd<string | null>(
      "GET",
      this.capKey(roomId, caption.speakerId),
    );
    if (!currentRaw) return;
    try {
      const current = JSON.parse(currentRaw) as Caption;
      if (current.id === caption.id) {
        await this.redis.cmd(
          "SET",
          this.trKey(caption.id, targetLanguage),
          text,
          "PX",
          CAPTION_TTL_MS,
        );
      }
    } catch {
      return;
    }
  }
}

export function communityCaptionAccess(
  base: string | undefined,
  secret: string,
) {
  return async (p: Principal, id: string): Promise<RoomAccess> => {
    if (!base) rejectCaption(503, "CAPTIONS_UNAVAILABLE");
    try {
      const response = await fetch(
        `${base}/v1/matches/${encodeURIComponent(id)}`,
        {
          headers: { authorization: `Bearer ${signAssertion(p, secret)}` },
          signal: AbortSignal.timeout(1500),
          redirect: "error",
        },
      );
      if (response.status === 404) rejectCaption(404, "ROOM_NOT_FOUND");
      if (!response.ok) rejectCaption(503, "CAPTIONS_UNAVAILABLE");
      const data = ((await response.json()) as { data: RoomAccess }).data;
      if (data.id !== id || typeof data.partnerId !== "string")
        rejectCaption(503, "CAPTIONS_UNAVAILABLE");
      return data;
    } catch (error) {
      if (error instanceof AppError) throw error;
      rejectCaption(503, "CAPTIONS_UNAVAILABLE");
    }
  };
}

export function registerRoomCaptions(
  app: FastifyInstance,
  options: {
    secret: string;
    access(p: Principal, id: string): Promise<RoomAccess>;
    speech?: SpeechProvider;
    translate?: CaptionTranslator;
    now?: () => number;
    maxRooms?: number;
    redis?: RedisClient | null;
    store?: RoomCaptionStore;
    accountLease?: DistributedAccountLease;
  },
) {
  const now = options.now ?? Date.now;
  const roomLimit = options.maxRooms ?? 1000;
  const store: RoomCaptionStore =
    options.store ??
    (options.redis
      ? new RedisRoomCaptionStore(options.redis, { now, maxRooms: roomLimit })
      : new MemoryRoomCaptionStore({ now, maxRooms: roomLimit }));
  const accountLease =
    options.accountLease ??
    (options.redis ? new RedisAccountLease(options.redis) : undefined);
  const scheduler = new FairScheduler(1, 4, {
    scope: "caption-asr",
    accountLease,
  });
  const translationScheduler = new FairScheduler(1, 4, {
    scope: "caption-tr",
    accountLease,
  });
  const translating = new Map<string, Promise<string>>();
  app.addHook("onSend", async (req, reply, payload) => {
    if (req.url.startsWith("/v1/tutor/rooms/"))
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  async function access(p: Principal, id: string) {
    if (p.role !== "admin" && p.communityEligible === false) {
      throw new AppError(
        403,
        "COMMUNITY_AGE_RESTRICTED",
        "1:1 community features require age 16 or older.",
      );
    }
    const match = await options.access(p, id);
    if (match.state !== "active" || match.mode !== "practice") {
      await store.closeRoom(id, [p.userId, match.partnerId]);
      rejectCaption(409, "ROOM_CLOSED");
    }
    return match;
  }
  function formatSnapshot(snap: CaptionSnapshotData) {
    return {
      serverTime: new Date(now()).toISOString(),
      state: snap.state,
      captions: snap.captions,
      available: {
        recognition: !!options.speech,
        translation: !!options.translate,
      },
    };
  }
  const params = objectSchema({ id: UUID_SCHEMA });
  const language = { type: "string", enum: ["en", "zh", "vi"] };
  const uuid = UUID_SCHEMA;
  const path = "/v1/tutor/rooms/:id/captions";
  app.get<{ Params: { id: string } }>(
    path,
    { schema: { params } },
    async (req) => {
      const p = principalOf(req, options.secret),
        id = req.params.id;
      const match = await access(p, id);
      const snap = await store.getSnapshot(id, p.userId, match.partnerId);
      return { data: formatSnapshot(snap) };
    },
  );
  app.patch<{
    Params: { id: string };
    Body: { enabled: boolean; sourceLanguage: Language; epoch?: string };
  }>(
    path,
    {
      schema: {
        params,
        body: objectSchema(
          {
            enabled: { type: "boolean" },
            sourceLanguage: language,
            epoch: uuid,
          },
          ["enabled", "sourceLanguage"],
        ),
      },
    },
    async (req) => {
      const p = principalOf(req, options.secret),
        id = req.params.id;
      const match = await access(p, id);
      if (req.body.enabled) await store.checkRate(p.userId, "state", 60);
      else await store.checkRate(p.userId, "disable", 120);
      const snap = await store.setConsent(id, p.userId, match.partnerId, req.body);
      return { data: formatSnapshot(snap) };
    },
  );
  app.post<{
    Params: { id: string };
    Body: { epoch: string; sequence: number; wav: string };
  }>(
    `${path}/audio`,
    {
      bodyLimit: 260000,
      schema: {
        params,
        body: objectSchema({
          epoch: uuid,
          sequence: { type: "integer", minimum: 1, maximum: 2147483647 },
          wav: { type: "string", minLength: 1, maxLength: 256060 },
        }),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, options.secret),
        id = req.params.id,
        input = req.body;
      await access(p, id);
      const consent = await store.checkAudioAdmission(
        id,
        p.userId,
        input.epoch,
        input.sequence,
      );
      validateCaptionWav(input.wav);
      if (!options.speech) rejectCaption(503, "CAPTIONS_UNAVAILABLE");
      await store.checkRate(p.userId, "audio", 15);
      const disconnect = new AbortController();
      const close = () => {
        if (!reply.raw.writableEnded) disconnect.abort();
      };
      reply.raw.once("close", close);
      const signal = AbortSignal.any([
        disconnect.signal,
        AbortSignal.timeout(20_000),
      ]);
      try {
        return await scheduler.run(
          p.userId,
          async () => {
            await access(p, id);
            await store.claimAudioSequence(
              id,
              p.userId,
              input.epoch,
              input.sequence,
            );
            let result;
            try {
              result = await options.speech!({
                wav: input.wav,
                language: consent.sourceLanguage,
                signal,
                userId: p.userId,
              });
            } catch (error) {
              if (
                error instanceof AppError &&
                error.status === 429 &&
                error.code === "CAPTIONS_RATE_LIMIT"
              )
                rejectCaption(429, "CAPTIONS_RATE_LIMIT");
              if (
                error instanceof AppError &&
                error.status === 422 &&
                error.code === "SPEECH_UNCERTAIN"
              )
                throw error;
              rejectCaption(503, "CAPTIONS_UNAVAILABLE");
            }
            await access(p, id);
            if (signal.aborted) rejectCaption(409, "CAPTION_EPOCH_CHANGED");
            if (
              !result.transcript?.trim() ||
              result.transcript.length > 2000 ||
              !Number.isFinite(result.durationSeconds) ||
              result.durationSeconds < 0.5 ||
              result.durationSeconds > 6
            )
              rejectCaption(503, "CAPTIONS_UNAVAILABLE");
            const caption: Caption = {
              id: randomUUID(),
              speakerId: p.userId,
              epoch: input.epoch,
              sequence: input.sequence,
              sourceLanguage: consent.sourceLanguage,
              text: result.transcript.trim(),
              createdAt: new Date(now()).toISOString(),
            };
            await store.commitCaption(
              id,
              p.userId,
              input.epoch,
              input.sequence,
              caption,
            );
            return { data: caption };
          },
          { signal },
        );
      } finally {
        reply.raw.removeListener("close", close);
      }
    },
  );
  app.post<{
    Params: { id: string };
    Body: { captionId: string; targetLanguage: Language };
  }>(
    `${path}/translate`,
    {
      schema: {
        params,
        body: objectSchema({ captionId: uuid, targetLanguage: language }),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, options.secret),
        id = req.params.id;
      const match = await access(p, id);
      const target = req.body.targetLanguage;
      const { caption, cachedText } = await store.findCaptionForTranslation(
        id,
        p.userId,
        match.partnerId,
        req.body.captionId,
        target,
      );
      const key = `${caption.id}:${target}`;
      let text = cachedText;
      if (text === undefined) {
        if (!options.translate) rejectCaption(503, "CAPTIONS_UNAVAILABLE");
        let pending = translating.get(key);
        if (!pending) {
          await store.checkRate(p.userId, "translate", 32);
          const disconnect = new AbortController();
          const close = () => {
            if (!reply.raw.writableEnded) disconnect.abort();
          };
          reply.raw.once("close", close);
          const signal = AbortSignal.any([
            disconnect.signal,
            AbortSignal.timeout(20_000),
          ]);
          pending = translationScheduler
            .run(
              p.userId,
              async () => {
                await store.assertLiveConsent(id, caption.speakerId, caption.epoch);
                let translated: string;
                try {
                  translated = await options.translate!({
                    text: caption.text,
                    sourceLanguage: caption.sourceLanguage,
                    targetLanguage: target,
                    signal,
                  });
                } catch (error) {
                  if (
                    error instanceof AppError &&
                    error.status === 429 &&
                    error.code === "CAPTIONS_RATE_LIMIT"
                  )
                    rejectCaption(429, "CAPTIONS_RATE_LIMIT");
                  rejectCaption(503, "CAPTIONS_UNAVAILABLE");
                }
                await access(p, id);
                await store.assertLiveConsent(id, caption.speakerId, caption.epoch);
                if (
                  signal.aborted ||
                  Date.parse(caption.createdAt) + CAPTION_TTL_MS <= now()
                )
                  rejectCaption(409, "CAPTION_EPOCH_CHANGED");
                if (!translated?.trim() || translated.length > 4000)
                  rejectCaption(503, "CAPTIONS_UNAVAILABLE");
                await store.storeTranslation(
                  id,
                  caption,
                  target,
                  translated.trim(),
                );
                return translated.trim();
              },
              { signal },
            )
            .finally(() => {
              reply.raw.removeListener("close", close);
            });
          translating.set(key, pending);
          void pending.finally(() => translating.delete(key)).catch(() => {});
        }
        text = await pending;
      } else {
        await access(p, id);
      }
      await store.assertLiveConsent(id, caption.speakerId, caption.epoch);
      if (Date.parse(caption.createdAt) + CAPTION_TTL_MS <= now())
        rejectCaption(409, "CAPTION_EPOCH_CHANGED");
      return { data: { captionId: caption.id, targetLanguage: target, text } };
    },
  );
}

export function validateCaptionWav(encoded: string) {
  try {
    return pcm16WavDuration(encoded, 6);
  } catch {
    rejectCaption(400, "CAPTION_AUDIO_INVALID");
  }
}
