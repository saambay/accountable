import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { memo, useId, useMemo, type ReactElement } from 'react'
import { Link } from 'react-router'
import type { Deal } from '@/api/types'
import { STAGE_COLORS } from '@/components/stageColors'
import { formatMoney } from '@/lib/format'
import { expectedRevenue, totalValue } from '@/lib/revenue'
import { isClosed, type Stage } from '@/lib/stages'
import { DealCard } from './DealCard'

interface StageColumnProps {
  stage: Stage
  /** The cards to show, with one that's being dragged where it would land. */
  cards: Deal[]
  /** The deals to add up, which change only once a card is dropped. */
  deals: Deal[]
  onAdd: (stage: Stage) => void
}

export const StageColumn = memo(function StageColumn({ stage, cards, deals, onAdd }: StageColumnProps): ReactElement {
  const headingId = useId()
  const { setNodeRef } = useDroppable({ id: stage, data: { stage } })
  const ids = useMemo(() => cards.map(({ id }) => id), [cards])

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col">
      <div className={`min-h-[124px] rounded-[20px] px-4 py-3.5 [overflow-wrap:anywhere] ${STAGE_COLORS[stage]}`}>
        <div className="flex items-center justify-between">
          <h2 id={headingId} className="text-[17px] font-semibold tracking-[-0.01em]">
            {stage}
          </h2>
          <button
            type="button"
            aria-label={`Add a deal at ${stage}`}
            onClick={() => onAdd(stage)}
            className="-m-1.5 rounded-xl p-1.5 hover:bg-white/25"
          >
            <Plus aria-hidden="true" className="size-4.5" />
          </button>
        </div>
        <div className="figure mt-1.5 text-[19px] leading-snug font-bold">{formatMoney(totalValue(deals))}</div>
        <div className="text-[12.5px]">
          Expected <span className="figure">{formatMoney(expectedRevenue(deals))}</span>
        </div>
        {isClosed(stage) && (
          <Link to={`/deals?stage=${stage}`} className="text-xs font-semibold underline">
            Last 90 days, see all
          </Link>
        )}
      </div>
      <SortableContext id={stage} items={ids} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="mt-2 min-h-24 flex-1 space-y-2">
          {cards.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </ul>
      </SortableContext>
    </section>
  )
})
