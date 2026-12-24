import { useState, type ReactElement } from 'react'
import { toast } from 'sonner'
import { useActivityChanges } from '@/api/activities'
import type { Activity } from '@/api/types'
import { FollowUpBadge } from '@/components/badges'
import { messageFor } from '@/components/problem'
import { formatDay } from '@/lib/format'

/** An activity's follow-up, with a box to mark it done. */
export function FollowUp({ activity, date }: { activity: Activity; date: string }): ReactElement {
  const { setDone } = useActivityChanges()
  // What the box was just changed to, until that's saved.
  const [saving, setSaving] = useState<boolean | null>(null)

  async function change(done: boolean): Promise<void> {
    if (saving !== null) return
    setSaving(done)
    try {
      await setDone(activity, done)
    } catch (error) {
      toast(messageFor(error))
    }
    setSaving(null)
  }

  return (
    <div className="mt-2 flex min-h-6.5 items-center gap-2.5">
      <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium">
        <input
          type="checkbox"
          checked={saving ?? activity.done}
          onChange={(event) => void change(event.target.checked)}
          className="size-4.5 cursor-pointer accent-sea-green-dark"
        />
        Follow up by {formatDay(date)}
      </label>
      {activity.follow_up_status && <FollowUpBadge status={activity.follow_up_status} />}
    </div>
  )
}
