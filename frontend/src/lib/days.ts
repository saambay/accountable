/** The computer's own date, such as 2026-06-01. */
export function today(): string {
  return daysFromToday(0)
}

export function daysFromToday(days: number): string {
  const now = new Date()
  // Counted in UTC, where every day has 24 hours.
  const day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days))
  return day.toISOString().slice(0, 10)
}
