import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useCallback, useMemo, useState, type ReactElement } from 'react'
import type { Deal } from '@/api/types'
import type { Stage } from '@/lib/stages'
import { findDeal, moveCard, placeOf, placeOver, type Board, type Place } from './board'
import { CardFace } from './DealCard'
import { announcements, findTarget, INSTRUCTIONS, isBelow, moveByKey, targetOf } from './dragging'
import { StageColumn } from './StageColumn'

// How far the pointer moves before a click becomes a drag.
const DRAG_DISTANCE = { distance: 6 }
// Enter isn't here, because it opens the deal.
const KEYS = { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] }

// Drawing thousands of cards at once makes dragging one slow.
const SHOWN_AT_A_TIME = 50

interface PipelineBoardProps {
  board: Board
  onMove: (deal: Deal, place: Place) => void
  onAdd: (stage: Stage) => void
}

interface Drag {
  deal: Deal
  /** Where it would land in another column, or null while it's in its own. */
  place: Place | null
}

export function PipelineBoard({ board, onMove, onAdd }: PipelineBoardProps): ReactElement {
  const [drag, setDrag] = useState<Drag | null>(null)
  const [limits, setLimits] = useState<Partial<Record<Stage, number>>>({})
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: DRAG_DISTANCE }),
    useSensor(KeyboardSensor, { coordinateGetter: moveByKey, keyboardCodes: KEYS, scrollBehavior: 'auto' }),
  )
  const shown = useMemo(
    () => (drag?.place ? moveCard(board, { id: drag.deal.id, ...drag.place }) : board),
    [board, drag],
  )

  const showMore = useCallback((stage: Stage, count: number) => {
    setLimits((before) => ({ ...before, [stage]: (before[stage] ?? SHOWN_AT_A_TIME) + count }))
  }, [])

  /** How many cards a column shows, with room for one that's come from another. */
  function limitOf(stage: Stage): number {
    const isVisited = drag?.place?.stage === stage && stage !== drag.deal.stage
    return (limits[stage] ?? SHOWN_AT_A_TIME) + (isVisited ? 1 : 0)
  }

  function pickUp({ active }: DragStartEvent): void {
    const deal = findDeal(board, active.id as number)
    if (deal) setDrag({ deal, place: null })
  }

  function landing({ active, over }: DragOverEvent | DragEndEvent): Place | null {
    if (!drag || !over) return null
    return placeOver(shown, drag.deal.id, targetOf(over), isBelow(active, over))
  }

  /** Makes room in another column. Within a column, dnd-kit does that by itself. */
  function dragOver(event: DragOverEvent): void {
    const place = landing(event)
    if (drag && place && place.stage !== placeOf(shown, drag.deal.id)?.stage) setDrag({ ...drag, place })
  }

  function drop(event: DragEndEvent): void {
    const place = landing(event)
    setDrag(null)
    if (!drag || !place) return
    const before = placeOf(board, drag.deal.id)
    if (place.stage !== before?.stage) showMore(place.stage, 1) // Or it could be hidden as soon as it's dropped.
    if (place.stage !== before?.stage || place.beforeId !== before.beforeId) onMove(drag.deal, place)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={findTarget}
      accessibility={{ announcements, screenReaderInstructions: { draggable: INSTRUCTIONS } }}
      onDragStart={pickUp}
      onDragOver={dragOver}
      onDragEnd={drop}
      onDragCancel={() => setDrag(null)}
    >
      <div className="mt-4 grid grid-cols-6 gap-3">
        {shown.map(({ stage, deals }, index) => (
          <StageColumn
            key={stage}
            stage={stage}
            cards={deals}
            limit={limitOf(stage)}
            deals={board[index]?.deals ?? deals}
            onAdd={onAdd}
            step={SHOWN_AT_A_TIME}
            onShowMore={showMore}
          />
        ))}
      </div>
      <DragOverlay>{drag && <CardFace deal={drag.deal} isLifted />}</DragOverlay>
    </DndContext>
  )
}
