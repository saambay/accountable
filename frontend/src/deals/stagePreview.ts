import type { Deal } from '@/api/types'
import { daysFromToday, today } from '@/lib/days'
import { isClosed, USUAL_PROBABILITY, type Stage } from '@/lib/stages'

const USUAL_DAYS_TO_CLOSE = 30

export type StageFields = Pick<Deal, 'stage' | 'probability' | 'close_date'>
type Shown = Pick<Deal, 'stage' | 'close_date'>
export type SavedDeal = StageFields & Pick<Deal, 'expected_close_date'>

export function usualCloseDate(): string {
  return daysFromToday(USUAL_DAYS_TO_CLOSE)
}

/**
 * What the deal form shows when a stage is chosen, before the backend decides.
 * @param saved the deal before it was edited, or null for a new one
 * @param shown what the form shows now
 * @param lastOpenDate the date the form last showed at an open stage, if it has shown one
 */
export function previewStage(
  saved: SavedDeal | null,
  shown: Shown,
  stage: Stage,
  lastOpenDate: string | null = null,
): StageFields {
  const isSavedStage = saved?.stage === stage
  return {
    stage,
    probability: isSavedStage ? saved.probability : USUAL_PROBABILITY[stage],
    close_date: isClosed(stage) ? closedDate(saved, stage) : openDate(saved, shown, lastOpenDate),
  }
}

function closedDate(saved: SavedDeal | null, stage: Stage): string {
  return saved?.stage === stage ? saved.close_date : today()
}

function openDate(saved: SavedDeal | null, shown: Shown, lastOpenDate: string | null): string {
  if (!isClosed(shown.stage)) return shown.close_date
  const expected = saved && (isClosed(saved.stage) ? saved.expected_close_date : saved.close_date)
  // An emptied date box holds '', which isn't a date to go back to.
  return lastOpenDate || expected || usualCloseDate()
}
