import type { ReactElement } from 'react'
import type { Organization } from '@/api/types'
import type { Column } from '@/components/DataTable'
import { WebsiteLink } from '@/components/OutsideLink'
import { RecordLink } from '@/components/RecordLink'
import { RecordsPage } from '@/components/RecordsPage'
import { formatMoney, formatWebsite } from '@/lib/format'
import { organizationDeleteMessage } from './deleteMessage'
import { OrganizationForm } from './OrganizationForm'

const COLUMNS: Column<Organization>[] = [
  {
    id: 'name',
    heading: 'Name',
    value: ({ name }) => name,
    cell: ({ id, name }) => <RecordLink kind="organizations" id={id} name={name} isMain />,
    width: '20%',
  },
  { id: 'industry', heading: 'Industry', value: ({ industry }) => industry, width: '14%' },
  {
    id: 'website',
    heading: 'Website',
    value: ({ website }) => website && formatWebsite(website),
    cell: ({ website }) => website && <WebsiteLink address={website} className="block truncate" />,
    width: '25%',
  },
  {
    id: 'contacts',
    heading: 'Contacts',
    value: ({ contact_count }) => contact_count,
    cell: ({ contact_count }) => <span className="figure">{contact_count}</span>,
    align: 'right',
    width: '10%',
  },
  {
    id: 'open_deals',
    heading: 'Open deals',
    value: ({ open_deal_count }) => open_deal_count,
    cell: ({ open_deal_count }) => <span className="figure">{open_deal_count}</span>,
    align: 'right',
    width: '12%',
  },
  {
    id: 'open_value',
    heading: 'Open value',
    value: ({ open_value }) => open_value,
    text: ({ open_value }) => formatMoney(open_value),
    cell: ({ open_value }) => <span className="figure font-semibold">{formatMoney(open_value)}</span>,
    align: 'right',
    width: '12%',
  },
]

export function OrganizationsPage(): ReactElement {
  return (
    <RecordsPage
      kind="organizations"
      title="Organizations"
      noun={{ one: 'organization', many: 'organizations' }}
      columns={COLUMNS}
      emptyText="Add the companies you do business with. You can then link contacts and deals to them."
      Form={OrganizationForm}
      deleteMessage={organizationDeleteMessage}
    />
  )
}
