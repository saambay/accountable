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
