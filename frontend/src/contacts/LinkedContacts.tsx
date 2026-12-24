import type { ReactElement, ReactNode } from 'react'
import type { Contact } from '@/api/types'
import { StatusBadge } from '@/components/badges'
import { LinkedList } from '@/components/LinkedList'
import { Panel } from '@/components/Panel'
import { RecordLink } from '@/components/RecordLink'

export function LinkedContacts({ contacts, action }: { contacts: Contact[]; action: ReactNode }): ReactElement {
  return (
    <Panel title="Contacts" action={action}>
      <LinkedList noun={{ one: 'contact', many: 'contacts' }} rows={contacts}>
        {({ id, name, job_title, status }) => (
          <>
            <div className="min-w-0">
              <RecordLink kind="contacts" id={id} name={name} isMain />
              {job_title && <div className="mt-0.5 text-[13px] text-muted-foreground">{job_title}</div>}
            </div>
            <StatusBadge status={status} />
          </>
        )}
      </LinkedList>
    </Panel>
  )
}
