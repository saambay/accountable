import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { previewStage, type SavedDeal, type StageFields } from './stagePreview'

const TODAY = '2026-06-15'
const IN_30_DAYS = '2026-07-15'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 15, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

const open: SavedDeal = { stage: 'Proposal', probability: 60, close_date: '2026-08-01', expected_close_date: null }
const won: SavedDeal = { stage: 'Won', probability: 100, close_date: '2026-05-01', expected_close_date: '2026-04-20' }

/** Chooses one stage after another in the form, as a person might. */
function choose(saved: SavedDeal | null, start: StageFields, ...stages: StageFields['stage'][]): StageFields {
  return stages.reduce((shown, stage) => previewStage(saved, shown, stage), start)
}

test.each([
  ['New', 10],
  ['Qualified', 25],
  ['Negotiation', 75],
] as const)('an open deal moved to %s gets its usual probability and keeps its date', (stage, probability) => {
  expect(choose(open, open, stage)).toEqual({ stage, probability, close_date: '2026-08-01' })
})

test('an open deal that is won or lost closes today', () => {
  expect(choose(open, open, 'Won')).toEqual({ stage: 'Won', probability: 100, close_date: TODAY })
  expect(choose(open, open, 'Lost')).toEqual({ stage: 'Lost', probability: 0, close_date: TODAY })
})

test('a won deal that is lost closes today', () => {
  expect(choose(won, won, 'Lost')).toEqual({ stage: 'Lost', probability: 0, close_date: TODAY })
})

test('a closed deal that is opened again gets back the date it was expected to close', () => {
  expect(choose(won, won, 'Negotiation')).toEqual({ stage: 'Negotiation', probability: 75, close_date: '2026-04-20' })
})

test('a closed deal with no date to go back to gets 30 days from today', () => {
  const addedAsWon = { ...won, expected_close_date: null }

  expect(choose(addedAsWon, addedAsWon, 'New').close_date).toBe(IN_30_DAYS)
})

test('going back to the stage a deal already has undoes the change', () => {
  expect(choose(open, open, 'Won', 'Proposal')).toEqual({
    stage: 'Proposal',
    probability: 60,
    close_date: '2026-08-01',
  })
  expect(choose(won, won, 'New', 'Won')).toEqual({ stage: 'Won', probability: 100, close_date: '2026-05-01' })
})

test('a date chosen in the form is kept while the deal stays open', () => {
  const typed = { ...open, close_date: '2026-09-09' }

  expect(choose(open, typed, 'Negotiation').close_date).toBe('2026-09-09')
  expect(choose(open, typed, 'Negotiation', 'Proposal').close_date).toBe('2026-09-09')
})

test('a new deal takes the usual date for each stage', () => {
  const start: StageFields = { stage: 'New', probability: 10, close_date: IN_30_DAYS }

  expect(choose(null, start, 'Proposal')).toEqual({ stage: 'Proposal', probability: 50, close_date: IN_30_DAYS })
  expect(choose(null, start, 'Won')).toEqual({ stage: 'Won', probability: 100, close_date: TODAY })
  expect(choose(null, start, 'Won', 'Qualified')).toEqual({
    stage: 'Qualified',
    probability: 25,
    close_date: IN_30_DAYS,
  })
})
