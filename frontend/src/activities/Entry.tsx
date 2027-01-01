import { ArrowRight, Mail, Pencil, Phone, StickyNote, Trash2, type LucideIcon } from 'lucide-react'
import type { ReactElement } from 'react'
import type { Activity, TimelineEntry } from '@/api/types'
import { RecordLink } from '@/components/RecordLink'
import { Button } from '@/components/ui/button'
import type { ActivityType } from '@/lib/activityTypes'
import { formatMoment } from '@/lib/format'
import { eventText } from './eventText'
import { FollowUp } from './FollowUp'

const TYPES: Record<ActivityType, { Icon: LucideIcon; color: string }> = {
  Note: { Icon: StickyNote, color: 'bg-marigold text-midnight' },
  Call: { Icon: Phone, color: 'bg-sea-green text-midnight' },
  Email: { Icon: Mail, color: 'bg-coral text-midnight' },
}
const ADDED_BY_THE_APP = { Icon: ArrowRight, color: 'bg-background' }

interface EntryProps {
  entry: TimelineEntry
  /** On a contact's timeline, where entries can come from different deals. */
  showDeal: boolean
  onEdit: (activity: Activity) => void
  onDelete: (activity: Activity) => void
}

/** One line of a timeline. Only what a person logged can be changed. */
export function Entry({ entry, showDeal, onEdit, onDelete }: EntryProps): ReactElement {
  const { Icon, color } = entry.kind === 'activity' ? TYPES[entry.type] : ADDED_BY_THE_APP
  const time = formatMoment(entry.occurred_at)

  return (
    <li className="flex gap-3.5 rounded-2xl px-3 py-3 hover:bg-background/70">
      <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon className="size-4.5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-muted-foreground">
          {entry.kind === 'activity' && <span className="font-semibold text-foreground">{entry.type}</span>}{' '}
          <time dateTime={entry.occurred_at}>{time}</time>
          {showDeal && entry.deal_id !== null && (
            <>
              {' on '}
              <RecordLink kind="deals" id={entry.deal_id} name={entry.deal_name} />
            </>
          )}
        </div>
        <p className="mt-0.5 text-[15px] whitespace-pre-line">
          {entry.kind === 'activity' ? entry.description : eventText(entry)}
        </p>
        {entry.kind === 'activity' && entry.follow_up_date && <FollowUp activity={entry} date={entry.follow_up_date} />}
      </div>
      {entry.kind === 'activity' && (
        <div className="shrink-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit ${entry.type.toLowerCase()}, ${time}`}
            onClick={() => onEdit(entry)}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${entry.type.toLowerCase()}, ${time}`}
            onClick={() => onDelete(entry)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      )}
    </li>
  )
}
