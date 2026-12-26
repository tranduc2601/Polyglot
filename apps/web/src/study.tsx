export { readCursorTrailEnabled } from "./shell/StarCursorTrail.js";
export { ThemePresetPicker } from "./theme-preset-picker.js";
export {
  type EnrollmentFocus,
  ENROLLMENT_FOCUS_CONFIG,
} from "./enrollment-focus.js";
export { Dashboard } from "./study/dashboard-page.js";
export { Catalog } from "./study/catalog-page.js";
export { CoursePage } from "./study/course-page.js";
export { History } from "./study/history-page.js";
export {
  CURSOR_TRAIL_STORAGE_KEY,
  CURSOR_TRAIL_CHANGE_EVENT,
  writeCursorTrailEnabled,
  CursorTrailToggle,
  AdminMfaSection,
  AccountDeleteDisclosure,
  Settings,
} from "./study/settings-page.js";

export const STUDY_ROUTE_TOKENS = {
  primaryHeroCta: "primary-hero-cta",
  streakPill: "streak-pill",
  enrollmentFocusSelector: "enrollment-focus-selector",
  focusPillPrefix: "focus-pill-",
  deckRecommendationsBanner: "deck-recommendations-banner",
  dashboardPetChip: "dashboard-pet-chip",
  lessonSearchInput: "lesson-search-input",
  lessonSearchHitCta: "lesson-search-hit-cta",
  courseEnrollCustomizeHint:
    "Enroll to customize explanation language and phonetic cues.",
} as const;
