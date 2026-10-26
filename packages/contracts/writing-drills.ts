export interface WritingWord {
  term: string;
  meaning: Record<string, string>;
  pinyin?: string;
}
export interface TargetCharacter {
  character: string;
  pinyin: string | null;
  meaning: Record<string, string>;
  strokeCount: number | null;
  wordContext: string;
  wordMeaning: Record<string, string>;
  metadataStatus: "available" | "partial" | "unavailable";
  sourceRevision: string;
  strokeData?: { version: string; shard: string; sha256: string };
}
