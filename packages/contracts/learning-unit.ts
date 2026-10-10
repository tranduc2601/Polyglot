export type LocalizedText = Record<string, string>;
export interface LearningUnit {
  band: string;
  objectives: LocalizedText[];
  readingTranslation: LocalizedText;
  teachingPoints: {
    title: LocalizedText;
    explanation: LocalizedText;
    examples: { text: string; translation: LocalizedText; pinyin?: string }[];
  }[];
  pronunciation: { text: string; pinyin?: string; guide: LocalizedText }[];
  tasks: {
    id: string;
    kind: "writing" | "speaking";
    prompt: LocalizedText;
    model: string;
    minLength: number;
    maxLength: number;
    lengthUnit: "words" | "characters";
    rubric: LocalizedText[];
  }[];
  review: LocalizedText[];
  sources: { title: string; url: string }[];
}
