export function studyDays(serverTime: string, timeZone: string): string[] {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date(serverTime))
      .map(({ type, value }) => [type, value]),
  );
  const today = new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`);
  return Array.from({ length: 28 }, (_, index) => {
    const day = new Date(today);
    day.setUTCDate(day.getUTCDate() - (27 - index));
    return day.toISOString().slice(0, 10);
  });
}

export const DAILY_GOAL_LESSONS = 3;

export function heatmapLevelColor(intensity: 0 | 1 | 2 | 3 | 4): string {
  switch (intensity) {
    case 4:
      return "#059669";
    case 3:
      return "#10B981";
    case 2:
      return "#34D399";
    case 1:
      return "#A7F3D0";
    default:
      return "var(--border)";
  }
}
