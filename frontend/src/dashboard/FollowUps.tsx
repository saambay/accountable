import { Check } from 'lucide-react'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { toast } from 'sonner'
import { useDone } from '@/activities/useDone'
import { useActivityChanges } from '@/api/activities'
import type { Task } from '@/api/types'
import { FollowUpBadge } from '@/components/badges'
import { messageFor } from '@/components/problem'
import { formatDay } from '@/lib/format'
import { OwnerLink, ownerName } from './OwnerLink'
import { Tile } from './Tile'

const SHOWN_AT_FIRST = 8
// Drawing thousands at once is slow.
const MORE_EACH_TIME = 50
// Longer than other messages, since this one has something to click.
const UNDO_TIME = 10_000

/** Every follow-up that isn't done, oldest first. */
export function FollowUps({ tasks }: { tasks: Task[] }): ReactElement {
  const { setDone } = useActivityChanges()
  const [limit, setLimit] = useState(SHOWN_AT_FIRST)
  const { list, leave } = useNextFocus(tasks)
  const drawn = tasks.slice(0, limit)
  const more = Math.min(MORE_EACH_TIME, tasks.length - drawn.length)

  async function undo(task: Task): Promise<void> {
    try {
      await setDone(task, false)
    } catch (error) {
      toast(messageFor(error))
    }
  }

  function offerUndo(task: Task): void {
    toast(`The follow-up for ${ownerName(task)} is done.`, {
      duration: UNDO_TIME,
      action: { label: 'Undo', onClick: () => void undo(task) },
    })
  }

  return (
    <Tile title="Follow-ups" className="col-span-4 bg-card">
      {tasks.length === 0 && (
        <p className="mt-2 text-muted-foreground">
          Nothing to follow up. Give a note, call or email a follow-up date and it will show here.
        </p>
      )}
      <ul ref={list} className="mt-1.5 [overflow-wrap:anywhere]">
        {drawn.map((task, place) => (
          <TaskRow key={task.id} task={task} onTick={() => leave(task, place)} onDone={() => offerUndo(task)} />
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
          Showing {drawn.length.toLocaleString('en-US')} of {tasks.length.toLocaleString('en-US')}
        </p>
      )}
      {tasks.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          aria-expanded={more === 0}
          onClick={() => setLimit(more > 0 ? limit + MORE_EACH_TIME : SHOWN_AT_FIRST)}
          className="mt-1.5 self-start rounded-md font-semibold text-cerulean-text hover:underline"
        >
          {more > 0 ? `Show ${more} more` : 'Show fewer'}
        </button>
      )}
    </Tile>
  )
}

interface TaskRowProps {
  task: Task
  onTick: () => void
  onDone: () => void
}

function TaskRow({ task, onTick, onDone }: TaskRowProps): ReactElement {
  const { isDone, change } = useDone(task)

  async function tick(done: boolean): Promise<void> {
    onTick()
    if (await change(done)) onDone()
  }

  return (
    <li className="flex items-center gap-3 py-2 leading-snug">
      {/* A little bigger than what it shows, so it's easier to click. */}
      <label className="relative -m-1.5 shrink-0 cursor-pointer p-1.5">
        <input
          type="checkbox"
          aria-label={`Mark done: ${task.description}`}
          checked={isDone}
          onChange={(event) => void tick(event.target.checked)}
          className="peer block size-5.5 cursor-pointer appearance-none rounded-full inset-ring-[1.6px] inset-ring-input checked:bg-sea-green checked:inset-ring-sea-green hover:bg-sea-green/30 checked:hover:bg-sea-green"
        />
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className="pointer-events-none absolute inset-0 m-auto size-3.5 text-midnight opacity-0 peer-checked:opacity-100"
        />
      </label>
      <div className="min-w-0 grow">
        <p className="line-clamp-2 font-semibold">{task.description}</p>
        <p className="text-[13px] text-muted-foreground">
          <OwnerLink entry={task} />
          {task.deal_stage && `, ${task.deal_stage}`}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <FollowUpBadge status={task.follow_up_status} />
        <p className="mt-0.5 text-xs text-muted-foreground">{formatDay(task.follow_up_date)}</p>
      </div>
    </li>
  )
}

interface NextFocus {
  list: React.RefObject<HTMLUListElement | null>
  /** Says that this task, at this place in the list, may be about to go. */
  leave: (task: Task, place: number) => void
}

/** When a task that had the focus goes, gives it to the one that takes its place. */
function useNextFocus(tasks: Task[]): NextFocus {
  const list = useRef<HTMLUListElement>(null)
  const leaving = useRef<{ id: number; place: number } | null>(null)

  useEffect(() => {
    if (!leaving.current || tasks.some(({ id }) => id === leaving.current?.id)) return
    const boxes = list.current?.querySelectorAll('input') ?? []
    const next = boxes[Math.min(leaving.current.place, boxes.length - 1)] ?? document.querySelector('h1')
    leaving.current = null
    // Unless it has moved somewhere else meanwhile.
    if (document.activeElement === document.body) next?.focus()
  }, [tasks])

  return { list, leave: ({ id }, place) => (leaving.current = { id, place }) }
}
