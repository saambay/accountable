import type { ActivityType } from '@/lib/activityTypes'
import type { Stage } from '@/lib/stages'
import type { Status } from '@/lib/statuses'

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  deal_count: number
  open_deal_count: number
  open_value: number
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: Status
  deal_count: number
  activity_count: number
  status_change_count: number
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  close_date: string
  /** The date a closed deal goes back to if it's opened again. */
  expected_close_date: string | null
  is_late: boolean
  activity_count: number
  stage_change_count: number
}

export type FollowUpStatus = 'Overdue' | 'Today' | 'Upcoming'

interface Entry {
  /** Only unique among activities, or among the app's own entries. */
  id: number
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  occurred_at: string
}

/** Something a person logged. */
export interface Activity extends Entry {
  kind: 'activity'
  type: ActivityType
  description: string
  follow_up_date: string | null
  /** Null if there's no follow-up, or it's done. */
  follow_up_status: FollowUpStatus | null
  done: boolean
}

/** Something the app recorded by itself. */
export interface AppEvent extends Entry {
  kind: 'deal_added' | 'stage_changed' | 'status_changed'
  from_value: string | null
  to_value: string
}

export type TimelineEntry = Activity | AppEvent

/** One stage of the pipeline, with its deals from the top. */
export interface PipelineColumn {
  stage: Stage
  deals: Deal[]
}

/** What was won in one month. */
export interface Month {
  /** Such as 2026-06. */
  month: string
  revenue: number
  deals_won: number
}

export interface FunnelStep {
  stage: Stage
  /** What every deal that reached this stage is worth now. */
  value: number
  /** The percentage of the stage before that came on to this one. Null for the first. */
  share: number | null
}

/** An activity with a follow-up that isn't done. */
export interface Task extends Activity {
  follow_up_date: string
  follow_up_status: FollowUpStatus
  /** Null if it's on a contact. */
  deal_stage: Stage | null
}

export interface Dashboard {
  revenue_this_month: number
  deals_won_this_month: number
  open_value: number
  expected_revenue: number
  open_deals: number
  late_deals: number
  /** The last 12, oldest first, ending with this one. */
  months: Month[]
  funnel: FunnelStep[]
  /** Oldest date first. */
  follow_ups: Task[]
  /** The latest few, newest first. Empty only if there are no deals or activities at all. */
  recent_activity: TimelineEntry[]
}
