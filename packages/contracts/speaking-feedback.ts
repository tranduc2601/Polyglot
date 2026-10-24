import type { WorkFeedback } from "./productive-work.js";
export interface SpeakingCommand {
  requestId: string;
  clipId: string;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  consent: true;
  processor?: "local" | "openai";
  wav: string;
  mode: "free" | "sample";
  sampleIndex: number;
  segmentStartSeconds?: number;
}
export interface SpeakingFeedback {
  requestId: string;
  clipId: string;
  segmentStartSeconds?: number;
  sampleIndex?: number;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  language: string;
  transcript: string;
  engine: string;
  durationSeconds: number;
  createdAt: string;
  mode: SpeakingCommand["mode"];
  sample: string | null;
  comparison: {
    matched: number;
    total: number;
    missing: string[];
    extra: string[];
  } | null;
  feedback: WorkFeedback;
}
export function speakingSamples(model: string, language: string): string[] {
  const units = language === "zh" ? [...model] : model.split(/\s+/u);
  const size = language === "zh" ? 40 : 30;
  const samples: string[] = [];
  for (let start = 0; start < units.length; start += size)
    samples.push(
      units
        .slice(start, start + size)
        .join(language === "zh" ? "" : " ")
        .trim(),
    );
  return samples.filter(Boolean);
}
export function recognizedComparison(
  sample: string,
  transcript: string,
  language: string,
) {
  const units = (value: string) =>
    value
      .normalize("NFKC")
      .toLowerCase()
      .match(
        language === "zh"
          ? /[\p{Script=Han}\p{N}]/gu
          : /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu,
      ) ?? [];
  const expected = units(sample),
    actual = units(transcript);
  const rows: number[][] = Array.from({ length: expected.length + 1 }, () =>
    Array(actual.length + 1).fill(0),
  );
  for (let i = 1; i <= expected.length; i++)
    for (let j = 1; j <= actual.length; j++)
      rows[i]![j] =
        expected[i - 1] === actual[j - 1]
          ? rows[i - 1]![j - 1]! + 1
          : Math.max(rows[i - 1]![j]!, rows[i]![j - 1]!);
  const missing: string[] = [],
    extra: string[] = [];
  let i = expected.length,
    j = actual.length;
  while (i || j) {
    if (i && j && expected[i - 1] === actual[j - 1]) {
      i--;
      j--;
    } else if (i && (!j || rows[i - 1]![j]! >= rows[i]![j - 1]!))
      missing.unshift(expected[--i]!);
    else extra.unshift(actual[--j]!);
  }
  return {
    matched: rows[expected.length]![actual.length]!,
    total: expected.length,
    missing: missing.slice(0, 20),
    extra: extra.slice(0, 20),
  };
}
