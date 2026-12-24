const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const wholeNumber = new Intl.NumberFormat('en-US')
// A date without a time is read as midnight UTC, so it has to be shown in UTC too.
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const moment = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function formatMoney(value: number): string {
  return dollars.format(value)
}

/** @param date such as 2026-06-01 */
export function formatDay(date: string): string {
  return day.format(new Date(date))
}

/** @param time such as 2026-06-01T14:30:00Z, which is shown at this computer's own time */
export function formatMoment(time: string): string {
  return moment.format(new Date(time))
}

/** The part of a web address that people recognize. */
export function formatWebsite(address: string): string {
  return address.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${wholeNumber.format(count)} ${count === 1 ? one : many}`
}
