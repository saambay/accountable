import { afterEach, expect, test, vi } from 'vitest'
import { formatMoney, formatWebsite, plural } from './format'

const timeZone = process.env.TZ

afterEach(() => {
  process.env.TZ = timeZone
})

test.each([
  [0, '$0'],
  [950, '$950'],
  [12500, '$12,500'],
  [999_999_999_999, '$999,999,999,999'],
])('%i dollars is shown as %s', (dollars, shown) => {
  expect(formatMoney(dollars)).toBe(shown)
})

test.each(['Pacific/Pago_Pago', 'America/Los_Angeles', 'UTC', 'Pacific/Kiritimati'])(
  "a date doesn't shift by a day in %s",
  async (zone) => {
    process.env.TZ = zone
    vi.resetModules() // The formatter is made when its file loads.
    const { formatDay } = await import('./format')

    expect(formatDay('2026-06-01')).toBe('Jun 1, 2026')
    expect(formatDay('2026-12-31')).toBe('Dec 31, 2026')
  },
)

test("a moment is shown at this computer's own time", async () => {
  process.env.TZ = 'America/New_York'
  vi.resetModules()
  const { formatMoment } = await import('./format')

  // Some versions of the browser put a narrow space before PM.
  expect(formatMoment('2026-06-13T01:30:00Z').replace(/\s/g, ' ')).toBe('Jun 12, 2026, 9:30 PM')
})

test.each([
  ['https://acme.com', 'acme.com'],
  ['https://acme.com/', 'acme.com'],
  ['HTTP://www.acme.com', 'www.acme.com'],
  ['https://acme.com/about/', 'acme.com/about'],
])('the website %s is shown as %s', (address, shown) => {
  expect(formatWebsite(address)).toBe(shown)
})

test('words agree with their number', () => {
  expect(plural(1, 'contact')).toBe('1 contact')
  expect(plural(3, 'contact')).toBe('3 contacts')
  expect(plural(2, 'activity', 'activities')).toBe('2 activities')
  expect(plural(1200, 'deal')).toBe('1,200 deals')
})
