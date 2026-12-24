import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type ComponentType, type ReactElement } from 'react'
import { useRecordChanges, useRecords, type Kind } from '@/api/records'
import { Button } from '@/components/ui/button'
import { DataTable, type Column, type Filter, type Noun } from './DataTable'
import { DeleteDialog } from './DeleteDialog'
import type { RecordFormProps } from './FormDialog'
import { PageHeader } from './PageHeader'
import { messageFor, Problem } from './problem'
import { Empty, Loading, LoadingFailed } from './states'

type RecordOf<K extends Kind> = NonNullable<ReturnType<typeof useRecords<K>>['data']>[number]

interface RecordsPageProps<K extends Kind> {
  kind: K
  title: string
  noun: Noun
  columns: Column<RecordOf<K>>[]
  filter?: Filter<RecordOf<K>>
  emptyText: string
  Form: ComponentType<RecordFormProps<RecordOf<K>>>
  deleteMessage: (record: RecordOf<K>) => string
}

/** A table of one kind of record, with adding, editing and deleting. */
export function RecordsPage<K extends Kind>(props: RecordsPageProps<K>): ReactElement {
  const { kind, title, noun, columns, filter, emptyText, Form, deleteMessage } = props
  const { data: records, error, refetch } = useRecords(kind)
  const { remove } = useRecordChanges(kind)
  const [editing, setEditing] = useState<{ record: RecordOf<K> | null } | null>(null)
  const [deleting, setDeleting] = useState<RecordOf<K> | null>(null)

  const addButton = (
    <Button size="lg" onClick={() => setEditing({ record: null })}>
      <Plus aria-hidden="true" />
      Add {noun.one}
    </Button>
  )

  function list(): ReactElement {
    if (!records) {
      if (!error) return <Loading what={noun.many} />
      return <LoadingFailed what={noun.many} error={error} onRetry={() => void refetch()} />
    }
    if (records.length === 0) return <Empty title={`No ${noun.many} yet`} text={emptyText} action={addButton} />
    return (
      <DataTable
        noun={noun}
        rows={records}
        columns={columns}
        filter={filter}
        actions={(record) => (
          <>
            <Button variant="ghost" size="icon" aria-label={`Edit ${record.name}`} onClick={() => setEditing({ record })}>
              <Pencil aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Delete ${record.name}`} onClick={() => setDeleting(record)}>
              <Trash2 aria-hidden="true" />
            </Button>
          </>
        )}
      />
    )
  }

  return (
    <>
      <PageHeader title={title} action={records && records.length > 0 && addButton} />
      {records && error && (
        <div className="mb-4">
          <Problem message={`This may be out of date. ${messageFor(error)}`} />
        </div>
      )}
      {list()}
      {editing && <Form record={editing.record} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDialog
          name={deleting.name}
          message={deleteMessage(deleting)}
          onDelete={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
