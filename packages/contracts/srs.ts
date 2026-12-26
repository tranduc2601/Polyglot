export type SrsRating = "again" | "hard" | "good" | "easy";
export type SrsCardState = "active" | "buried" | "suspended";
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
  state?: SrsCardState;
  buriedUntil?: string | null;
  lapseCount?: number;
  isLeech?: boolean;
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
  canUndo?: boolean;
  leechCount?: number;
}
export interface SrsReview {
  itemId: string;
  courseId: string;
  lessonId: string;
  rating: SrsRating;
  requestId: string;
}
