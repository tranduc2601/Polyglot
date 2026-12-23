export const vaultLanguages = ["en", "zh", "vi", "trilingual"] as const;
export const vaultLevels = [
  "A1-A2",
  "B1-B2",
  "C1-C2",
  "HSK1-3",
  "HSK4-6",
  "HSK7-9",
  "VSTEP1-6",
] as const;
export const vaultCategories = [
  "core-communication",
  "business-finance-law",
  "tech-ai-semiconductor",
  "quantum-deep-science",
  "idioms-hanviet-culture",
  "exam-testbank",
] as const;
export const vaultSkills = [
  "reading",
  "listening",
  "writing",
  "speaking",
  "vocabulary",
  "grammar",
] as const;
export const vaultQualityTiers = [
  "graded-core",
  "ai-academic-draft",
  "exam-source",
] as const;
export const vaultFormats = [
  "graded-reader",
  "study-guide",
  "reference",
  "exam-prep",
] as const;
export type VaultLanguage = (typeof vaultLanguages)[number];
export type VaultLevel = (typeof vaultLevels)[number];
export type VaultCategory = (typeof vaultCategories)[number];
export type VaultSkill = (typeof vaultSkills)[number];
export type VaultQualityTier = (typeof vaultQualityTiers)[number];
export type VaultFormat = (typeof vaultFormats)[number];
export interface VaultQuery {
  q?: string;
  language?: VaultLanguage[];
  level?: VaultLevel[];
  category?: VaultCategory[];
  skillTags?: VaultSkill[];
  qualityTier?: VaultQualityTier[];
  includeAcademicDrafts?: boolean;
  kind?: "document" | "section";
  maxReadMinutes?: number;
  format?: VaultFormat[];
  page?: number;
  pageSize?: number;
}
export interface VaultResource {
  id: string;
  title: string;
  kind: "document" | "section";
  language: VaultLanguage;
  level: VaultLevel;
  levels: VaultLevel[];
  inferredLevel: boolean;
  category: VaultCategory;
  skillTags: VaultSkill[];
  qualityTier?: VaultQualityTier;
  readingMinutes?: number;
  sourceId: string;
  sourcePath: string;
  sourceHash: string;
  startLine: number;
  endLine: number;
  excerpt: string;
}
export interface VaultPage {
  revision: string;
  items: VaultResource[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  hasNextPage: boolean;
  facets: {
    languages: { value: VaultLanguage; count: number }[];
    levels: { value: VaultLevel; count: number }[];
    categories: { value: VaultCategory; count: number }[];
    skills: { value: VaultSkill; count: number }[];
  };
}
export interface VaultResourceDetail extends VaultResource {
  revision: string;
  /** Plain Markdown; render as escaped text or with a sanitized Markdown renderer. */
  markdown: string;
}
export interface SupplementalLessonSummary {
  id: string;
  courseId: string;
  title: Record<string, string>;
  skill: "reading";
  level: number;
  minutes: number;
  position: number;
  version: number;
  optional: true;
  completed: boolean;
  sourceResourceId: string;
}
export interface SupplementalLessonPage {
  courseId: string;
  items: SupplementalLessonSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}
