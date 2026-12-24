import React from "react";
import type {
  Course,
  Enrollment,
  Locale,
} from "../../../../packages/contracts/index.js";
import { text } from "../i18n.js";
import { AppIcon } from "../app-icons.js";
import {
  type EnrollmentFocus,
  ENROLLMENT_FOCUS_CONFIG,
} from "../enrollment-focus.js";

export { type EnrollmentFocus, ENROLLMENT_FOCUS_CONFIG };

export const EMPTY_RECOMMENDATIONS: never[] = [];

export type DashboardData = {
  enrollments: Enrollment[];
  completed: number;
  studySessions: number;
  streak: number;
  dueReview: number;
  streakTimezone: string;
  activeDays: string[];
  serverTime: string;
};

export function courseLevelRank(level: string): number {
  const norm = level.trim().toLowerCase();
  if (norm === "a0" || norm === "hsk 0" || norm === "hsk0") return -1;
  if (norm === "foundation") return 0;
  if (norm === "a1") return 1;
  if (norm === "a2") return 2;
  if (norm === "b1") return 3;
  if (norm === "b2") return 4;
  if (norm === "c1") return 5;
  if (norm === "c2") return 6;
  const hskRange = norm.match(/(?:hsk|chinese)\s*(\d+)/i);
  if (hskRange) return Number(hskRange[1]);
  return 99;
}

export function formatCourseLevelLabel(level: string, locale: Locale): string {
  const norm = level.trim();
  if (norm.toLowerCase() === "foundation") {
    return locale === "vi" ? "Nền tảng" : locale === "zh" ? "基础入门" : "Foundation";
  }
  const chMatch = norm.match(/^Chinese\s+(\d+(?:-\d+)?)$/i);
  if (chMatch) return `HSK ${chMatch[1]}`;
  return norm;
}

export function formatMasteryStepTitle(course: Course, locale: Locale): string {
  const raw = text(course.title, locale).trim();
  if (raw.includes(":") || raw.includes("：")) return raw;
  const lvl = course.level.trim().toUpperCase();
  if (lvl === "B1") {
    return locale === "vi"
      ? `${raw}: giao tiếp tự tin`
      : locale === "zh"
        ? `${raw}：流利对话与核心表达`
        : `${raw}: confident conversation`;
  }
  if (lvl === "B2") {
    return locale === "vi"
      ? `${raw}: tranh luận & đọc hiểu`
      : locale === "zh"
        ? `${raw}：深度阅读与观点讨论`
        : `${raw}: debate & critical reading`;
  }
  return raw;
}

export const renderFocusIcon = (id: EnrollmentFocus) => {
  switch (id) {
    case "smart_auto":
      return <AppIcon name="zap" tone="sapphire" size={15} />;
    case "communication":
      return <AppIcon name="mic" tone="rose" size={15} />;
    case "academic":
      return <AppIcon name="book-open" tone="sapphire" size={15} />;
    case "exam":
      return <AppIcon name="target" tone="rose" size={15} />;
    case "workplace":
      return <AppIcon name="briefcase" tone="sapphire" size={15} />;
    default:
      return <AppIcon name="sparkles" tone="sapphire" size={15} />;
  }
};
