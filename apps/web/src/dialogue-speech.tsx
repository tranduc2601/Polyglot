import React from "react";
import {
  matchBestSpeechVoice,
  resolvePreferredSpeechLocale,
  type VoiceProfileId,
} from "../../../packages/contracts/voice-profiles.js";

export const SPEAKER_LABEL_REGEX =
  /(?:^|(?<=[.!?]\s+)|(?<=[。！？]\s*)|(?<=\n))\s*(Speaker\s*[A-Z0-9]+|[A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_]*(?:\s+[A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_]*)?|[\u4e00-\u9fa5]{1,4}|[A-Z])\s*[:：]\s*/g;

const NON_SPEAKER_LATIN = new Set([
  "subject",
  "note",
  "tip",
  "hint",
  "warning",
  "example",
  "summary",
  "title",
  "topic",
  "date",
  "time",
  "from",
  "to",
  "cc",
  "re",
]);

const NON_SPEAKER_LATIN_VERB_RE =
  /\b(?:has|have|had|is|are|was|were|reads|records|proposes|says|asks|writes|in|the|of|for|with|and|or)\b/i;

const NON_SPEAKER_CJK_PREFIX_RE =
  /^(?:请|可以|如果|因为|但是|然后|第一|第二|下一|接着|又|对应|在|这|那|他|她|它|我们|你们|他们|她们|来源|讨论|诗句|散文|结尾|摘要|记录|片段|改写|中文)/;

const NON_SPEAKER_CJK_SUFFIX_RE =
  /(?:说|问|答|写|写道|评论|回应|回复|记|记述|介绍|解释|建议|改成|写成|是|里|了|着|过|次)$/;

export function isLikelySpeakerLabel(rawLabel: string): boolean {
  const label = rawLabel.trim();
  if (!label || label.length > 20) return false;
  if (/^[\u4e00-\u9fa5]+$/.test(label)) {
    if (label.length > 4) return false;
    if (NON_SPEAKER_CJK_PREFIX_RE.test(label)) return false;
    if (NON_SPEAKER_CJK_SUFFIX_RE.test(label)) return false;
    return true;
  }
  const lower = label.toLowerCase();
  if (NON_SPEAKER_LATIN.has(lower)) return false;
  if (NON_SPEAKER_LATIN_VERB_RE.test(label)) return false;
  return true;
}

export function stripSpeakerLabelsForSpeech(text: string): string {
  if (!text) return "";
  return text
    .replace(SPEAKER_LABEL_REGEX, (fullMatch, label: string) =>
      isLikelySpeakerLabel(label) ? " " : fullMatch,
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

export interface DialogueTurn {
  speaker: string;
  text: string;
  pitch: number;
}

export interface DialogueTurnSegment extends DialogueTurn {
  startOffset: number;
  endOffset: number;
}

export interface SpeakerVoiceAssignment<T = SpeechSynthesisVoice> {
  speaker: string;
  voice: T | null;
  pitch: number;
  rateMultiplier: number;
}

const FEMALE_NAMES = new Set([
  "linh", "maya", "lan", "mary", "sarah", "anna", "lisa", "jenny", "hoa",
  "mai", "xiaomei", "fang", "yuki", "emma", "olivia", "sophia", "chloe",
  "hương", "ngọc", "trang", "hà", "quỳnh", "thảo", "vy", "chi", "bảo",
  "rosa", "woman", "老师", "李老师", "林", "小红", "小美"
]);

const MALE_NAMES = new Set([
  "ben", "tom", "david", "alex", "john", "nam", "peter", "mike", "paul",
  "ming", "wei", "james", "lucas", "daniel", "brian", "minh", "tuấn",
  "dũng", "hùng", "long", "quân", "khoa", "hoàng", "đức", "an",
  "sam", "安", "王", "王明", "路人", "医生", "小明"
]);

const FEMALE_VOICE_HINTS = [
  "zira", "aria", "jenny", "samantha", "libby", "sonia", "natasha", "karen",
  "xiaoxiao", "xiaoyi", "yaoyao", "huihui", "hsiaochen", "meijia", "ting-ting",
  "tingting", "hoaimy", "female", "serena", "ljspeech"
];

const MALE_VOICE_HINTS = [
  "david", "mark", "guy", "george", "daniel", "ryan", "alex", "james",
  "yunxi", "yunyang", "yunjhe", "kangkang", "namminh", "male"
];

export function getSpeakerPitch(speaker: string, speakerIndex: number): number {
  const clean = speaker.trim().toLowerCase();
  if (FEMALE_NAMES.has(clean)) return 1.08;
  if (MALE_NAMES.has(clean)) return 0.95;
  return speakerIndex % 2 === 0 ? 0.95 : 1.08;
}

function getSpeakerGender(speaker: string): "female" | "male" | "neutral" {
  const clean = speaker.trim().toLowerCase();
  if (FEMALE_NAMES.has(clean)) return "female";
  if (MALE_NAMES.has(clean)) return "male";
  return "neutral";
}

function getVoiceGender(name: string): "female" | "male" | "neutral" {
  const lower = name.toLowerCase();
  if (FEMALE_VOICE_HINTS.some((hint) => lower.includes(hint))) return "female";
  if (MALE_VOICE_HINTS.some((hint) => lower.includes(hint))) return "male";
  return "neutral";
}

export function assignSpeakerVoiceProfiles<T extends { name: string; lang: string }>(
  turns: readonly Pick<DialogueTurn, "speaker" | "pitch">[],
  availableVoices: readonly T[],
  targetLocale: VoiceProfileId,
): Map<string, SpeakerVoiceAssignment<T>> {
  const assignments = new Map<string, SpeakerVoiceAssignment<T>>();
  const basePrefix = targetLocale.slice(0, 2).toLowerCase();
  const targetNorm = targetLocale.replace("_", "-").toLowerCase();

  const localeVoices = [...availableVoices]
    .filter((voice) => {
      const langNorm = (voice.lang || "").replace("_", "-").toLowerCase();
      return langNorm === targetNorm || langNorm.startsWith(basePrefix);
    })
    .sort((a, b) => {
      const aNorm = (a.lang || "").replace("_", "-").toLowerCase();
      const bNorm = (b.lang || "").replace("_", "-").toLowerCase();
      const aExact = aNorm === targetNorm ? 1 : 0;
      const bExact = bNorm === targetNorm ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aNeural = /natural|neural|online|google|microsoft/i.test(a.name) ? 1 : 0;
      const bNeural = /natural|neural|online|google|microsoft/i.test(b.name) ? 1 : 0;
      return bNeural - aNeural;
    });

  const preferredVoice = matchBestSpeechVoice(availableVoices, targetLocale);
  const usedVoices = new Set<T>();

  const uniqueSpeakers: string[] = [];
  for (const turn of turns) {
    const key = turn.speaker.trim().toLowerCase();
    if (!key) continue;
    if (!uniqueSpeakers.includes(key)) uniqueSpeakers.push(key);
  }

  const femalePitches = [1.08, 1.15, 1.02, 1.19];
  const malePitches = [0.92, 0.85, 0.98, 0.82];
  const neutralPitches = [0.94, 1.09, 0.86, 1.16];
  const rateOffsets = [1.0, 0.96, 1.04, 0.93];
  let femaleIdx = 0;
  let maleIdx = 0;
  let neutralIdx = 0;

  const pickVoiceForGender = (gender: "female" | "male" | "neutral"): T | null => {
    if (localeVoices.length === 0) return preferredVoice;
    if (gender !== "neutral") {
      const exactUnused = localeVoices.find(
        (v) => !usedVoices.has(v) && getVoiceGender(v.name) === gender,
      );
      if (exactUnused) {
        usedVoices.add(exactUnused);
        return exactUnused;
      }
    }
    const anyUnused = localeVoices.find((v) => !usedVoices.has(v));
    if (anyUnused) {
      usedVoices.add(anyUnused);
      return anyUnused;
    }
    if (gender !== "neutral") {
      const genderMatch = localeVoices.find((v) => getVoiceGender(v.name) === gender);
      if (genderMatch) return genderMatch;
    }
    return localeVoices[assignments.size % localeVoices.length] ?? preferredVoice;
  };

  uniqueSpeakers.forEach((speakerKey, idx) => {
    const gender = getSpeakerGender(speakerKey);
    const voice = pickVoiceForGender(gender);
    let pitch = 1.0;
    let rateMultiplier = rateOffsets[idx % rateOffsets.length] ?? 1.0;
    if (gender === "female") {
      pitch = femalePitches[femaleIdx % femalePitches.length] ?? 1.08;
      femaleIdx += 1;
    } else if (gender === "male") {
      pitch = malePitches[maleIdx % malePitches.length] ?? 0.92;
      maleIdx += 1;
    } else {
      pitch = neutralPitches[neutralIdx % neutralPitches.length] ?? 1.0;
      neutralIdx += 1;
    }
    assignments.set(speakerKey, {
      speaker: speakerKey,
      voice,
      pitch,
      rateMultiplier,
    });
  });

  assignments.set("", {
    speaker: "",
    voice: preferredVoice,
    pitch: 1.0,
    rateMultiplier: 1.0,
  });

  return assignments;
}

export function parseDialogueTurnsWithOffsets(text: string): DialogueTurnSegment[] {
  if (!text) return [];
  const regex = new RegExp(SPEAKER_LABEL_REGEX.source, "g");
  const matches = [...text.matchAll(regex)].filter(
    (match) => Boolean(match[1]) && isLikelySpeakerLabel(match[1]!),
  );
  if (matches.length === 0) return [];

  const turns: DialogueTurnSegment[] = [];
  const firstIndex = matches[0]?.index ?? 0;
  if (firstIndex > 0) {
    const rawIntro = text.slice(0, firstIndex);
    const leadingSpaces = rawIntro.length - rawIntro.trimStart().length;
    const trimmedIntro = rawIntro.trim();
    if (trimmedIntro) {
      turns.push({
        speaker: "",
        text: trimmedIntro,
        pitch: 1.0,
        startOffset: leadingSpaces,
        endOffset: leadingSpaces + trimmedIntro.length,
      });
    }
  }
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    if (!match || !match[1]) continue;
    const speaker = match[1].trim();
    const rawStart = (match.index ?? 0) + match[0].length;
    const nextMatch = matches[i + 1];
    const rawEnd = nextMatch && typeof nextMatch.index === "number" ? nextMatch.index : text.length;
    const rawSlice = text.slice(rawStart, rawEnd);
    const leadingSpaces = rawSlice.length - rawSlice.trimStart().length;
    const trimmedSlice = rawSlice.trim();
    const startOffset = rawStart + leadingSpaces;
    const endOffset = startOffset + trimmedSlice.length;
    turns.push({
      speaker,
      text: stripSpeakerLabelsForSpeech(trimmedSlice),
      pitch: getSpeakerPitch(speaker, i),
      startOffset,
      endOffset,
    });
  }
  return turns;
}

export function parseDialogueTurns(text: string): DialogueTurn[] {
  return parseDialogueTurnsWithOffsets(text).map(({ speaker, text: turnText, pitch }) => ({
    speaker,
    text: turnText,
    pitch,
  }));
}

export function parseDialogueLine(line: string): { speaker: string; text: string } | null {
  if (!line) return null;
  const match = line.match(
    /^\s*(Speaker\s*[A-Z0-9]+|[A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_]*(?:\s+[A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_]*)?|[\u4e00-\u9fa5]{1,4}|[A-Z])\s*[:：]\s*(.*)$/s,
  );
  if (!match || !match[1] || match[2] === undefined) return null;
  if (!isLikelySpeakerLabel(match[1])) return null;
  return {
    speaker: match[1].trim(),
    text: match[2].trim(),
  };
}

export function normalizeSpeechLocale(localeOrLang?: string): string {
  if (!localeOrLang) return "en-US";
  if (localeOrLang.startsWith("zh")) return "zh-CN";
  if (localeOrLang.startsWith("vi")) return "vi-VN";
  if (localeOrLang.startsWith("en")) return "en-US";
  return localeOrLang;
}

/**
 * Universal speech player for dialogue and standard text:
 * - Automatically strips speaker labels so character names are NEVER pronounced.
 * - Plays multi-turn dialogue as a queue of clean utterances.
 * - Naturally pauses 250ms between turns.
 * - Varies pitch (0.95 male, 1.08 female) to distinguish speakers without machine reading names.
 * - Returns a cancellation cleanup callback.
 */
export function splitSpeechChunks(text: string, maxLen = 140): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const rawParts = clean
    .split(/(?<=[.!?。！？;；\n])\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length <= maxLen) {
      chunks.push(part);
      continue;
    }
    let rest = part;
    while (rest.length > maxLen) {
      let cut = rest.lastIndexOf(",", maxLen);
      if (cut < Math.floor(maxLen * 0.4)) cut = rest.lastIndexOf(" ", maxLen);
      if (cut < Math.floor(maxLen * 0.3)) cut = maxLen;
      chunks.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks.length > 0 ? chunks : [clean];
}

export interface DialogueTurnRatioSpan {
  turnIndex: number;
  startRatio: number;
  endRatio: number;
  charWeight: number;
}

export function hasMatchingSpeechVoice(
  voices: readonly { lang: string }[],
  targetLocale: string,
): boolean {
  if (!voices.length) return false;
  const basePrefix = targetLocale.slice(0, 2).toLowerCase();
  const targetNorm = targetLocale.replace("_", "-").toLowerCase();
  return voices.some((voice) => {
    const langNorm = (voice.lang || "").replace("_", "-").toLowerCase();
    return langNorm === targetNorm || langNorm.startsWith(basePrefix);
  });
}

export function computeDialogueTurnSpans(
  turns: readonly Pick<DialogueTurn, "text">[],
): DialogueTurnRatioSpan[] {
  if (!turns.length) return [];
  const weights = turns.map((turn) => Math.max(1, turn.text.trim().length));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let cursor = 0;
  return weights.map((weight, idx) => {
    const startRatio = cursor / totalWeight;
    cursor += weight;
    const endRatio = idx === weights.length - 1 ? 1 : cursor / totalWeight;
    return {
      turnIndex: idx,
      startRatio,
      endRatio,
      charWeight: weight,
    };
  });
}

export function computeFullPassageProgressRatio(
  spans: readonly DialogueTurnRatioSpan[],
  turnIndex: number,
  turnFraction: number,
): number {
  if (!spans.length) return 0;
  const clampedTurn = Math.max(0, Math.min(spans.length - 1, turnIndex));
  const span = spans[clampedTurn]!;
  const clampedFraction = Math.max(0, Math.min(1, turnFraction));
  return span.startRatio + (span.endRatio - span.startRatio) * clampedFraction;
}

export function mapProgressRatioToTurn(
  spans: readonly DialogueTurnRatioSpan[],
  ratio: number,
): { turnIndex: number; turnFraction: number } {
  if (!spans.length) return { turnIndex: 0, turnFraction: 0 };
  const clamped = Math.max(0, Math.min(1, ratio));
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i]!;
    if (clamped < span.endRatio || i === spans.length - 1) {
      const width = span.endRatio - span.startRatio;
      const turnFraction = width > 0 ? Math.max(0, Math.min(1, (clamped - span.startRatio) / width)) : 0;
      return { turnIndex: span.turnIndex, turnFraction };
    }
  }
  return { turnIndex: spans.length - 1, turnFraction: 1 };
}

export function estimateTurnDurationMs(
  text: string,
  rate = 1,
  audioLocale?: string,
): number {
  const charCount = Math.max(1, text.trim().length);
  const isCjk =
    Boolean(audioLocale && audioLocale.toLowerCase().startsWith("zh")) ||
    /[\u4e00-\u9fa5]/.test(text);
  const baseCharsPerSecond = isCjk ? 4.2 : 13.5;
  const effectiveRate = Math.max(0.5, rate);
  return Math.max(600, Math.round((charCount / (baseCharsPerSecond * effectiveRate)) * 1000));
}

export interface PlayDialogueSpeechOptions {
  rate?: number;
  startTurnIndex?: number;
  watchdogMs?: number;
  voiceWaitMs?: number;
  onStart?: () => void;
  onTurnStart?: (turnIndex: number) => void;
  onTurnChange?: (turnIndex: number) => void;
  onBoundary?: (range: { turnIndex: number; startOffset: number; endOffset: number } | null) => void;
}

export function playDialogueSpeech(
  text: string,
  audioLocale?: string,
  onEnd?: () => void,
  onError?: () => void,
  options?: PlayDialogueSpeechOptions,
): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onError?.();
    return () => {};
  }

  const synth = window.speechSynthesis as SpeechSynthesis & {
    speaking?: boolean;
    pending?: boolean;
    paused?: boolean;
    resume?: () => void;
    addEventListener?: (type: string, listener: () => void, opts?: { once?: boolean }) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  };

  let isCancelled = false;
  let settled = false;
  let pauseTimer: ReturnType<typeof setTimeout> | null = null;
  let startTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  let voiceWaitTimer: ReturnType<typeof setTimeout> | null = null;
  let detachVoicesListener: (() => void) | null = null;
  const activeUtterances = new Set<SpeechSynthesisUtterance>();

  const turns = parseDialogueTurnsWithOffsets(text);
  const explicitRegion = Boolean(audioLocale && /^[a-z]{2}-[A-Z]{2}$/.test(audioLocale.trim()));
  const targetLocale: VoiceProfileId = explicitRegion
    ? (audioLocale!.trim() as VoiceProfileId)
    : resolvePreferredSpeechLocale(normalizeSpeechLocale(audioLocale));
  const baseRate = options?.rate ?? 0.85;
  const watchdogMs = options?.watchdogMs ?? 1200;
  const voiceWaitMs = options?.voiceWaitMs ?? 250;

  const clampRate = (value: number) => Math.max(0.5, Math.min(2.0, Number(value.toFixed(2))));

  const clearWatchdog = () => {
    if (watchdogTimer !== null) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
  };

  const clearVoiceWait = () => {
    if (voiceWaitTimer !== null) {
      clearTimeout(voiceWaitTimer);
      voiceWaitTimer = null;
    }
    if (detachVoicesListener) {
      detachVoicesListener();
      detachVoicesListener = null;
    }
  };

  const clearAllTimers = () => {
    if (pauseTimer !== null) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    if (startTimer !== null) {
      clearTimeout(startTimer);
      startTimer = null;
    }
    clearWatchdog();
    clearVoiceWait();
  };

  const safeCancel = (force = false) => {
    if (typeof synth.cancel !== "function") return;
    if (force || synth.speaking || synth.pending || synth.paused) {
      try {
        synth.cancel();
      } catch {}
    }
  };

  const failWithFallback = () => {
    if (settled || isCancelled) return;
    settled = true;
    isCancelled = true;
    const hadActive = activeUtterances.size > 0;
    clearAllTimers();
    activeUtterances.clear();
    safeCancel(hadActive);
    options?.onBoundary?.(null);
    options?.onTurnChange?.(-1);
    onError?.();
  };

  const cleanup = () => {
    if (isCancelled) return;
    isCancelled = true;
    settled = true;
    const hadActive = activeUtterances.size > 0;
    clearAllTimers();
    activeUtterances.clear();
    options?.onBoundary?.(null);
    options?.onTurnChange?.(-1);
    safeCancel(hadActive);
  };

  const buildQueue = (availableVoices: readonly SpeechSynthesisVoice[]) => {
    const voiceAssignments = assignSpeakerVoiceProfiles(turns, availableVoices, targetLocale);
    const fallbackVoice = matchBestSpeechVoice(availableVoices, targetLocale);
    if (turns.length <= 1) {
      const singleTurn = turns[0];
      const cleanText = singleTurn ? singleTurn.text : stripSpeakerLabelsForSpeech(text);
      if (!cleanText) return [];
      const speakerKey = singleTurn ? singleTurn.speaker.trim().toLowerCase() : "";
      const assignment = voiceAssignments.get(speakerKey);
      const baseOffset = singleTurn ? singleTurn.startOffset : 0;
      const chunks = splitSpeechChunks(cleanText);
      let cursor = 0;
      return chunks.map((chunk) => {
        const foundAt = cleanText.indexOf(chunk, cursor);
        const offset = foundAt >= 0 ? foundAt : cursor;
        cursor = offset + chunk.length;
        return {
          text: chunk,
          pitch: assignment?.pitch ?? (singleTurn ? singleTurn.pitch : 1.0),
          rate: baseRate * (assignment?.rateMultiplier ?? 1.0),
          voice: assignment?.voice ?? fallbackVoice,
          pauseMs: 140,
          turnIndex: 0,
          baseOffset: baseOffset + offset,
        };
      });
    }
    const startTurn = Math.max(0, Math.min(options?.startTurnIndex ?? 0, turns.length - 1));
    const queuedTurns: {
      text: string;
      pitch: number;
      rate: number;
      voice: SpeechSynthesisVoice | null;
      pauseMs: number;
      turnIndex: number;
      baseOffset: number;
    }[] = [];
    for (let turnIdx = startTurn; turnIdx < turns.length; turnIdx++) {
      const turn = turns[turnIdx];
      if (!turn || !turn.text) continue;
      const speakerKey = turn.speaker.trim().toLowerCase();
      const assignment = voiceAssignments.get(speakerKey);
      const chunks = splitSpeechChunks(turn.text);
      let cursor = 0;
      chunks.forEach((chunk, chunkIdx) => {
        const foundAt = turn.text.indexOf(chunk, cursor);
        const offset = foundAt >= 0 ? foundAt : cursor;
        cursor = offset + chunk.length;
        queuedTurns.push({
          text: chunk,
          pitch: assignment?.pitch ?? turn.pitch,
          rate: baseRate * (assignment?.rateMultiplier ?? 1.0),
          voice: assignment?.voice ?? fallbackVoice,
          pauseMs: chunkIdx === chunks.length - 1 ? 260 : 120,
          turnIndex: turnIdx,
          baseOffset: turn.startOffset + offset,
        });
      });
    }
    return queuedTurns;
  };

  const speakQueue = (
    items: readonly {
      text: string;
      pitch: number;
      rate: number;
      voice: SpeechSynthesisVoice | null;
      pauseMs: number;
      turnIndex: number;
      baseOffset: number;
    }[],
    index = 0,
  ) => {
    if (isCancelled || settled) return;
    if (index >= items.length) {
      settled = true;
      clearAllTimers();
      options?.onBoundary?.(null);
      options?.onTurnChange?.(-1);
      onEnd?.();
      return;
    }
    const item = items[index];
    if (!item || !item.text) {
      speakQueue(items, index + 1);
      return;
    }
    options?.onTurnChange?.(item.turnIndex);
    options?.onBoundary?.(null);
    const utterance = new SpeechSynthesisUtterance(item.text);
    activeUtterances.add(utterance);
    let utteranceStarted = false;
    let utteranceFinished = false;
    utterance.lang = targetLocale;
    if (item.voice && "voice" in utterance) {
      (utterance as { voice: unknown }).voice = item.voice as unknown;
    }
    utterance.rate = clampRate(item.rate);
    utterance.pitch = item.pitch;
    utterance.onstart = () => {
      if (isCancelled || settled) return;
      utteranceStarted = true;
      clearWatchdog();
      options?.onTurnStart?.(item.turnIndex);
      options?.onStart?.();
    };
    utterance.onboundary = (event: SpeechSynthesisEvent) => {
      if (isCancelled || settled) return;
      utteranceStarted = true;
      clearWatchdog();
      const charIdx = typeof event.charIndex === "number" ? event.charIndex : -1;
      if (charIdx < 0 || charIdx >= item.text.length) return;
      let length = typeof event.charLength === "number" && event.charLength > 0 ? event.charLength : 0;
      if (length <= 0) {
        const rest = item.text.slice(charIdx);
        const tokenMatch = rest.match(/^[\p{L}\p{N}'’-]+/u);
        length = tokenMatch ? tokenMatch[0].length : 1;
      }
      options?.onBoundary?.({
        turnIndex: item.turnIndex,
        startOffset: item.baseOffset + charIdx,
        endOffset: item.baseOffset + Math.min(item.text.length, charIdx + length),
      });
    };
    utterance.onend = () => {
      utteranceFinished = true;
      clearWatchdog();
      activeUtterances.delete(utterance);
      if (isCancelled || settled) return;
      if (index + 1 < items.length) {
        pauseTimer = setTimeout(() => {
          pauseTimer = null;
          speakQueue(items, index + 1);
        }, item.pauseMs);
      } else {
        settled = true;
        clearAllTimers();
        options?.onBoundary?.(null);
        options?.onTurnChange?.(-1);
        onEnd?.();
      }
    };
    utterance.onerror = () => {
      utteranceFinished = true;
      clearWatchdog();
      activeUtterances.delete(utterance);
      failWithFallback();
    };
    if (synth.paused && typeof synth.resume === "function") {
      try {
        synth.resume();
      } catch {}
    }
    synth.speak(utterance);
    if (!isCancelled && !settled && !utteranceStarted && !utteranceFinished && watchdogMs > 0) {
      watchdogTimer = setTimeout(() => {
        watchdogTimer = null;
        if (isCancelled || settled || utteranceStarted || utteranceFinished) return;
        failWithFallback();
      }, watchdogMs);
    }
  };

  const startWithVoices = (availableVoices: readonly SpeechSynthesisVoice[]) => {
    if (isCancelled || settled) return;
    if (!hasMatchingSpeechVoice(availableVoices, targetLocale)) {
      failWithFallback();
      return;
    }
    const queue = buildQueue(availableVoices);
    if (!queue.length) {
      settled = true;
      clearAllTimers();
      onEnd?.();
      return;
    }
    const needsCancel = Boolean(synth.speaking || synth.pending);
    if (needsCancel) {
      safeCancel(true);
      startTimer = setTimeout(() => {
        startTimer = null;
        speakQueue(queue, 0);
      }, 50);
    } else {
      speakQueue(queue, 0);
    }
  };

  const initialVoices = synth.getVoices?.() ?? [];
  if (initialVoices.length > 0) {
    startWithVoices(initialVoices);
    return cleanup;
  }

  if (typeof synth.addEventListener === "function" && voiceWaitMs > 0) {
    let resolved = false;
    const handleVoices = () => {
      if (resolved || isCancelled || settled) return;
      resolved = true;
      clearVoiceWait();
      startWithVoices(synth.getVoices?.() ?? []);
    };
    synth.addEventListener("voiceschanged", handleVoices, { once: true });
    detachVoicesListener = () => {
      synth.removeEventListener?.("voiceschanged", handleVoices);
    };
    voiceWaitTimer = setTimeout(handleVoices, voiceWaitMs);
    return cleanup;
  }

  failWithFallback();
  return cleanup;
}

/**
 * Speaker Badge / Chip:
 * Compact, elegant chip with aria-hidden="true" and user-select: none
 * completely separated from dialogue utterance.
 */
export function SpeakerBadge({
  speaker,
  className = "",
}: {
  speaker: string;
  className?: string;
}) {
  return (
    <span
      className={`speaker-badge-chip ${className}`.trim()}
      aria-hidden="true"
      style={{ userSelect: "none" }}
    >
      {speaker}
    </span>
  );
}

/**
 * DialogueLine:
 * Intelligently renders a dialogue turn with Speaker Badge and text,
 * or standard paragraph when no dialogue label is present.
 */
export function DialogueLine({
  text,
  lang,
  className = "target-text",
}: {
  text: string;
  lang?: string;
  className?: string;
}) {
  const parsed = parseDialogueLine(text);
  if (parsed) {
    return (
      <div className="dialogue-turn-row" lang={lang}>
        <SpeakerBadge speaker={parsed.speaker} />
        <span className={`dialogue-turn-text ${className}`}>{parsed.text}</span>
      </div>
    );
  }
  return (
    <p className={className} lang={lang}>
      {text}
    </p>
  );
}
