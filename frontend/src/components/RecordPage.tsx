import { Pencil, Trash2 } from 'lucide-react'
import { useState, type ComponentType, type ReactElement, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import { useRecord, useRecordChanges, type Kind, type OpenedRecord, type Records } from '@/api/records'
import { Button } from '@/components/ui/button'
import type { Noun } from './DataTable'
import { DeleteDialog } from './DeleteDialog'
import type { RecordFormProps } from './FormDialog'
import { PageHeader } from './PageHeader'
import { Loading, LoadingFailed, OutOfDate } from './states'

interface RecordPageProps<K extends Kind> {
  kind: K
  noun: Noun
  Form: ComponentType<RecordFormProps<Records[K]>>
  deleteMessage: (record: Records[K]) => string
  children: (record: OpenedRecord<K>) => ReactNode
}

/** The page of the record in the address, with editing and deleting. */
export function RecordPage<K extends Kind>(props: RecordPageProps<K>): ReactElement {
  const { id = '' } = useParams()
  if (!/^\d+$/.test(id)) return <NotFound kind={props.kind} noun={props.noun} />
  // The key closes any open form when the address changes to another record.
  return <OpenRecord key={id} id={Number(id)} {...props} />
}

function OpenRecord<K extends Kind>(props: RecordPageProps<K> & { id: number }): ReactElement {
  const { kind, noun, id, Form, deleteMessage, children } = props
  const { data: record, error, refetch } = useRecord(kind, id)
  const { remove } = useRecordChanges(kind)
  const navigate = useNavigate()
  const [open, setOpen] = useState<'form' | 'delete' | null>(null)
  const close = (): void => setOpen(null)

  // Even if it was here a moment ago: it may have been deleted in another tab.
  if (error instanceof ApiError && error.status === 404) return <NotFound kind={kind} noun={noun} />
  if (!record) {
    if (!error) return <Loading what={noun.one} />
    return <LoadingFailed what={noun.one} error={error} onRetry={() => void refetch()} />
  }

  return (
    <>
      <PageHeader
        title={record.name}
        action={
          <div className="flex shrink-0 gap-2.5">
            <Button size="lg" variant="secondary" className="bg-card" onClick={() => setOpen('form')}>
              <Pencil aria-hidden="true" />
              Edit
            </Button>
            <Button size="lg" variant="secondary" className="bg-card" onClick={() => setOpen('delete')}>
              <Trash2 aria-hidden="true" />
              Delete
            </Button>
          </div>
        }
      />
      {error && <OutOfDate error={error} />}
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-4">{children(record)}</div>
      {open === 'form' && <Form record={record} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          name={record.name}
          message={deleteMessage(record)}
          onDelete={() => remove(record)}
          onClose={close}
          // Replaces this page in the browser's history, so Back doesn't return to a record that's gone.
          onDeleted={() => void navigate(`/${kind}`, { replace: true })}
        />
      )}
    </>
  )
}

function NotFound({ kind, noun }: { kind: Kind; noun: Noun }): ReactElement {
  return (
    <>
      <PageHeader title={`${noun.one[0]?.toUpperCase()}${noun.one.slice(1)} not found`} />
      <p className="mb-4 text-base">That {noun.one} doesn't exist. It may have been deleted.</p>
      <Link to={`/${kind}`} className="text-base font-semibold text-cerulean-text hover:underline">
        See all {noun.many}
      </Link>
    </>
  )
}
