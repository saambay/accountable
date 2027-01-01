import type { ReactElement } from 'react'
import type { FollowUpStatus } from '@/api/types'
import type { Stage } from '@/lib/stages'
import type { Status } from '@/lib/statuses'
import { STAGE_COLORS } from './stageColors'

// Text on each color has a contrast of at least 4.5.
const STATUS_COLORS: Record<Status, string> = {
  Lead: 'bg-sea-green text-midnight',
  Qualified: 'bg-marigold text-midnight',
  Customer: 'bg-coral text-midnight',
}

const FOLLOW_UP_COLORS: Record<FollowUpStatus, string> = {
  Overdue: 'bg-raspberry-dark text-white',
  Today: 'bg-marigold text-midnight',
  Upcoming: 'bg-background',
}

function Badge({ color, text }: { color: string; text: string }): ReactElement {
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${color}`}>
      {text}
    </span>
  )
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
