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
