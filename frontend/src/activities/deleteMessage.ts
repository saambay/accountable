import type { Activity } from '@/api/types'
import { formatDay } from '@/lib/format'

export function activityDeleteMessage({ follow_up_date, done }: Pick<Activity, 'follow_up_date' | 'done'>): string {
  if (!follow_up_date || done) return 'It will be removed from the timeline.'
  return `Its follow-up on ${formatDay(follow_up_date)} will be deleted too.`
}
