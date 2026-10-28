export interface ClinicMistake {
  id: string;
  sourceType: "lesson" | "mock" | "productive-work";
  sourceId: string;
  sourceItemId: string;
  language: string;
  skill: string;
  prompt: string;
  context: { text?: string; audio?: { src: string; sha256: string; durationSeconds: number } } | null;
  options: string[];
  learnerAnswer: string | null;
  answerKnown: boolean;
  expectedAnswer: string;
  rationale: string;
  retryRoute: string;
  sourceRoute: string;
  occurredAt: string;
}
export interface ClinicMistakes {
  totalCount: number;
  items: ClinicMistake[];
}
export interface ClinicResolution { id: string; resolvedAt: string }
