import React from "react";
import {
  matchBestSpeechVoice,
  resolvePreferredSpeechLocale,
  type VoiceProfileId,
} from "../../../packages/contracts/voice-profiles.js";

/**
 * Universal Regex to strip speaker labels before colons at the beginning of text,
 * newlines, or sentence boundaries (.!?。！？).
 */
export const SPEAKER_LABEL_REGEX =
  /(?:^|(?<=[.!?。！？]\s+)|(?<=\n))\s*([A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_\s]{0,18}|[\u4e00-\u9fa5]{1,5}|Speaker\s*[A-Z0-9]+|[A-Z])\s*[:：]\s*/g;

/**
 * Strip all speaker labels (e.g., "Ben: ", "Linh: ", "Speaker 1: ") from text
 * for TTS and Audio SpeechSynthesis so the engine never pronounces character names.
 */
export function stripSpeakerLabelsForSpeech(text: string): string {
  if (!text) return "";
  return text
    .replace(SPEAKER_LABEL_REGEX, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export interface DialogueTurn {
  speaker: string;
  text: string;
  pitch: number;
}

const FEMALE_NAMES = new Set([
  "linh", "maya", "lan", "mary", "sarah", "anna", "lisa", "jenny", "hoa",
  "mai", "xiaomei", "fang", "yuki", "emma", "olivia", "sophia", "chloe",
  "hương", "ngọc", "trang", "hà", "quỳnh", "thảo", "vy", "chi", "bảo"
]);

const MALE_NAMES = new Set([
  "ben", "tom", "david", "alex", "john", "nam", "peter", "mike", "paul",
  "ming", "wei", "james", "lucas", "daniel", "brian", "minh", "tuấn",
  "dũng", "hùng", "long", "quân", "khoa", "hoàng", "đức", "an"
]);

/**
 * Determine a natural voice pitch for dialogue speakers:
 * - 0.95 for male characters (e.g. Ben)
 * - 1.08 for female characters (e.g. Linh, Maya)
 * - Alternating 0.95 / 1.08 if character gender is unspecified to ensure distinct speaker voices.
 */
export function getSpeakerPitch(speaker: string, speakerIndex: number): number {
  const clean = speaker.trim().toLowerCase();
  if (FEMALE_NAMES.has(clean)) return 1.08;
  if (MALE_NAMES.has(clean)) return 0.95;
  return speakerIndex % 2 === 0 ? 0.95 : 1.08;
}

/**
 * Parses structured dialogue turns from a text block.
 */
export function parseDialogueTurns(text: string): DialogueTurn[] {
  if (!text) return [];
  const regex =
    /(?:^|(?<=[.!?。！？]\s+)|\n)\s*([A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_\s]{0,18}|[\u4e00-\u9fa5]{1,5}|Speaker\s*[A-Z0-9]+|[A-Z])\s*[:：]\s*/g;
  const matches = [...text.matchAll(regex)];
  if (matches.length === 0) return [];

  const turns: DialogueTurn[] = [];
  const firstIndex = matches[0]?.index ?? 0;
  if (firstIndex > 0) {
    const intro = stripSpeakerLabelsForSpeech(text.slice(0, firstIndex));
    if (intro) {
      turns.push({
        speaker: "",
        text: intro,
        pitch: 1.0,
      });
    }
  }
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    if (!match || !match[1]) continue;
    const speaker = match[1].trim();
    const start = (match.index ?? 0) + match[0].length;
    const nextMatch = matches[i + 1];
    const end = nextMatch && typeof nextMatch.index === "number" ? nextMatch.index : text.length;
    const turnRawText = text.slice(start, end).trim();
    const cleanTurnText = stripSpeakerLabelsForSpeech(turnRawText);
    turns.push({
      speaker,
      text: cleanTurnText,
      pitch: getSpeakerPitch(speaker, i),
    });
  }
  return turns;
}

/**
 * Checks if a single line or paragraph starts with a speaker label.
 */
export function parseDialogueLine(line: string): { speaker: string; text: string } | null {
  if (!line) return null;
  const match = line.match(
    /^\s*([A-ZÀ-Ỹ][a-zA-ZÀ-ỹ0-9_\s]{0,18}|[\u4e00-\u9fa5]{1,5}|Speaker\s*[A-Z0-9]+|[A-Z])\s*[:：]\s*(.*)$/s,
  );
  if (!match || !match[1] || match[2] === undefined) return null;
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
export function playDialogueSpeech(
  text: string,
  audioLocale?: string,
  onEnd?: () => void,
  onError?: () => void,
  options?: { rate?: number },
): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onError?.();
    return () => {};
  }

  window.speechSynthesis.cancel();
  let isCancelled = false;
  let pauseTimer: ReturnType<typeof setTimeout> | null = null;

  const turns = parseDialogueTurns(text);
  const explicitRegion = Boolean(audioLocale && /^[a-z]{2}-[A-Z]{2}$/.test(audioLocale.trim()));
  const targetLocale: VoiceProfileId = explicitRegion
    ? (audioLocale!.trim() as VoiceProfileId)
    : resolvePreferredSpeechLocale(normalizeSpeechLocale(audioLocale));
  const rate = options?.rate ?? 0.92;
  const availableVoices = window.speechSynthesis.getVoices?.() ?? [];
  const preferredVoice = matchBestSpeechVoice(availableVoices, targetLocale);

  if (turns.length <= 1) {
    const cleanText = stripSpeakerLabelsForSpeech(text);
    if (!cleanText) {
      onEnd?.();
      return () => {};
    }
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = targetLocale;
    if (preferredVoice && "voice" in utterance) {
      (utterance as { voice: unknown }).voice = preferredVoice as unknown;
    }
    utterance.rate = rate;
    if (turns.length === 1 && turns[0]) {
      utterance.pitch = turns[0].pitch;
    }
    utterance.onend = () => {
      if (!isCancelled) onEnd?.();
    };
    utterance.onerror = () => {
      if (!isCancelled) onError?.();
    };
    window.speechSynthesis.speak(utterance);
    return () => {
      isCancelled = true;
      window.speechSynthesis.cancel();
    };
  }

  // Multi-turn dialogue: queue clean speech with 250ms natural pause
  const speakTurn = (index: number) => {
    if (isCancelled) return;
    if (index >= turns.length) {
      onEnd?.();
      return;
    }
    const turn = turns[index];
    if (!turn || !turn.text) {
      speakTurn(index + 1);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(turn.text);
    utterance.lang = targetLocale;
    if (preferredVoice && "voice" in utterance) {
      (utterance as { voice: unknown }).voice = preferredVoice as unknown;
    }
    utterance.rate = rate;
    utterance.pitch = turn.pitch;

    utterance.onend = () => {
      if (isCancelled) return;
      if (index + 1 < turns.length) {
        pauseTimer = setTimeout(() => {
          speakTurn(index + 1);
        }, 250);
      } else {
        onEnd?.();
      }
    };

    utterance.onerror = () => {
      if (isCancelled) return;
      onError?.();
    };

    window.speechSynthesis.speak(utterance);
  };

  speakTurn(0);

  return () => {
    isCancelled = true;
    if (pauseTimer) clearTimeout(pauseTimer);
    window.speechSynthesis.cancel();
  };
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
