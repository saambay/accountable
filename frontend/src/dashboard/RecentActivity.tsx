import type { ReactElement } from 'react'
import { eventText } from '@/activities/eventText'
import type { TimelineEntry } from '@/api/types'
import { formatRecent } from '@/lib/format'
import { OwnerLink } from './OwnerLink'
import { Tile } from './Tile'

export function RecentActivity({ entries }: { entries: TimelineEntry[] }): ReactElement {
  return (
    <Tile title="Recent activity" className="col-span-3 bg-card">
      <ul className="mt-1.5 [overflow-wrap:anywhere]">
        {entries.map((entry) => (
          <li key={`${entry.kind} ${entry.id}`} className="py-2 leading-snug">
            <OwnerLink entry={entry} isMain />
            <p className="line-clamp-2 text-[13px] text-muted-foreground">
              {entry.kind === 'activity' ? entry.description : eventText(entry)}
            </p>
            <time dateTime={entry.occurred_at} className="text-xs text-muted-foreground">
              {formatRecent(entry.occurred_at)}
            </time>
          </li>
        ))}
      </ul>
    </Tile>
  )
}
