import React, { useEffect, useState } from "react";
import type { Locale } from "../../../../packages/contracts/index.js";
import { AppIcon, type AppIconName } from "../app-icons.js";
import type { CopyKey } from "../i18n.js";

export interface DockIconProps {
  size?: number | string;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

export type DockIconComponent = React.FC<DockIconProps>;
export type DockTabSpec = readonly [string, CopyKey, DockIconComponent];

export const SHELL_DOCK_ICON_SIZE = 20;
export const SHELL_POPOVER_ICON_SIZE = 20;

function makeDockIcon(name: AppIconName): DockIconComponent {
  return function DockSvgIcon({
    size = SHELL_DOCK_ICON_SIZE,
    weight,
    className,
    ...rest
  }: DockIconProps) {
    return React.createElement(AppIcon, {
      name,
      size,
      strokeWidth: weight === "bold" || weight === "fill" ? 2 : 1.75,
      className,
      ...rest,
    });
  };
}

const HomeIcon = makeDockIcon("home");
const BookOpenIcon = makeDockIcon("book-open");
const PawPrintIcon = makeDockIcon("paw-print");
const PencilLineIcon = makeDockIcon("pencil");
const FolderOpenIcon = makeDockIcon("folder-open");
const UsersIcon = makeDockIcon("users");
const HistoryIcon = makeDockIcon("history");
const TrophyIcon = makeDockIcon("trophy");
const SettingsIcon = makeDockIcon("settings");
const ExamIcon = makeDockIcon("exam");
export const SHELL_MENU_ICON: DockIconComponent = makeDockIcon("squares-four");

export const SHELL_PRIMARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["home", "home", HomeIcon],
  ["courses", "courses", BookOpenIcon],
  ["pet", "pet", PawPrintIcon],
  ["workshop", "games", PencilLineIcon],
  ["library", "library", FolderOpenIcon],
];

export const SHELL_SECONDARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["practice", "practice", UsersIcon],
  ["history", "history", HistoryIcon],
  ["rankings", "ranking", TrophyIcon],
  ["settings", "settings", SettingsIcon],
];

export const SHELL_POPOVER_SECONDARY_ITEMS: readonly DockTabSpec[] = [
  ["exams", "examGoal", ExamIcon],
  ...SHELL_SECONDARY_DOCK_ITEMS,
];

export const SHELL_ALL_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["home", "home", HomeIcon],
  ["courses", "courses", BookOpenIcon],
  ["pet", "pet", PawPrintIcon],
  ["practice", "practice", UsersIcon],
  ["workshop", "games", PencilLineIcon],
  ["library", "library", FolderOpenIcon],
  ["exams", "examGoal", ExamIcon],
  ["history", "history", HistoryIcon],
  ["rankings", "ranking", TrophyIcon],
  ["settings", "settings", SettingsIcon],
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
