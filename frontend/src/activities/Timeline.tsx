import { Plus } from 'lucide-react'
import { useState, type ReactElement } from 'react'
import { useActivityChanges, useTimeline, type Owner } from '@/api/activities'
import type { Activity } from '@/api/types'
import { DeleteDialog } from '@/components/DeleteDialog'
import { Panel } from '@/components/Panel'
import { Loading, LoadingFailed, OutOfDate } from '@/components/states'
import { Button } from '@/components/ui/button'
import { ActivityForm } from './ActivityForm'
import { activityDeleteMessage } from './deleteMessage'
import { Entry } from './Entry'

/** Everything that has happened with a contact or deal, newest first. */
export function Timeline({ owner }: { owner: Owner }): ReactElement {
  const { data: entries, error, refetch } = useTimeline(owner)
  const { remove } = useActivityChanges()
  const [editing, setEditing] = useState<{ activity: Activity | null } | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)

  function list(): ReactElement {
    if (!entries) {
      if (!error) return <Loading what="timeline" />
      return <LoadingFailed what="timeline" error={error} onRetry={() => void refetch()} />
    }
    if (entries.length === 0) {
      return <p className="pb-1 text-muted-foreground">Nothing here yet. Log a note, call or email to start.</p>
    }
    return (
      <ol aria-label="Timeline" className="-mx-3 [overflow-wrap:anywhere]">
        {entries.map((entry) => (
          <Entry
            key={`${entry.kind} ${entry.id}`}
            entry={entry}
            showDeal={owner.kind === 'contacts'}
            onEdit={(activity) => setEditing({ activity })}
            onDelete={setDeleting}
          />
        ))}
      </ol>
    )
  }

  return (
    <Panel
      title="Timeline"
      action={
        <Button onClick={() => setEditing({ activity: null })}>
          <Plus aria-hidden="true" />
          Log activity
        </Button>
      }
    >
      {entries && error && <OutOfDate error={error} />}
      {list()}
      {editing && <ActivityForm record={editing.activity} owner={owner} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDialog
          name={`this ${deleting.type.toLowerCase()}`}
          message={activityDeleteMessage(deleting)}
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </Panel>
  )
}
