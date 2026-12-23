import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../../packages/runtime/security.js";
import { principalOf, objectSchema } from "../../packages/runtime/http.js";
import { FairScheduler } from "./scheduler.js";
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
const fail = (status: number, code: string) =>
  new AppError(
    status,
    code,
    "Captions are unavailable or the session has changed.",
  );

export function communityCaptionAccess(
  base: string | undefined,
  secret: string,
) {
  return async (p: Principal, id: string): Promise<RoomAccess> => {
    if (!base) throw fail(503, "CAPTIONS_UNAVAILABLE");
    try {
      const response = await fetch(
        `${base}/v1/matches/${encodeURIComponent(id)}`,
        {
          headers: { authorization: `Bearer ${signAssertion(p, secret)}` },
          signal: AbortSignal.timeout(1500),
          redirect: "error",
        },
      );
      if (response.status === 404) throw fail(404, "ROOM_NOT_FOUND");
      if (!response.ok) throw fail(503, "CAPTIONS_UNAVAILABLE");
      const data = ((await response.json()) as { data: RoomAccess }).data;
      if (data.id !== id || typeof data.partnerId !== "string")
        throw fail(503, "CAPTIONS_UNAVAILABLE");
      return data;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw fail(503, "CAPTIONS_UNAVAILABLE");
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
  },
) {
  const now = options.now ?? Date.now;
  const rooms = new Map<string, Room>(),
    rates = new Map<string, { at: number; count: number }>();
  const revoked = new Map<string, { until: number; userId: string }>(),
    revokedPerUser = new Map<string, string[]>();
  const scheduler = new FairScheduler(1, 4),
    translationScheduler = new FairScheduler(1, 4),
    roomLimit = options.maxRooms ?? 1000;
  const translating = new Map<string, Promise<string>>();
  let lastPruneAt = -Infinity;
  const idleTtl = 15 * 60_000,
    captionTtl = 120_000,
    maxRevokedPerUser = 64,
    maxRevokedGlobal = 4000;
  app.addHook("onSend", async (req, reply, payload) => {
    if (req.url.startsWith("/v1/tutor/rooms/"))
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  function dropRevokedKey(key: string, entry?: { userId: string }) {
    const target = entry ?? revoked.get(key);
    if (!target) return;
    revoked.delete(key);
    const list = revokedPerUser.get(target.userId);
    if (!list) return;
    const filtered = list.filter((item) => item !== key);
    if (filtered.length) revokedPerUser.set(target.userId, filtered);
    else revokedPerUser.delete(target.userId);
  }
  function addRevoked(userId: string, key: string, until: number) {
    if (revoked.has(key)) {
      revoked.delete(key);
      revoked.set(key, { until, userId });
      return;
    }
    const userKeys = revokedPerUser.get(userId) ?? [];
    while (userKeys.length >= maxRevokedPerUser) {
      const oldest = userKeys.shift();
      if (oldest) revoked.delete(oldest);
    }
    while (revoked.size >= maxRevokedGlobal) {
      const oldest = revoked.entries().next().value as
        | [string, { until: number; userId: string }]
        | undefined;
      if (!oldest) break;
      dropRevokedKey(oldest[0], oldest[1]);
    }
    userKeys.push(key);
    revokedPerUser.set(userId, userKeys);
    revoked.set(key, { until, userId });
  }
  function prune(force = false) {
    const at = now();
    if (
      !force &&
      at - lastPruneAt < 2000 &&
      rooms.size < roomLimit &&
      rates.size < 4000 &&
      revoked.size < maxRevokedGlobal
    ) {
      return;
    }
    lastPruneAt = at;
    for (const [id, room] of rooms) {
      if (room.touched + idleTtl <= at) {
        rooms.delete(id);
        continue;
      }
      for (const [speaker, caption] of room.captions)
        if (Date.parse(caption.createdAt) + captionTtl <= at) {
          room.captions.delete(speaker);
          for (const key of room.translations.keys())
            if (key.startsWith(caption.id)) room.translations.delete(key);
        }
    }
    for (const [key, value] of rates)
      if (value.at + 60_000 <= at) rates.delete(key);
    for (const [key, entry] of revoked)
      if (entry.until <= at) dropRevokedKey(key, entry);
  }
  function rate(userId: string, action: string, limit: number) {
    prune();
    const key = `${userId}:${action}`,
      prior = rates.get(key);
    if (!prior && rates.size >= 4000) throw fail(503, "CAPTIONS_BUSY");
    const value = prior ?? { at: now(), count: 0 };
    if (value.count >= limit) throw fail(429, "CAPTIONS_RATE_LIMIT");
    value.count++;
    rates.set(key, value);
  }
  async function access(p: Principal, id: string) {
    prune();
    const match = await options.access(p, id);
    if (match.state !== "active" || match.mode !== "practice") {
      rooms.delete(id);
      throw fail(409, "ROOM_CLOSED");
    }
    return match;
  }
  function room(id: string): Room {
    let value = rooms.get(id);
    if (!value) {
      if (rooms.size >= roomLimit) throw fail(503, "CAPTIONS_BUSY");
      value = {
        touched: now(),
        consent: new Map(),
        captions: new Map(),
        translations: new Map(),
      };
      rooms.set(id, value);
    }
    value.touched = now();
    return value;
  }
  const initial = (): Consent => ({
    enabled: false,
    epoch: null,
    sourceLanguage: "en",
    sequence: 0,
  });
  function snapshot(value: Room | undefined, p: Principal) {
    const { enabled, epoch, sourceLanguage } =
      value?.consent.get(p.userId) ?? initial();
    return {
      serverTime: new Date(now()).toISOString(),
      state: { enabled, epoch, sourceLanguage },
      captions: [...(value?.captions.values() ?? [])],
      available: {
        recognition: !!options.speech,
        translation: !!options.translate,
      },
    };
  }
  function live(id: string, speaker: string, expected: Room, epoch: string) {
    prune();
    const state = rooms.get(id)?.consent.get(speaker);
    if (rooms.get(id) !== expected || !state?.enabled || state.epoch !== epoch)
      throw fail(409, "CAPTION_EPOCH_CHANGED");
    return state;
  }
  const params = objectSchema({ id: { type: "string", format: "uuid" } });
  const language = { type: "string", enum: ["en", "zh", "vi"] };
  const uuid = { type: "string", format: "uuid" };
  const path = "/v1/tutor/rooms/:id/captions";
  app.get<{ Params: { id: string } }>(
    path,
    { schema: { params } },
    async (req) => {
      const p = principalOf(req, options.secret),
        id = req.params.id;
      await access(p, id);
      const value = rooms.get(id);
      if (value) value.touched = now();
      return { data: snapshot(value, p) };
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
      await access(p, id);
      if (req.body.enabled) rate(p.userId, "state", 60);
      else rate(p.userId, "disable", 120);
      const epoch =
          req.body.epoch ??
          (!req.body.enabled
            ? rooms.get(id)?.consent.get(p.userId)?.epoch
            : undefined) ??
          randomUUID(),
        key = `${id}:${p.userId}:${epoch}`;
      if (req.body.enabled && revoked.has(key))
        throw fail(409, "CAPTION_EPOCH_CHANGED");
      if (!req.body.enabled) {
        addRevoked(p.userId, key, now() + idleTtl);
        const existing = rooms.get(id),
          consent = existing?.consent.get(p.userId);
        if (consent && (!req.body.epoch || consent.epoch === epoch)) {
          consent.enabled = false;
          existing!.captions.delete(p.userId);
          existing!.translations.clear();
        }
        return { data: snapshot(existing, p) };
      }
      const value = room(id);
      const prior = value.consent.get(p.userId);
      if (
        prior?.epoch === epoch &&
        prior.enabled &&
        prior.sourceLanguage === req.body.sourceLanguage
      )
        return { data: snapshot(value, p) };
      if (prior?.epoch) {
        const priorKey = `${id}:${p.userId}:${prior.epoch}`;
        addRevoked(p.userId, priorKey, now() + idleTtl);
      }
      value.consent.set(p.userId, {
        enabled: true,
        sourceLanguage: req.body.sourceLanguage,
        epoch,
        sequence: 0,
      });
      value.captions.delete(p.userId);
      value.translations.clear();
      return { data: snapshot(value, p) };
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
      const value = rooms.get(id);
      if (!value) throw fail(409, "CAPTION_CONSENT_REQUIRED");
      const consent = live(id, p.userId, value, input.epoch);
      if (input.sequence <= consent.sequence)
        throw fail(409, "CAPTION_SEQUENCE");
      validateCaptionWav(input.wav);
      if (!options.speech) throw fail(503, "CAPTIONS_UNAVAILABLE");
      rate(p.userId, "audio", 15);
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
            const admitted = live(id, p.userId, value, input.epoch);
            if (input.sequence <= admitted.sequence)
              throw fail(409, "CAPTION_SEQUENCE");
            admitted.sequence = input.sequence;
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
                throw fail(429, "CAPTIONS_RATE_LIMIT");
              if (
                error instanceof AppError &&
                error.status === 422 &&
                error.code === "SPEECH_UNCERTAIN"
              )
                throw error;
              throw fail(503, "CAPTIONS_UNAVAILABLE");
            }
            await access(p, id);
            const current = live(id, p.userId, value, input.epoch);
            if (signal.aborted || current.sequence !== input.sequence)
              throw fail(409, "CAPTION_EPOCH_CHANGED");
            if (
              !result.transcript?.trim() ||
              result.transcript.length > 2000 ||
              !Number.isFinite(result.durationSeconds) ||
              result.durationSeconds < 0.5 ||
              result.durationSeconds > 6
            )
              throw fail(503, "CAPTIONS_UNAVAILABLE");
            const caption: Caption = {
              id: randomUUID(),
              speakerId: p.userId,
              epoch: input.epoch,
              sequence: input.sequence,
              sourceLanguage: consent.sourceLanguage,
              text: result.transcript.trim(),
              createdAt: new Date(now()).toISOString(),
            };
            const prior = value.captions.get(p.userId);
            if (prior)
              for (const key of value.translations.keys())
                if (key.startsWith(prior.id)) value.translations.delete(key);
            value.captions.set(p.userId, caption);
            value.touched = now();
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
      await access(p, id);
      const value = rooms.get(id),
        caption = [...(value?.captions.values() ?? [])].find(
          (c) => c.id === req.body.captionId,
        );
      if (!value || !caption) throw fail(404, "CAPTION_NOT_FOUND");
      live(id, caption.speakerId, value, caption.epoch);
      const target = req.body.targetLanguage,
        key = `${caption.id}:${target}`;
      let text =
        target === caption.sourceLanguage
          ? caption.text
          : value.translations.get(key);
      if (text === undefined) {
        if (!options.translate) throw fail(503, "CAPTIONS_UNAVAILABLE");
        let pending = translating.get(key);
        if (!pending) {
          rate(p.userId, "translate", 32);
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
                live(id, caption.speakerId, value, caption.epoch);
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
                    throw fail(429, "CAPTIONS_RATE_LIMIT");
                  throw fail(503, "CAPTIONS_UNAVAILABLE");
                }
                await access(p, id);
                live(id, caption.speakerId, value, caption.epoch);
                if (
                  signal.aborted ||
                  Date.parse(caption.createdAt) + captionTtl <= now()
                )
                  throw fail(409, "CAPTION_EPOCH_CHANGED");
                if (!translated?.trim() || translated.length > 4000)
                  throw fail(503, "CAPTIONS_UNAVAILABLE");
                if (value.captions.get(caption.speakerId)?.id === caption.id)
                  value.translations.set(key, translated.trim());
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
      live(id, caption.speakerId, value, caption.epoch);
      if (Date.parse(caption.createdAt) + captionTtl <= now())
        throw fail(409, "CAPTION_EPOCH_CHANGED");
      return { data: { captionId: caption.id, targetLanguage: target, text } };
    },
  );
}

export function validateCaptionWav(encoded: string) {
  try {
    return pcm16WavDuration(encoded, 6);
  } catch {
    throw fail(400, "CAPTION_AUDIO_INVALID");
  }
}
