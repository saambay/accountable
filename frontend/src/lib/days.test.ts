import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { daysFromToday, fromTimeBox, today, toTimeBox } from './days'

const timeZone = process.env.TZ

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  process.env.TZ = timeZone
})

test("today is the computer's own date, not the date in UTC", () => {
  vi.setSystemTime(new Date('2026-06-15T02:30:00Z'))

  process.env.TZ = 'America/New_York'
  expect(today()).toBe('2026-06-14')
  process.env.TZ = 'Asia/Tokyo'
  expect(today()).toBe('2026-06-15')
})

test('counting days crosses months, years and changes of the clocks', () => {
  process.env.TZ = 'America/New_York'

  vi.setSystemTime(new Date('2026-12-15T12:00:00-05:00'))
  expect(daysFromToday(30)).toBe('2027-01-14')

  vi.setSystemTime(new Date('2026-10-25T23:30:00-04:00'))
  expect(daysFromToday(30)).toBe('2026-11-24')

  vi.setSystemTime(new Date('2028-02-01T00:30:00-05:00'))
  expect(daysFromToday(30)).toBe('2028-03-02')
})

test("a time box shows this computer's own time, and gives back the same moment", () => {
  for (const [zone, shown] of [
    ['America/New_York', '2026-06-14T22:30'],
    ['Asia/Kolkata', '2026-06-15T08:00'],
  ] as const) {
    process.env.TZ = zone
    expect(toTimeBox('2026-06-15T02:30:45Z')).toBe(shown)
    expect(fromTimeBox(shown)).toBe('2026-06-15T02:30:00.000Z')
  }
})
