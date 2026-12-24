import type { ReactElement } from 'react'
import type { Contact } from '@/api/types'
import { StatusBadge } from '@/components/badges'
import type { Column, Filter } from '@/components/DataTable'
import { EmailLink } from '@/components/OutsideLink'
import { RecordLink } from '@/components/RecordLink'
import { RecordsPage } from '@/components/RecordsPage'
import { STATUSES } from '@/lib/statuses'
import { ContactForm } from './ContactForm'
import { contactDeleteMessage } from './deleteMessage'

const COLUMNS: Column<Contact>[] = [
  {
    id: 'name',
    heading: 'Name',
    value: ({ name }) => name,
    cell: ({ id, name }) => <RecordLink kind="contacts" id={id} name={name} isMain />,
    width: '15%',
  },
  {
    id: 'status',
    heading: 'Status',
    value: ({ status }) => STATUSES.indexOf(status),
    text: ({ status }) => status,
    cell: ({ status }) => <StatusBadge status={status} />,
    width: '10%',
  },
  {
    id: 'organization',
    heading: 'Organization',
    value: ({ organization_name }) => organization_name,
    cell: ({ organization_id, organization_name }) => (
      <RecordLink kind="organizations" id={organization_id} name={organization_name} />
    ),
    width: '16%',
  },
  { id: 'job_title', heading: 'Job title', value: ({ job_title }) => job_title, width: '14%' },
  {
    id: 'email',
    heading: 'Email',
    value: ({ email }) => email,
    cell: ({ email }) => email && <EmailLink email={email} className="block truncate" />,
    width: '24%',
  },
  { id: 'phone', heading: 'Phone', value: ({ phone }) => phone, width: '13%' },
]

const BY_STATUS: Filter<Contact> = { id: 'status', label: 'Status', options: STATUSES, value: ({ status }) => status }

export function ContactsPage(): ReactElement {
  return (
    <RecordsPage
      kind="contacts"
      title="Contacts"
      noun={{ one: 'contact', many: 'contacts' }}
      columns={COLUMNS}
      filter={BY_STATUS}
      emptyText="Add the people you deal with, from new leads to customers."
      Form={ContactForm}
      deleteMessage={contactDeleteMessage}
    />
  )
}
