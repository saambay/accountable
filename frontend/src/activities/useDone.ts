import { useState } from 'react'
import { toast } from 'sonner'
import { useActivityChanges } from '@/api/activities'
import type { Activity } from '@/api/types'
import { messageFor } from '@/components/problem'

interface Done {
  /** What the box shows, which changes as soon as it's clicked. */
  isDone: boolean
  /** Resolves to whether it was saved. If it wasn't, a message has said why. */
  change: (done: boolean) => Promise<boolean>
}

/** The done box of an activity's follow-up. */
export function useDone(activity: Activity): Done {
  const { setDone } = useActivityChanges()
  // What the box was just changed to, until that's saved.
  const [saving, setSaving] = useState<boolean | null>(null)

  async function change(done: boolean): Promise<boolean> {
    if (saving !== null) return false
    setSaving(done)
    try {
      await setDone(activity, done)
      return true
    } catch (error) {
      toast(messageFor(error))
      return false
    } finally {
      setSaving(null)
    }
  }

  return { isDone: saving ?? activity.done, change }
}
