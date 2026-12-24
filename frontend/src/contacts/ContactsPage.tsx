import type { ReactElement } from 'react'
import type { Contact } from '@/api/types'
import { StatusBadge } from '@/components/badges'
import type { Column, Filter } from '@/components/DataTable'
import { RecordsPage } from '@/components/RecordsPage'
import { STATUSES } from '@/lib/statuses'
import { ContactForm } from './ContactForm'
import { contactDeleteMessage } from './deleteMessage'

const COLUMNS: Column<Contact>[] = [
  {
    id: 'name',
    heading: 'Name',
    value: ({ name }) => name,
    cell: ({ name }) => <span className="font-semibold">{name}</span>,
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
  { id: 'organization', heading: 'Organization', value: ({ organization_name }) => organization_name, width: '16%' },
  { id: 'job_title', heading: 'Job title', value: ({ job_title }) => job_title, width: '14%' },
  {
    id: 'email',
    heading: 'Email',
    value: ({ email }) => email,
    cell: ({ email }) =>
      email && (
        <a href={`mailto:${email}`} title={email} className="block truncate text-cerulean-dark hover:underline">
          {email}
        </a>
      ),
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
