import { AppError } from "./security.js";

export function ianaTimezone(value: string): string {
  if (typeof value !== "string" || value.length > 80 || !/^[A-Za-z][A-Za-z0-9_+./-]*$/.test(value))
    throw new AppError(400, "INVALID_TIMEZONE", "A named IANA timezone is required.");
  try { return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone; }
  catch { throw new AppError(400, "INVALID_TIMEZONE", "A named IANA timezone is required."); }
}

export function streakDate(serverTime: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en", { timeZone: ianaTimezone(timezone), calendar: "iso8601", numberingSystem: "latn", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(serverTime);
  const field = (type: string) => parts.find(part => part.type === type)!.value;
  return `${field("year")}-${field("month")}-${field("day")}`;
}

export function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
