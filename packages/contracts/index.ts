import type { LearningUnit } from "./learning-unit.js";
import type { SupplementalLessonPage } from "./vault.js";
import type { TargetCharacter, WritingWord } from "./writing-drills.js";
import type {
  FourSkillPlacement,
  PlacementBreakdown,
  PlacementRecommendation,
} from "./types.js";
import type {
  CheckpointAttemptMetadata,
  CheckpointListeningAudio,
  CheckpointOutcome,
  CourseAccessState,
} from "./course-checkpoint.js";

export type { TargetCharacter, WritingWord } from "./writing-drills.js";
export type {
  FourSkillPlacement,
  PlacementBreakdown,
  PlacementRecommendation,
} from "./types.js";
export type {
  SupplementalLessonSummary,
  SupplementalLessonPage,
  VaultResource,
  VaultResourceDetail,
  VaultPage,
  VaultQuery,
  VaultCategory,
  VaultLanguage,
  VaultLevel,
  VaultSkill,
} from "./vault.js";
export type Locale = "vi" | "en" | "zh";
export type ThemeMode = "light" | "dark" | "system";
export type PresentationMode = "basic" | "cinematic";
export interface UserPreferences {
  uiLocale?: Locale;
  timezone?: string;
  ianaTimezone?: string;
  dateOfBirth?: string;
  themeMode?: ThemeMode;
  presentationMode?: PresentationMode;
}
export type Skill =
  "reading" | "listening" | "speaking" | "typing" | "handwriting";
export interface User {
  id: string;
  name: string;
  email: string;
  role: "learner" | "editor" | "admin";
  uiLocale: string;
  timezone: string;
  ianaTimezone?: string;
  timezoneRevision?: number;
  timezoneChangeAllowedAt?: string | null;
  ageAssurance: "unverified" | "verified";
  dateOfBirth: string | null;
  themeMode?: ThemeMode;
  presentationMode?: PresentationMode;
}
export interface Course {
  supplementalLessonCount?: number;
  supplementalLessons?: SupplementalLessonPage;
  id: string;
  language: string;
  title: Record<string, string>;
  description: Record<string, string>;
  level: string;
  lessonCount: number;
  script: string;
  checkpointAvailable?: boolean;
  access?: CourseAccessState;
}
export interface LessonSummary {
  id: string;
  courseId: string;
  title: Record<string, string>;
  skill: Skill;
  level: number;
  minutes: number;
  position: number;
}
export interface Question {
  id: string;
  prompt: string;
  options?: string[];
  type: "choice" | "typing";
  skill: Skill;
  passageId?: string;
}
export function publicQuestion(question: Question): Question {
  return {
    id: question.id,
    prompt: question.prompt,
    type: question.type,
    skill: question.skill,
    ...(question.options ? { options: question.options } : {}),
    ...(question.passageId ? { passageId: question.passageId } : {}),
  };
}
export interface Lesson extends LessonSummary {
  targetCharacters?: TargetCharacter[];
  keyWordsForWriting?: WritingWord[];
  unit?: LearningUnit;
  version: number;
  text: string;
  explanation: Record<string, string>;
  vocabulary: {
    term: string;
    meaning: Record<string, string>;
    pinyin?: string;
  }[];
  questions: Question[];
  audioLocale: string;
}
export interface Enrollment {
  curriculumRevision?: number;
  releaseId?: string;
  requiredLessonIds?: string[];
  id: string;
  courseId: string;
  language: string;
  goals: string[];
  explanationLocale: string;
  showPinyin: boolean;
  showPhonetics?: boolean;
  placementLevel: number | null;
  completedLessons: string[];
  skillProfile: Partial<
    Record<Skill, { score?: number; status: "assessed" | "unassessed" }>
  >;
}
export type AssessmentPassage =
  | {
      id: string;
      text: string;
      audioLocale: string;
      kind?: "reading";
      audio?: never;
    }
  | {
      id: string;
      text?: never;
      audioLocale: string;
      kind: "listening";
      audio: CheckpointListeningAudio;
    };

interface AttemptBase {
  placement?: FourSkillPlacement;
  id: string;
  courseId?: string;
  language?: string;
  mode: "practice" | "exam" | "placement";
  questions: Question[];
  passages?: AssessmentPassage[];
  expiresAt: string;
  timing?: { version: string; durationSeconds: number };
  savedAnswers?: Record<string, string>;
  answerRevision?: number;
  result?: Grade;
  state?: "open" | "submitted" | "cancelled";
  integrity?: ExamIntegrity;
}

export interface ExamIntegrity {
  policyRevision: "tab-switch-stop-v1";
  tabSwitchCount: number;
  tabSwitchLimit: 3;
  terminationReason?: "tab-switch-limit" | "abandoned";
  manualReviewRequired?: boolean;
  certifiedExamScore?: false;
  devtoolsMaxScore?: number;
  devtoolsSignalCount?: number;
}

export type CheckpointAttempt = AttemptBase & {
  scope: "course-checkpoint";
  courseId: string;
  lessonId?: never;
  mode: "exam" | "practice";
  checkpoint: CheckpointAttemptMetadata;
  state: "open" | "submitted" | "cancelled";
};

export type Attempt =
  | CheckpointAttempt
  | (AttemptBase & {
      scope?: "lesson" | "placement";
      lessonId: string;
      checkpoint?: never;
    });
export interface Grade {
  scoreBasis?: "objective-items-only";
  skillBreakdown?: PlacementBreakdown;
  recommendations?: PlacementRecommendation[];
  attemptId: string;
  score: number;
  correct: number;
  total: number;
  feedback: { questionId: string; correct: boolean; explanation?: string }[];
  assisted: boolean;
  outcome?: "deadline" | "tab-switch-limit" | "abandoned";
  integrity?: ExamIntegrity;
  review?: (Question & {
    correctOption: string;
    selectedOption: string | null;
    selectionKnown?: boolean;
    correct: boolean;
    explanation: string;
  })[];
  checkpoint?: CheckpointOutcome;
}
export interface Ticket {
  id: string;
  mode: "chat" | "ranked";
  language: string;
  state: "queued" | "offered" | "active" | "cancelled";
  offerId?: string;
  expiresAt?: string;
  matchId?: string;
}
export type {
  GrammarDrillKind,
  GrammarExample,
  GrammarLanguage,
  GrammarLevel,
  GrammarLocalizedText,
  GrammarMicroDrill,
  GrammarMistake,
  GrammarPoint,
  GrammarValidationResult,
} from "./grammar.js";
export {
  GRAMMAR_DRILL_KINDS,
  GRAMMAR_LANGUAGES,
  GRAMMAR_LEVELS,
  evaluateGrammarDrill,
  normalizeGrammarAnswer,
  validateGrammarPoint,
} from "./grammar.js";
export interface HelpResponse {
  answer: string;
  source: "curriculum" | "remote_ai";
  providerAvailable: boolean;
}
