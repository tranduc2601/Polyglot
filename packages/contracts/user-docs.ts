import type { TargetCharacter } from "./writing-drills.js";

export type UserDocFormat = "txt" | "md" | "pdf" | "docx" | "paste";
export type UserDocUploadFormat = "txt" | "md" | "pdf" | "docx";
export type UserDocLanguageInput = "en" | "zh" | "auto";
export type UserDocLanguage = "en" | "zh";
export type UserDocAttemptKind = "quiz" | "dictation" | "summary";

export const USER_DOC_MAX_BYTES = 15 * 1024 * 1024;
export const USER_DOC_MAX_CHARS = 120_000;
export const USER_DOC_MAX_PDF_PAGES = 80;
export const USER_DOC_MAX_DOCX_XML_BYTES = 4 * 1024 * 1024;
export const USER_DOC_MAX_ZIP_RATIO = 100;
export const USER_DOC_MAX_ZIP_ENTRIES = 4096;
export const USER_DOC_MAX_DOCS_PER_USER = 20;
export const USER_DOC_MIN_PDF_CHARS = 40;
export const USER_DOC_MAX_CONCURRENT_EXTRACTIONS = 2;

export interface UserDocReadingSection {
  id: string;
  heading: string;
  body: string;
  wordCount: number;
}

export interface UserDocVocabItem {
  term: string;
  frequency: number;
  contextSentence: string;
  pinyin?: string;
}

export interface UserDocQuizQuestionPublic {
  id: string;
  prompt: string;
  options: string[];
  type: "choice" | "cloze";
  targetTerm: string;
}

export interface UserDocQuizQuestionStored extends UserDocQuizQuestionPublic {
  correctIndex: number;
  answer: string;
  explanation: Record<"vi" | "en" | "zh", string>;
}

export interface UserDocDictationPrompt {
  id: string;
  text: string;
  hint: string;
}

export interface UserDocWritingRubric {
  prompt: Record<"vi" | "en" | "zh", string>;
  targetKeywords: string[];
  minLength: number;
  maxLength: number;
}

export interface UserDocWritingPack {
  dictationPrompts: UserDocDictationPrompt[];
  hanziTargets: TargetCharacter[];
  summaryPrompt: UserDocWritingRubric;
}

export interface UserDocAttemptSummary {
  id: string;
  kind: UserDocAttemptKind;
  score: number;
  createdAt: string;
}

export interface UserDocSummary {
  id: string;
  title: string;
  sourceFormat: UserDocFormat;
  sourceFilename: string | null;
  language: UserDocLanguage;
  charCount: number;
  sectionCount: number;
  vocabCount: number;
  quizCount: number;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserDocDetail {
  id: string;
  title: string;
  sourceFormat: UserDocFormat;
  sourceFilename: string | null;
  language: UserDocLanguage;
  charCount: number;
  sections: UserDocReadingSection[];
  vocabulary: UserDocVocabItem[];
  quizQuestions: UserDocQuizQuestionPublic[];
  writingPack: UserDocWritingPack;
  attempts: UserDocAttemptSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface UserDocQuizItemFeedback {
  id: string;
  correct: boolean;
  selectedAnswer: string;
  correctAnswer: string;
  explanation: Record<"vi" | "en" | "zh", string>;
}

export interface UserDocQuizSubmitResult {
  attemptId: string;
  score: number;
  correct: number;
  total: number;
  items: UserDocQuizItemFeedback[];
}

export interface UserDocWritingSubmitResult {
  attemptId: string;
  kind: "dictation" | "summary";
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: Record<"vi" | "en" | "zh", string>;
}

export interface UserDocPushSrsResult {
  pushed: number;
  skipped: number;
  totalSelected: number;
  itemIds: string[];
}
