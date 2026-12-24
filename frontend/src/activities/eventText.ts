import type { AppEvent } from '@/api/types'

/** What happened, for an entry the app added by itself. */
export function eventText({ kind, from_value, to_value }: AppEvent): string {
  switch (kind) {
    case 'deal_added':
      return `Deal added at ${to_value}`
    case 'stage_changed':
      return `Moved from ${from_value} to ${to_value}`
    case 'status_changed':
      return `Status changed from ${from_value} to ${to_value}`
  }
}
