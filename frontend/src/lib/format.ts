import { daysFromToday, today, toTimeBox } from './days'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const shortDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
})
const wholeNumber = new Intl.NumberFormat('en-US')
// A date without a time is read as midnight UTC, so it has to be shown in UTC too.
const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const localDay = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
const localTime = new Intl.DateTimeFormat('en-US', { timeStyle: 'short' })
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
const moment = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function formatMoney(value: number): string {
  return dollars.format(value)
}

/** Money on a chart's axis, where there's no room for all of it, such as $1.2M. */
export function formatAxisMoney(value: number): string {
  return shortDollars.format(value)
}

/** @param yearAndMonth such as 2026-06, which is shown as Jun 2026 */
export function formatMonth(yearAndMonth: string): string {
  return month.format(new Date(yearAndMonth))
}

/** @param date such as 2026-06-01 */
export function formatDay(date: string): string {
  return day.format(new Date(date))
}

/** @param time such as 2026-06-01T14:30:00Z, which is shown at this computer's own time */
export function formatMoment(time: string): string {
  return moment.format(new Date(time))
}

/** When something that's already happened did, with the time if it was today or yesterday. */
export function formatRecent(time: string): string {
  const happened = new Date(time)
  const date = toTimeBox(happened).slice(0, 10)
  if (date === today()) return `Today, ${localTime.format(happened)}`
  if (date === daysFromToday(-1)) return `Yesterday, ${localTime.format(happened)}`
  return localDay.format(happened)
}

/** Such as Monday, June 1. */
export function formatWeekday(time: Date): string {
  return weekday.format(time)
}

/** The part of a web address that people recognize. */
export function formatWebsite(address: string): string {
  return address.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${wholeNumber.format(count)} ${count === 1 ? one : many}`
}
