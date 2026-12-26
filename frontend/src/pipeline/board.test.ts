import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { aDeal } from '@/test/records'
import { STAGES, type Stage } from '@/lib/stages'
import { moveCard, openShares, placeOf, placeOver, putCard, type Board } from './board'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 15, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

/** A board with a card for each number, in order from the top of its column. */
function aBoard(columns: Partial<Record<Stage, number[]>>): Board {
  return STAGES.map((stage) => ({
    stage,
    deals: (columns[stage] ?? []).map((id) => aDeal({ id, stage })),
  }))
}

function ids(board: Board, stage: Stage): number[] {
  return board.find((column) => column.stage === stage)?.deals.map(({ id }) => id) ?? []
}

function card(board: Board, id: number) {
  return board.flatMap(({ deals }) => deals).find((deal) => deal.id === id)
}

test.each([
  [1, [9, 1, 2]],
  [2, [1, 9, 2]],
  [null, [1, 2, 9]],
])('a card can go above card %s in another column', (beforeId, order) => {
  const board = moveCard(aBoard({ New: [9], Proposal: [1, 2] }), { id: 9, stage: 'Proposal', beforeId })

  expect(ids(board, 'Proposal')).toEqual(order)
  expect(ids(board, 'New')).toEqual([])
})

test.each([
  [4, 1, [4, 1, 2, 3]],
  [1, 4, [2, 3, 1, 4]],
  [1, null, [2, 3, 4, 1]],
  [2, 3, [1, 2, 3, 4]],
])('card %i can go above card %s in its own column', (id, beforeId, order) => {
  expect(ids(moveCard(aBoard({ New: [1, 2, 3, 4] }), { id, stage: 'New', beforeId }), 'New')).toEqual(order)
})

test('a move changes nothing on the board it started from', () => {
  const board = aBoard({ New: [1, 2] })

  moveCard(board, { id: 1, stage: 'Won', beforeId: null })

  expect(board).toEqual(aBoard({ New: [1, 2] }))
})

test('a card goes to the end when the one it was dropped above has gone', () => {
  expect(ids(moveCard(aBoard({ New: [1], Won: [2, 3] }), { id: 1, stage: 'Won', beforeId: 99 }), 'Won')).toEqual([
    2, 3, 1,
  ])
})

test('moving a card that has gone changes nothing', () => {
  const board = aBoard({ New: [1] })

  expect(moveCard(board, { id: 99, stage: 'Won', beforeId: null })).toBe(board)
})

test('a move within a column keeps a probability set by hand', () => {
  const board = moveCard(aBoard({ Proposal: [1, 2] }), { id: 2, stage: 'Proposal', beforeId: 1 })

  expect(card(board, 2)?.probability).toBe(60)
})

test('a new stage brings its usual probability, and winning closes the deal today', () => {
  const late = aDeal({ id: 1, stage: 'New', close_date: '2026-06-01', is_late: true })
  const board = putCard(aBoard({}), late, null)

  const qualified = moveCard(board, { id: 1, stage: 'Qualified', beforeId: null })
  expect(card(qualified, 1)).toMatchObject({
    stage: 'Qualified',
    probability: 25,
    close_date: '2026-06-01',
    is_late: true,
  })

  const won = moveCard(board, { id: 1, stage: 'Won', beforeId: null })
  expect(card(won, 1)).toMatchObject({ stage: 'Won', probability: 100, close_date: '2026-06-15', is_late: false })
})

test('a deal won by mistake gets its date back, and is late again if it was', () => {
  const late = aDeal({ id: 1, stage: 'New', close_date: '2026-06-01', is_late: true })
  const won = moveCard(putCard(aBoard({}), late, null), { id: 1, stage: 'Won', beforeId: null })
  const lost = moveCard(won, { id: 1, stage: 'Lost', beforeId: null })

  const reopened = moveCard(lost, { id: 1, stage: 'New', beforeId: null })

  expect(card(reopened, 1)).toMatchObject({ close_date: '2026-06-01', expected_close_date: null, is_late: true })
})

test('the place of a card is its stage and the card below it', () => {
  const board = aBoard({ New: [1, 2] })

  expect(placeOf(board, 1)).toEqual({ stage: 'New', beforeId: 2 })
  expect(placeOf(board, 2)).toEqual({ stage: 'New', beforeId: null })
  expect(placeOf(board, 99)).toBeNull()
})

test.each([
  // In its own column, a card takes the place of the one it's over.
  [{ id: 1, over: 3, isBelow: false }, 4],
  [{ id: 1, over: 4, isBelow: false }, null],
  [{ id: 4, over: 2, isBelow: true }, 2],
  [{ id: 2, over: 2, isBelow: false }, 3],
  // Coming from another column, it goes above or below the one it's over.
  [{ id: 9, over: 2, isBelow: false }, 2],
  [{ id: 9, over: 2, isBelow: true }, 3],
  [{ id: 9, over: 4, isBelow: true }, null],
  // Over the column itself, it goes at the end.
  [{ id: 9, over: null, isBelow: false }, null],
])('where a card would land: %o', ({ id, over, isBelow }, beforeId) => {
  const board = aBoard({ New: [1, 2, 3, 4], Lost: [9] })

  expect(placeOver(board, id, { stage: 'New', id: over }, isBelow)).toEqual({ stage: 'New', beforeId })
})

test('each open stage has its share of the open value, and an empty one has none', () => {
  const board = [
    { stage: 'New' as const, deals: [aDeal({ value: 1000 })] },
    { stage: 'Qualified' as const, deals: [aDeal({ value: 1500 }), aDeal({ value: 500 })] },
    { stage: 'Proposal' as const, deals: [] },
    { stage: 'Won' as const, deals: [aDeal({ value: 9000 })] },
  ]

  expect(openShares(board)).toEqual([
    { stage: 'New', value: 1000, percent: 33 },
    { stage: 'Qualified', value: 2000, percent: 67 },
  ])
  expect(openShares([])).toEqual([])
})
