import { useEffect, useState } from "react";
import {
  BookOpen,
  ClockCounterClockwise,
  Exam,
  FolderOpen,
  Gear,
  House,
  PawPrint,
  PencilLine,
  SquaresFour,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react";
import type { Locale } from "../../../../packages/contracts/index.js";
import type { CopyKey } from "../i18n.js";

export type DockTabSpec = readonly [string, CopyKey, typeof House];

export const SHELL_DOCK_ICON_SIZE = 20;
export const SHELL_POPOVER_ICON_SIZE = 20;
export const SHELL_MENU_ICON = SquaresFour;

export const SHELL_PRIMARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["pet", "pet", PawPrint],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
];

export const SHELL_SECONDARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["practice", "practice", UsersThree],
  ["history", "history", ClockCounterClockwise],
  ["rankings", "ranking", Trophy],
  ["settings", "settings", Gear],
];

export const SHELL_POPOVER_SECONDARY_ITEMS: readonly DockTabSpec[] = [
  ["exams", "examGoal", Exam],
  ...SHELL_SECONDARY_DOCK_ITEMS,
];

export const SHELL_ALL_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["home", "home", House],
  ["courses", "courses", BookOpen],
  ["pet", "pet", PawPrint],
  ["practice", "practice", UsersThree],
  ["workshop", "games", PencilLine],
  ["library", "library", FolderOpen],
  ["exams", "examGoal", Exam],
  ["history", "history", ClockCounterClockwise],
  ["rankings", "ranking", Trophy],
  ["settings", "settings", Gear],
];

export const SHELL_SECONDARY_ROUTE_SET = new Set([
  "mock-exams",
  "exams",
  "practice",
  "history",
  "rankings",
  "settings",
  "admin",
]);

export function resolveDockRouteLabel(
  route: string,
  labelKey: CopyKey,
  locale: Locale,
  t: (key: CopyKey) => string,
): string {
  if (route === "workshop") {
    return locale === "vi"
      ? "Xưởng viết"
      : locale === "zh"
        ? "书写工坊"
        : "Workshop";
  }
  if (route === "mock-exams" || route === "exams") {
    return locale === "vi"
      ? "Luyện thi"
      : locale === "zh"
        ? "模拟考试"
        : "Mock Exams";
  }
  return t(labelKey);
}

export function usePetAttentionCount(): number {
  const [petAttention, setPetAttention] = useState<number>(() => {
    try {
      return (
        (window as unknown as { __polyglotPetAttention?: number })
          .__polyglotPetAttention ?? 0
      );
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const onPet = (ev: Event) => {
      const detail = (ev as CustomEvent<{ count?: number }>).detail;
      setPetAttention(detail?.count ?? 0);
    };
    window.addEventListener("polyglot:pet-attention", onPet);
    return () => window.removeEventListener("polyglot:pet-attention", onPet);
  }, []);

  return petAttention;
}
