export type SrsRating = "again" | "hard" | "good";
export interface SrsCard {
  itemId: string;
  courseId: string;
  lessonId: string;
  lessonVersion: number;
  language: string;
  term: string;
  pinyin?: string;
  meaning: Record<string, string>;
  intervalDays: number;
  stability: number;
  difficulty: number;
  dueAt: string;
  reviewCount: number;
  algorithm: "fsrs-lite-v1";
}
export interface SrsDeck {
  serverTime: string;
  dueCount: number;
  newCount: number;
  totalCount: number;
  items: SrsCard[];
  recoveryMode?: boolean;
  deferredCount?: number;
  dailyCap?: number;
  profileCalibrated?: boolean;
}
export interface SrsReview {
  itemId: string;
  courseId: string;
  lessonId: string;
  rating: SrsRating;
  requestId: string;
}
