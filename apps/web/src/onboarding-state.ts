export type OnboardingMode = "zero_start" | "standard";

export const ZERO_START_COURSE_IDS = new Set([
  "en-a0-survival",
  "zh-hsk0-survival",
  "vi-a0-survival",
]);

export const ZERO_START_UNLOCK_THRESHOLD = 5;
export const ONBOARDING_STORAGE_KEY_PREFIX = "polyglot_onboarding_mode:";

export interface DisclosureVisibility {
  beginnerOnly: boolean;
  showMockExams: boolean;
  showEloArena: boolean;
  showVaultAdvancedC1C2: boolean;
  showUnlockAllButton: boolean;
  hiddenRoutes: Set<string>;
}

export function isOnboardingMode(value: unknown): value is OnboardingMode {
  return value === "zero_start" || value === "standard";
}

export function onboardingStorageKey(userId?: string | null): string {
  return `${ONBOARDING_STORAGE_KEY_PREFIX}${userId || "anon"}`;
}

export function readOnboardingMode(
  userId?: string | null,
  storage: Pick<Storage, "getItem"> | null | undefined =
    typeof localStorage !== "undefined" ? localStorage : null,
): OnboardingMode {
  if (!storage) return "zero_start";
  try {
    const raw = storage.getItem(onboardingStorageKey(userId));
    return isOnboardingMode(raw) ? raw : "zero_start";
  } catch {
    return "zero_start";
  }
}

export function writeOnboardingMode(
  userId: string | null | undefined,
  mode: OnboardingMode,
  storage: Pick<Storage, "setItem"> | null | undefined =
    typeof localStorage !== "undefined" ? localStorage : null,
): void {
  if (!storage || !isOnboardingMode(mode)) return;
  try {
    storage.setItem(onboardingStorageKey(userId), mode);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function countCompletedZeroStartLessons(
  enrollments?:
    | readonly {
        courseId: string;
        completedLessons?: readonly string[];
      }[]
    | null,
): number {
  if (!enrollments?.length) return 0;
  const completed = new Set<string>();
  for (const enrollment of enrollments) {
    if (!ZERO_START_COURSE_IDS.has(enrollment.courseId)) continue;
    for (const lessonId of enrollment.completedLessons ?? []) {
      completed.add(lessonId);
    }
  }
  return completed.size;
}

export function isBeginnerDisclosureActive(input: {
  onboardingMode: OnboardingMode;
  completedZeroStartLessons: number;
}): boolean {
  return (
    input.onboardingMode === "zero_start" &&
    input.completedZeroStartLessons < ZERO_START_UNLOCK_THRESHOLD
  );
}

export function disclosureVisibility(input: {
  onboardingMode: OnboardingMode;
  completedZeroStartLessons: number;
}): DisclosureVisibility {
  const beginnerOnly = isBeginnerDisclosureActive(input);
  return {
    beginnerOnly,
    showMockExams: !beginnerOnly,
    showEloArena: !beginnerOnly,
    showVaultAdvancedC1C2: !beginnerOnly,
    showUnlockAllButton: beginnerOnly,
    hiddenRoutes: beginnerOnly
      ? new Set(["mock-exams", "rankings"])
      : new Set<string>(),
  };
}

export function shouldShowNavRoute(
  route: string,
  visibility: DisclosureVisibility,
): boolean {
  return !visibility.hiddenRoutes.has(route);
}

export function unlockAllFeaturesLabel(
  locale: "vi" | "en" | "zh" | string,
): string {
  if (locale === "vi") return "Mở toàn bộ tính năng";
  if (locale === "zh") return "解锁全部高级功能";
  return "Unlock all features";
}
