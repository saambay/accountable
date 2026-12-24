import type { Deal } from '@/api/types'
import { formatMoney, plural } from '@/lib/format'

export type DeletedDeal = Pick<
  Deal,
  'stage' | 'value' | 'organization_id' | 'contact_id' | 'activity_count' | 'stage_change_count'
>

export function dealDeleteMessage(deal: DeletedDeal): string {
  const deleted = [
    deal.activity_count && plural(deal.activity_count, 'activity', 'activities'),
    deal.stage_change_count && plural(deal.stage_change_count, 'stage change'),
  ].filter(Boolean)
  const kept = [deal.organization_id && 'organization', deal.contact_id && 'main contact'].filter(Boolean)
  const sentences = [
    deal.stage === 'Won' && deal.value > 0 && `${formatMoney(deal.value)} of won revenue will go from the dashboard.`,
    deleted.length > 0 && `Its ${deleted.join(' and ')} will be deleted too.`,
    kept.length > 0 && `Its ${kept.join(' and ')} will be kept.`,
  ].filter(Boolean)
  return sentences.join(' ') || 'Nothing else is linked to it.'
}
