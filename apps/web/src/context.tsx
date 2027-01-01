import { createContext, useContext } from "react";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
  UserPreferences,
} from "../../../packages/contracts/index.js";
import type { ThemePreset } from "./theme.js";
import type { CopyKey } from "./i18n.js";
import type { OnboardingMode } from "./onboarding-state.js";

export type AppContextValue = {
  locale: Locale;
  t: (key: CopyKey) => string;
  user: User;
  isGuest?: boolean;
  adminNetworkAllowed?: boolean;
  updateUser: (user: User) => void;
  go: (path: string) => void;
  refresh: () => void;
  revision: number;
  themeMode?: ThemeMode;
  changeTheme?: (value: ThemeMode) => Promise<void>;
  themePreset?: ThemePreset;
  changeThemePreset?: (value: ThemePreset) => void;
  presentationMode?: PresentationMode;
  changePresentationMode?: (value: PresentationMode) => Promise<void>;
  preferencesBusy?: boolean;
  savePreferences?: (value: UserPreferences) => Promise<void>;
  setExamMode?: (
    active: boolean,
    meta?: { attemptId?: string; attemptKind?: "placement" | "mock" | "checkpoint" },
  ) => void;
  studyFocus?: boolean;
  setStudyFocus?: (active: boolean) => void;
  activeCourseLanguage?: string;
  setActiveCourseLanguage?: (lang: string) => void;
  streakDays?: number;
  onboardingMode?: OnboardingMode;
  completedZeroStartLessons?: number;
  beginnerDisclosureActive?: boolean;
  changeOnboardingMode?: (value: OnboardingMode) => void;
  setCompletedZeroStartLessons?: (count: number) => void;
};
export const AppContext = createContext<AppContextValue | null>(null);
export const useApp = () => useContext(AppContext)!;
