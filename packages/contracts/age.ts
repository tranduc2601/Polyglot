export const MIN_BIRTH_AGE_YEARS = 13;
export const MAX_BIRTH_AGE_YEARS = 120;
export const COMMUNITY_MIN_AGE_YEARS = 16;

function shiftUtcYearsIso(today: Date, yearsAgo: number): string {
  const year = today.getUTCFullYear() - yearsAgo;
  const month = today.getUTCMonth() + 1;
  const day = today.getUTCDate();
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfMonth);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function getBirthDateBounds(today = new Date()): {
  min: string;
  max: string;
} {
  return {
    min: shiftUtcYearsIso(today, MAX_BIRTH_AGE_YEARS),
    max: shiftUtcYearsIso(today, MIN_BIRTH_AGE_YEARS),
  };
}

export function isValidBirthDate(value: string, today = new Date()): boolean {
  if (!Number.isFinite(today.getTime())) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return false;
  }
  const { min, max } = getBirthDateBounds(today);
  return value >= min && value <= max;
}

export function isEligibleForCommunity(
  dob: string | null | undefined,
  now = new Date(),
): boolean {
  if (typeof dob !== "string" || !Number.isFinite(now.getTime())) return false;
  if (!isValidBirthDate(dob, now)) return false;
  return dob <= shiftUtcYearsIso(now, COMMUNITY_MIN_AGE_YEARS);
}
