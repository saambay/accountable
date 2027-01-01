import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { memo, type ReactElement } from 'react'
import { Link } from 'react-router'
import type { Deal } from '@/api/types'
import { LateBadge } from '@/components/badges'
import { formatDay, formatMoney } from '@/lib/format'

/** A card that can be dragged, and opens its deal when it's clicked. */
export const DealCard = memo(function DealCard({ deal }: { deal: Deal }): ReactElement {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage: deal.stage, name: deal.name },
    attributes: { role: 'link', roleDescription: 'card' },
    // The copy under the pointer glides into place. If this did too, the page would scroll to where it was.
    animateLayoutChanges: () => false,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'opacity-35' : undefined}
    >
      <Link
        ref={setActivatorNodeRef}
        to={`/deals/${deal.id}`}
        // The browser's own dragging of links would get in the way.
        draggable={false}
        className="block rounded-[20px]"
        {...attributes}
        {...listeners}
      >
        <CardFace deal={deal} />
      </Link>
    </li>
  )
})

/** What a card shows, both in its column and under the pointer. */
export const CardFace = memo(function CardFace({ deal, isLifted }: { deal: Deal; isLifted?: boolean }): ReactElement {
  return (
    <div
      className={`rounded-[20px] px-4 py-3.5 [overflow-wrap:anywhere] ${isLifted ? 'cursor-grabbing bg-card-lifted shadow-xl' : 'bg-card hover:shadow-md'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="figure text-xl leading-tight font-bold">{formatMoney(deal.value)}</span>
        {deal.is_late && <LateBadge />}
      </div>
      <div className="mt-1.5 leading-tight font-semibold">{deal.name}</div>
      <div className="text-[12.5px] text-muted-foreground">{deal.organization_name}</div>
      <div className="mt-2.5 flex flex-wrap justify-between gap-x-2 text-[12.5px] text-muted-foreground">
        <span className="figure">{deal.probability}%</span>
        <span>{formatDay(deal.close_date)}</span>
      </div>
    </div>
  )
})
