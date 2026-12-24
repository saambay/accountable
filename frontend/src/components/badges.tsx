import type { ReactElement } from 'react'
import type { FollowUpStatus } from '@/api/types'
import type { Stage } from '@/lib/stages'
import type { Status } from '@/lib/statuses'

// Text on each color has a contrast of at least 4.5.
const STAGE_COLORS: Record<Stage, string> = {
  New: 'bg-sea-green',
  Qualified: 'bg-marigold',
  Proposal: 'bg-coral',
  Negotiation: 'bg-cerulean-dark text-white',
  Won: 'bg-midnight text-white',
  Lost: 'bg-sea-mist',
}

const STATUS_COLORS: Record<Status, string> = {
  Lead: 'bg-sea-green',
  Qualified: 'bg-marigold',
  Customer: 'bg-coral',
}

const FOLLOW_UP_COLORS: Record<FollowUpStatus, string> = {
  Overdue: 'bg-raspberry-dark text-white',
  Today: 'bg-marigold',
  Upcoming: 'bg-background',
}

function Badge({ color, text }: { color: string; text: string }): ReactElement {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${color}`}>{text}</span>
}

export function StageBadge({ stage }: { stage: Stage }): ReactElement {
  return <Badge color={STAGE_COLORS[stage]} text={stage} />
}

export function StatusBadge({ status }: { status: Status }): ReactElement {
  return <Badge color={STATUS_COLORS[status]} text={status} />
}

export function LateBadge(): ReactElement {
  return <Badge color="bg-raspberry-dark text-white" text="Late" />
}

export function FollowUpBadge({ status }: { status: FollowUpStatus }): ReactElement {
  return <Badge color={FOLLOW_UP_COLORS[status]} text={status} />
}
