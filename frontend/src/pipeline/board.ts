import type { Deal, PipelineColumn } from '@/api/types'
import { previewStage } from '@/deals/stagePreview'
import { today } from '@/lib/days'
import { totalValue } from '@/lib/revenue'
import { isClosed, type Stage } from '@/lib/stages'

export type Board = PipelineColumn[]

/** Where a card is: its column, and the card below it, or null at the end. */
export interface Place {
  stage: Stage
  beforeId: number | null
}

export interface Move extends Place {
  id: number
}

/** What a dragged card is over: another card, or null for the column itself. */
export interface Target {
  stage: Stage
  id: number | null
}

export interface Share {
  stage: Stage
  value: number
  percent: number
}

/** The board after a move, as the backend will most likely save it. */
export function moveCard(board: Board, { id, stage, beforeId }: Move): Board {
  const deal = findDeal(board, id)
  return deal ? putCard(board, atStage(deal, stage), beforeId) : board
}

/** Puts a deal in its stage's column, in place of where it was. */
export function putCard(board: Board, deal: Deal, beforeId: number | null): Board {
  return board.map((column) => {
    const others = column.deals.filter(({ id }) => id !== deal.id)
    if (column.stage === deal.stage) return { ...column, deals: insert(others, deal, beforeId) }
    return others.length === column.deals.length ? column : { ...column, deals: others }
  })
}

export function findDeal(board: Board, id: number): Deal | undefined {
  return board.flatMap(({ deals }) => deals).find((deal) => deal.id === id)
}

export function placeOf(board: Board, id: number): Place | null {
  for (const { stage, deals } of board) {
    const index = deals.findIndex((deal) => deal.id === id)
    if (index !== -1) return { stage, beforeId: deals[index + 1]?.id ?? null }
  }
  return null
}

/**
 * Where a card would land if it were dropped now.
 * @param isBelow whether it's lower than the card it's over, which matters when it comes from another column
 */
export function placeOver(board: Board, id: number, over: Target, isBelow: boolean): Place {
  const ids = board.find(({ stage }) => stage === over.stage)?.deals.map((deal) => deal.id) ?? []
  const from = ids.indexOf(id)
  const to = over.id === null ? -1 : ids.indexOf(over.id)
  if (to === -1) return { stage: over.stage, beforeId: null }
  const goesAfter = from === -1 ? isBelow : from <= to
  return { stage: over.stage, beforeId: ids[goesAfter ? to + 1 : to] ?? null }
}

/** Each open stage's share of the open value, without those that have none. */
export function openShares(board: Board): Share[] {
  const stages = openColumns(board).map(({ stage, deals }) => ({ stage, value: totalValue(deals) }))
  const total = totalValue(stages)
  return stages
    .filter(({ value }) => value > 0)
    .map(({ stage, value }) => ({ stage, value, percent: Math.round((value / total) * 100) }))
}

export function openColumns(board: Board): Board {
  return board.filter(({ stage }) => !isClosed(stage))
}

function insert(deals: Deal[], deal: Deal, beforeId: number | null): Deal[] {
  const place = deals.findIndex(({ id }) => id === beforeId)
  return place === -1 ? [...deals, deal] : [...deals.slice(0, place), deal, ...deals.slice(place)]
}

function atStage(deal: Deal, stage: Stage): Deal {
  if (deal.stage === stage) return deal
  const changes = previewStage(deal, deal, stage)
  return {
    ...deal,
    ...changes,
    expected_close_date: expectedDate(deal, stage),
    is_late: !isClosed(stage) && changes.close_date < today(),
  }
}

/** The date to go back to if the deal is opened again, which only a closed deal has. */
function expectedDate(deal: Deal, stage: Stage): string | null {
  if (!isClosed(stage)) return null
  return isClosed(deal.stage) ? deal.expected_close_date : deal.close_date
}
