import type { Organization } from '@/api/types'
import { plural } from '@/lib/format'

export function organizationDeleteMessage({
  contact_count,
  deal_count,
}: Pick<Organization, 'contact_count' | 'deal_count'>): string {
  const kept = [contact_count && plural(contact_count, 'contact'), deal_count && plural(deal_count, 'deal')].filter(
    Boolean,
  )
  if (kept.length === 0) return 'It has no contacts or deals.'
  return `Its ${kept.join(' and ')} will be kept, with no organization.`
}
