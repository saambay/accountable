import { expect, test } from 'vitest'
import { expectedRevenue, totalValue } from './revenue'

const deals = (...pairs: [value: number, probability: number][]) =>
  pairs.map(([value, probability]) => ({ value, probability }))

// The same cases as backend/tests/test_dashboard.py, so the board and the dashboard agree.
test.each([
  [deals(), 0],
  [deals([1, 50]), 1],
  [deals([1, 49]), 0],
  [deals([1, 25], [1, 25]), 1],
  [deals([3, 50]), 2],
  [deals([999_999_999_999, 99]), 989_999_999_999],
])('expected revenue is added up and then rounded, with halves up: case %#', (listed, expected) => {
  expect(expectedRevenue(listed)).toBe(expected)
})

test('the total value is every value added up', () => {
  expect(totalValue(deals([10_000, 10], [20_000, 60]))).toBe(30_000)
  expect(totalValue([])).toBe(0)
})
