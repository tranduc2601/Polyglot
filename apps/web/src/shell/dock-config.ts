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
const GrammarIcon = makeDockIcon("layers");
const ReviewIcon = makeDockIcon("cards");
const PawPrintIcon = makeDockIcon("paw-print");
const PencilLineIcon = makeDockIcon("pencil");
const FolderOpenIcon = makeDockIcon("folder-open");
const UsersIcon = makeDockIcon("users");
const HistoryIcon = makeDockIcon("history");
const TrophyIcon = makeDockIcon("trophy");
const SettingsIcon = makeDockIcon("settings");
const ExamIcon = makeDockIcon("exam");
const MyDocsIcon = makeDockIcon("book");
export const SHELL_MENU_ICON: DockIconComponent = makeDockIcon("squares-four");

export const SHELL_PRIMARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["home", "home", HomeIcon],
  ["courses", "courses", BookOpenIcon],
  ["grammar", "reading", GrammarIcon],
  ["srs", "review", ReviewIcon],
];

export const SHELL_SECONDARY_DOCK_ITEMS: readonly DockTabSpec[] = [
  ["library", "library", FolderOpenIcon],
  ["workshop", "games", PencilLineIcon],
  ["practice", "practice", UsersIcon],
  ["rankings", "ranking", TrophyIcon],
  ["pet", "pet", PawPrintIcon],
  ["history", "history", HistoryIcon],
  ["settings", "settings", SettingsIcon],
];

export const SHELL_POPOVER_SECONDARY_ITEMS: readonly DockTabSpec[] = [
  ["srs", "review", ReviewIcon],
  ["exams", "examGoal", ExamIcon],
  ["library/my-docs", "myDocs", MyDocsIcon],
  ...SHELL_SECONDARY_DOCK_ITEMS,
];

export const SHELL_ALL_DOCK_ITEMS: readonly DockTabSpec[] = [
  ...SHELL_PRIMARY_DOCK_ITEMS,
  ...SHELL_POPOVER_SECONDARY_ITEMS,
];

export const SHELL_SECONDARY_ROUTE_SET = new Set([
  "library",
  "library/my-docs",
  "workshop",
  "pet",
  "mock-exams",
  "exams",
  "practice",
  "history",
  "rankings",
  "settings",
  "admin",
]);

export function resolvePracticeMoreLabel(locale: Locale): string {
  if (locale === "vi") return "Luyện thêm";
  if (locale === "zh") return "更多练习";
  return "Practice More";
}

export function resolveDockRouteLabel(
  route: string,
  labelKey: CopyKey,
  locale: Locale,
  t: (key: CopyKey) => string,
): string {
  if (route === "grammar") {
    return locale === "vi"
      ? "Ngữ pháp"
      : locale === "zh"
        ? "语法"
        : "Grammar";
  }
  if (route === "srs") {
    return locale === "vi"
      ? "Ôn tập"
      : locale === "zh"
        ? "复习"
        : "Review";
  }
  if (route === "workshop") {
    return locale === "vi"
      ? "Luyện viết"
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

export function resolvePopoverRouteLabel(
  route: string,
  labelKey: CopyKey,
  locale: Locale,
  t: (key: CopyKey) => string,
): string {
  if (route === "srs") {
    return locale === "vi"
      ? "Ôn tập SRS"
      : locale === "zh"
        ? "间隔复习"
        : "SRS Review";
  }
  return resolveDockRouteLabel(route, labelKey, locale, t);
}

const prefetchedRoutes = new Set<string>();

export function prefetchRouteChunk(route: string): void {
  const key = (route || "").split("/")[0] || "home";
  if (prefetchedRoutes.has(key)) return;
  prefetchedRoutes.add(key);
  switch (key) {
    case "home":
    case "dashboard":
      void import("../study/dashboard-page.js").catch(() => {});
      break;
    case "courses":
      void import("../study/catalog-page.js").catch(() => {});
      break;
    case "grammar":
      void import("../grammar-hub.js").catch(() => {});
      break;
    case "srs":
    case "study":
    case "study-plan":
    case "daily-study-plan":
      void import("../daily-study-plan.js").catch(() => {});
      break;
    case "library":
      void import("../library.js").catch(() => {});
      break;
    case "exams":
    case "mock-exams":
      void import("../mock-exams.js").catch(() => {});
      break;
    case "workshop":
      void import("../workshop.js").catch(() => {});
      break;
    case "practice":
    case "rankings":
      void import("../community.js").catch(() => {});
      break;
    case "pet":
      void import("../pet.js").catch(() => {});
      break;
    case "history":
      void import("../study/history-page.js").catch(() => {});
      break;
    case "settings":
      void import("../study/settings-page.js").catch(() => {});
      break;
    case "clinic":
      void import("../mistake-clinic.js").catch(() => {});
      break;
    default:
      break;
  }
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
