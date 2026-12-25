import type { ReactElement } from 'react'
import type { TimelineEntry } from '@/api/types'
import { RecordLink } from '@/components/RecordLink'

type Owned = Pick<TimelineEntry, 'contact_id' | 'contact_name' | 'deal_id' | 'deal_name'>

interface OwnerLinkProps {
  entry: Owned
  isMain?: boolean
}

export function ownerName({ contact_name, deal_name }: Owned): string {
  return deal_name ?? contact_name ?? ''
}

/** Opens the deal or contact that something belongs to. */
export function OwnerLink({ entry, isMain }: OwnerLinkProps): ReactElement | null {
  const kind = entry.deal_id === null ? 'contacts' : 'deals'
  return <RecordLink kind={kind} id={entry.deal_id ?? entry.contact_id} name={ownerName(entry)} isMain={isMain} />
}
