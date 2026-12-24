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

/** A moment as a date and time box holds it: this computer's own time, to the minute. */
export function toTimeBox(moment: string | Date): string {
  const time = new Date(moment)
  const twoDigits = (part: number): string => String(part).padStart(2, '0')
  const day = [time.getFullYear(), twoDigits(time.getMonth() + 1), twoDigits(time.getDate())].join('-')
  return `${day}T${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`
}

/** @param typed such as 2026-06-01T14:30, at this computer's own time */
export function fromTimeBox(typed: string): string {
  return new Date(typed).toISOString()
}
