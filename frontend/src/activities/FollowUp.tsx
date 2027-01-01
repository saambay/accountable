import type { ReactElement } from 'react'
import type { Activity } from '@/api/types'
import { FollowUpBadge } from '@/components/badges'
import { formatDay } from '@/lib/format'
import { useDone } from './useDone'

/** An activity's follow-up, with a box to mark it done. */
export function FollowUp({ activity, date }: { activity: Activity; date: string }): ReactElement {
  const { isDone, change } = useDone(activity)

  return (
    <div className="mt-2 flex min-h-6.5 items-center gap-2.5">
      <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium">
        <input
          type="checkbox"
          checked={isDone}
          onChange={(event) => void change(event.target.checked)}
          className="size-4.5 cursor-pointer accent-sea-green-text"
        />
        Follow up by {formatDay(date)}
      </label>
      {activity.follow_up_status && <FollowUpBadge status={activity.follow_up_status} />}
    </div>
  )
}
