import type { ReactElement } from 'react'
import type { Deal } from '@/api/types'
import { LateBadge, StageBadge } from '@/components/badges'
import type { Column, Filter } from '@/components/DataTable'
import { RecordLink } from '@/components/RecordLink'
import { RecordsPage } from '@/components/RecordsPage'
import { formatDay, formatMoney } from '@/lib/format'
import { STAGES } from '@/lib/stages'
import { DealForm } from './DealForm'
import { dealDeleteMessage } from './deleteMessage'

const COLUMNS: Column<Deal>[] = [
  {
    id: 'name',
    heading: 'Name',
    value: ({ name }) => name,
    cell: ({ id, name }) => <RecordLink kind="deals" id={id} name={name} isMain />,
    width: '17%',
  },
  {
    id: 'organization',
    heading: 'Organization',
    value: ({ organization_name }) => organization_name,
    cell: ({ organization_id, organization_name }) => (
      <RecordLink kind="organizations" id={organization_id} name={organization_name} />
    ),
    width: '15%',
  },
  {
    id: 'contact',
    heading: 'Main contact',
    value: ({ contact_name }) => contact_name,
    cell: ({ contact_id, contact_name }) => <RecordLink kind="contacts" id={contact_id} name={contact_name} />,
    width: '13%',
  },
  {
    id: 'stage',
    heading: 'Stage',
    value: ({ stage }) => STAGES.indexOf(stage),
    text: ({ stage }) => stage,
    cell: ({ stage }) => <StageBadge stage={stage} />,
    width: '11%',
  },
  {
    id: 'value',
    heading: 'Value',
    value: ({ value }) => value,
    text: ({ value }) => formatMoney(value),
    cell: ({ value }) => <span className="figure font-semibold">{formatMoney(value)}</span>,
    align: 'right',
    width: '11%',
  },
  {
    id: 'probability',
    heading: 'Probability',
    value: ({ probability }) => probability,
    text: ({ probability }) => `${probability}%`,
    cell: ({ probability }) => <span className="figure">{probability}%</span>,
    align: 'right',
    width: '11%',
  },
  {
    id: 'close_date',
    heading: 'Close date',
    value: ({ close_date }) => close_date,
    text: ({ close_date, is_late }) => `${formatDay(close_date)}${is_late ? ' Late' : ''}`,
    cell: ({ close_date, is_late }) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        {formatDay(close_date)}
        {is_late && <LateBadge />}
      </span>
    ),
    width: '15%',
  },
]

const BY_STAGE: Filter<Deal> = { id: 'stage', label: 'Stage', options: STAGES, value: ({ stage }) => stage }

export function DealsPage(): ReactElement {
  return (
    <RecordsPage
      kind="deals"
      title="Deals"
      noun={{ one: 'deal', many: 'deals' }}
      columns={COLUMNS}
      filter={BY_STAGE}
      emptyText="Add a sale you're working on, with its value and when you expect it to close."
      Form={DealForm}
      deleteMessage={dealDeleteMessage}
    />
  )
}
