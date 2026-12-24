import type { Contact } from '@/api/types'
import { plural } from '@/lib/format'

export function contactDeleteMessage({
  deal_count,
  activity_count,
  status_change_count,
}: Pick<Contact, 'deal_count' | 'activity_count' | 'status_change_count'>): string {
  const deleted = [
    activity_count && plural(activity_count, 'activity', 'activities'),
    status_change_count && plural(status_change_count, 'status change'),
  ].filter(Boolean)
  const whose = deal_count === 1 ? 'its timeline' : 'their timelines'
  const sentences = [
    deal_count && `Their ${plural(deal_count, 'deal')} will be kept, with ${whose} but no main contact.`,
    deleted.length > 0 && `Their ${deal_count ? 'own ' : ''}${deleted.join(' and ')} will be deleted too.`,
  ].filter(Boolean)
  return sentences.join(' ') || 'They have no deals or activities.'
}
