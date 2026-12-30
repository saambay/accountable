import type {
  Active,
  Announcements,
  CollisionDetection,
  DroppableContainer,
  KeyboardCoordinateGetter,
  Over,
  UniqueIdentifier,
} from '@dnd-kit/core'
import type { SortableData } from '@dnd-kit/sortable'
import { STAGES, type Stage } from '@/lib/stages'
import type { Target } from './board'

// A card's id for dragging is its deal's number, and a column's is its stage.

const SIDEWAYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }
const UP_OR_DOWN: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 }
// The room left above a card when the page scrolls up to it.
const SCROLL_MARGIN = 24

export const INSTRUCTIONS =
  'Press Enter to open the deal. To move it, press Space, use the arrow keys, then press Space again to drop it or Escape to cancel.'

export function targetOf({ id, data }: Over): Target {
  return { stage: data.current?.stage as Stage, id: isCard(id) ? id : null }
}

export function isBelow(active: Active, over: Over): boolean {
  const { translated } = active.rect.current
  return translated !== null && middle(translated) > middle(over.rect)
}

/** Finds the column nearest the pointer, then the card in it that's level with the one being dragged. */
export const findTarget: CollisionDetection = (drag) => {
  const { collisionRect, droppableContainers, droppableRects, pointerCoordinates } = drag
  const x = pointerCoordinates?.x ?? center(collisionRect)
  const column = nearest(
    droppableContainers.filter(({ id }) => !isCard(id)),
    (container) => distance(droppableRects.get(container.id), x, center),
  )
  if (!column) return []
  const card = nearest(cardsIn(droppableContainers, column.id), (container) =>
    distance(droppableRects.get(container.id), middle(collisionRect), middle),
  )
  return [{ id: (card ?? column).id }]
}

/** Up and down move past one card at a time. Left and right go to the next column, at the same height if it has cards there. */
export const moveByKey: KeyboardCoordinateGetter = (event, { context, currentCoordinates }) => {
  const { collisionRect, droppableContainers, droppableRects, over } = context
  const down = UP_OR_DOWN[event.code]
  const right = SIDEWAYS[event.code]
  if ((!down && !right) || !collisionRect || !over) return undefined
  event.preventDefault()

  const { stage } = targetOf(over)
  const { x } = currentCoordinates
  const topFrom = (middleY: number): number => middleY - collisionRect.height / 2
  if (down) {
    const cards = cardsIn(droppableContainers.getEnabled(), stage)
    const next = cards[cards.findIndex(({ id }) => id === over.id) + down]
    const rect = next && droppableRects.get(next.id)
    return rect && { x, y: topFrom(middle(rect)) }
  }

  const nextStage = STAGES[STAGES.indexOf(stage) + (right ?? 0)]
  const column = nextStage && droppableRects.get(nextStage)
  if (!column) return undefined
  const last = cardsIn(droppableContainers.getEnabled(), nextStage).at(-1)
  const lastRect = last && droppableRects.get(last.id)
  const lowest = lastRect ? topFrom(middle(lastRect) + 1) : column.top
  const top = Math.min(currentCoordinates.y, lowest)
  return { x: column.left, y: top + scrollUpTo(top) }
}

/** dnd-kit scrolls only the way the arrow points, so going sideways to a shorter column needs this. */
function scrollUpTo(top: number): number {
  if (top >= SCROLL_MARGIN) return 0
  const before = window.scrollY
  window.scrollBy({ top: top - SCROLL_MARGIN, behavior: 'instant' })
  return before - window.scrollY
}

/** What a screen reader says while a card is moved. */
export const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${nameOf(active)}.`,
  onDragOver: ({ active, over }) => (over ? `${nameOf(active)} is over ${placeText(over)}.` : undefined),
  onDragEnd: ({ active, over }) => (over ? `Dropped ${nameOf(active)} in ${placeText(over)}.` : undefined),
  onDragCancel: ({ active }) => `${nameOf(active)} went back to where it was.`,
}

function nameOf({ data }: Active): string {
  return data.current?.name as string
}

function placeText(over: Over): string {
  const { stage, id } = targetOf(over)
  return id === null ? stage : `${stage}, place ${indexOf(over) + 1}`
}

function isCard(id: UniqueIdentifier): id is number {
  return typeof id === 'number'
}

function cardsIn(containers: DroppableContainer[], stage: UniqueIdentifier): DroppableContainer[] {
  return containers
    .filter(({ id, data }) => isCard(id) && data.current?.stage === stage)
    .toSorted((one, other) => indexOf(one) - indexOf(other))
}

function indexOf({ data }: Pick<Over, 'data'>): number {
  const { sortable } = data.current as SortableData
  return sortable.index
}

function nearest(
  containers: DroppableContainer[],
  howFar: (container: DroppableContainer) => number,
): DroppableContainer | undefined {
  let found: { container: DroppableContainer; away: number } | undefined
  for (const container of containers) {
    const away = howFar(container)
    if (!found || away < found.away) found = { container, away }
  }
  return found?.container
}

type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

function distance(rect: Box | undefined, from: number, pointOf: (rect: Box) => number): number {
  return rect ? Math.abs(pointOf(rect) - from) : Infinity
}

function center({ left, width }: Pick<Box, 'left' | 'width'>): number {
  return left + width / 2
}

function middle({ top, height }: Pick<Box, 'top' | 'height'>): number {
  return top + height / 2
}
