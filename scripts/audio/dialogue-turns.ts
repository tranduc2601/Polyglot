import { createHash } from "node:crypto";
import type {
  AudioAlignment,
  AudioLanguage,
  AudioToken,
} from "../../packages/contracts/audio.js";

const SPEAKER_LABEL_REGEX =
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

const LATIN_LETTER_CLASS =
  "A-Za-z\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u00ff\\u0100-\\u024f\\u1e00-\\u1eff";

const LATIN_WORD_PATTERN = `(?:[${LATIN_LETTER_CLASS}][\\u0300-\\u036f]*)+`;

const SOURCE_UNIT_REGEX = new RegExp(
  `[0-9]{2,4}年(?:[0-9]{1,2}月(?:[0-9]{1,2}[日号])?)?` +
    `|[0-9]{1,2}月[0-9]{1,2}[日号]` +
    `|[0-9]+(?:,[0-9]{3})*(?:[.:/][0-9]+)*(?:st|nd|rd|th)?(?:\\s*[%％])?` +
    `|[\\u3400-\\u9fff〇]儿?` +
    `|${LATIN_WORD_PATTERN}(?:['’\\-]${LATIN_WORD_PATTERN})*`,
  "gu",
);

const MICRO_SLOT_SECONDS = 0.001;

export interface SourceUnitSpan {
  start: number;
  end: number;
  text: string;
}

export interface DialogueTurnPart {
  speaker: string;
  rawLabel: string;
  labelStartOffset: number;
  labelEndOffset: number;
  text: string;
  spokenText: string;
  startOffset: number;
  endOffset: number;
}

export interface ParsedMultiSpeakerDialogue {
  isMultiSpeaker: boolean;
  language: AudioLanguage;
  distinctSpeakers: string[];
  turns: DialogueTurnPart[];
}

export interface TurnWordTiming {
  startOffset: number;
  endOffset: number;
  startSeconds: number;
  endSeconds: number;
}

export interface MultiVoiceTurnTiming {
  turnIndex: number;
  speaker: string;
  labelStartOffset: number;
  labelEndOffset: number;
  turnStartOffset?: number;
  tokens: readonly TurnWordTiming[];
}

export interface MultiVoiceAlignmentMetadata {
  wavSha256?: string;
  textSha256?: string;
  method?: AudioAlignment["method"];
}

function isLikelySpeakerLabel(rawLabel: string): boolean {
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

export function tokenizeSourceUnits(text: string): SourceUnitSpan[] {
  const units: SourceUnitSpan[] = [];
  const regex = new RegExp(SOURCE_UNIT_REGEX.source, "gu");
  let offset = 0;
  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0;
    if (/[\p{L}\p{N}]/u.test(text.slice(offset, start))) {
      throw new Error("Unsupported source characters");
    }
    const matchedText = match[0];
    units.push({
      start,
      end: start + matchedText.length,
      text: matchedText,
    });
    offset = start + matchedText.length;
  }
  if (/[\p{L}\p{N}]/u.test(text.slice(offset))) {
    throw new Error("Unsupported source characters");
  }
  return units;
}

export function parseMultiSpeakerDialogue(
  text: string,
  language: AudioLanguage,
): ParsedMultiSpeakerDialogue {
  if (!text) {
    return {
      isMultiSpeaker: false,
      language,
      distinctSpeakers: [],
      turns: [],
    };
  }

  const regex = new RegExp(SPEAKER_LABEL_REGEX.source, "g");
  const matches = [...text.matchAll(regex)].filter(
    (match) => Boolean(match[1]) && isLikelySpeakerLabel(match[1]!),
  );

  const distinctSpeakers: string[] = [];
  for (const match of matches) {
    const speaker = match[1]!.trim();
    if (speaker && !distinctSpeakers.includes(speaker)) {
      distinctSpeakers.push(speaker);
    }
  }

  if (distinctSpeakers.length < 2) {
    return {
      isMultiSpeaker: false,
      language,
      distinctSpeakers: [],
      turns: [
        {
          speaker: "",
          rawLabel: "",
          labelStartOffset: 0,
          labelEndOffset: 0,
          text,
          spokenText: text,
          startOffset: 0,
          endOffset: text.length,
        },
      ],
    };
  }

  const turns: DialogueTurnPart[] = [];
  const firstMatchIndex = matches[0]?.index ?? 0;
  if (firstMatchIndex > 0) {
    const rawIntro = text.slice(0, firstMatchIndex);
    const leadingSpaces = rawIntro.length - rawIntro.trimStart().length;
    const trimmedIntro = rawIntro.trim();
    if (trimmedIntro) {
      turns.push({
        speaker: "",
        rawLabel: "",
        labelStartOffset: 0,
        labelEndOffset: 0,
        text: trimmedIntro,
        spokenText: trimmedIntro,
        startOffset: leadingSpaces,
        endOffset: leadingSpaces + trimmedIntro.length,
      });
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i]!;
    const matchIndex = match.index ?? 0;
    const fullMatch = match[0];
    const speaker = match[1]!.trim();
    const labelLeadingSpaces = fullMatch.length - fullMatch.trimStart().length;
    const labelStartOffset = matchIndex + labelLeadingSpaces;
    const rawLabelTrimmed = fullMatch.trim();
    const labelEndOffset = labelStartOffset + rawLabelTrimmed.length;

    const rawStart = matchIndex + fullMatch.length;
    const nextMatch = matches[i + 1];
    const rawEnd =
      nextMatch && typeof nextMatch.index === "number"
        ? nextMatch.index
        : text.length;
    const rawSlice = text.slice(rawStart, rawEnd);
    const leadingSpaces = rawSlice.length - rawSlice.trimStart().length;
    const trimmedSlice = rawSlice.trim();
    const startOffset = rawStart + leadingSpaces;
    const endOffset = startOffset + trimmedSlice.length;

    turns.push({
      speaker,
      rawLabel: rawLabelTrimmed,
      labelStartOffset,
      labelEndOffset,
      text: trimmedSlice,
      spokenText: trimmedSlice,
      startOffset,
      endOffset,
    });
  }

  return {
    isMultiSpeaker: true,
    language,
    distinctSpeakers,
    turns,
  };
}

function roundSeconds(value: number): number {
  return Number(value.toFixed(6));
}

export function buildMultiVoiceDialogueAlignment(
  text: string,
  turnWordTimings: readonly MultiVoiceTurnTiming[],
  totalDurationSeconds: number,
  metadata?: MultiVoiceAlignmentMetadata,
): AudioAlignment {
  if (!Number.isFinite(totalDurationSeconds) || totalDurationSeconds <= 0) {
    throw new Error("Invalid totalDurationSeconds for alignment");
  }

  const emitted: AudioToken[] = [];
  let prevEndSeconds = 0;

  for (const turn of turnWordTimings) {
    const offsetBase = turn.turnStartOffset ?? 0;
    const spokenTokens = turn.tokens.map((token) => ({
      startOffset: offsetBase + token.startOffset,
      endOffset: offsetBase + token.endOffset,
      startSeconds: roundSeconds(token.startSeconds),
      endSeconds: roundSeconds(token.endSeconds),
    }));

    const hasLabel =
      turn.speaker.trim().length > 0 &&
      turn.labelEndOffset > turn.labelStartOffset;

    if (hasLabel) {
      const labelSlice = text.slice(turn.labelStartOffset, turn.labelEndOffset);
      const labelUnits = tokenizeSourceUnits(labelSlice);
      if (labelUnits.length > 0) {
        const needed = roundSeconds(labelUnits.length * MICRO_SLOT_SECONDS);
        const firstSpokenStart =
          spokenTokens.length > 0
            ? spokenTokens[0]!.startSeconds
            : totalDurationSeconds;

        let slotCursor: number;
        if (firstSpokenStart - prevEndSeconds >= needed) {
          slotCursor = roundSeconds(firstSpokenStart - needed);
        } else {
          slotCursor = prevEndSeconds;
        }

        for (const unit of labelUnits) {
          const startSeconds = roundSeconds(slotCursor);
          const endSeconds = roundSeconds(startSeconds + MICRO_SLOT_SECONDS);
          emitted.push({
            startOffset: turn.labelStartOffset + unit.start,
            endOffset: turn.labelStartOffset + unit.end,
            startSeconds,
            endSeconds,
          });
          slotCursor = endSeconds;
          prevEndSeconds = endSeconds;
        }
      }
    }

    for (const token of spokenTokens) {
      let startSeconds = token.startSeconds;
      let endSeconds = token.endSeconds;
      if (startSeconds < prevEndSeconds) {
        startSeconds = prevEndSeconds;
      }
      if (endSeconds <= startSeconds) {
        endSeconds = roundSeconds(startSeconds + MICRO_SLOT_SECONDS);
      }
      if (endSeconds > totalDurationSeconds) {
        endSeconds = roundSeconds(totalDurationSeconds);
        if (startSeconds >= endSeconds) {
          startSeconds = roundSeconds(
            Math.max(prevEndSeconds, endSeconds - MICRO_SLOT_SECONDS),
          );
        }
      }
      emitted.push({
        startOffset: token.startOffset,
        endOffset: token.endOffset,
        startSeconds,
        endSeconds,
      });
      prevEndSeconds = endSeconds;
    }
  }

  const textSha256 =
    metadata?.textSha256 ?? createHash("sha256").update(text).digest("hex");
  const wavSha256 = metadata?.wavSha256 ?? "0".repeat(64);
  const method = metadata?.method ?? "measured-composite-v1";

  return {
    schemaVersion: 1,
    method,
    textSha256,
    wavSha256,
    tokens: emitted,
  };
}
