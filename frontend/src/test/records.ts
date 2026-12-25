import type { Activity, AppEvent, Contact, Dashboard, Deal, Organization, Task } from '@/api/types'

export function anOrganization(details: Partial<Organization> = {}): Organization {
  return {
    id: 1,
    name: 'Northwind Traders',
    website: 'https://northwind.example.com/',
    industry: 'Retail',
    notes: 'Met at the spring fair.',
    contact_count: 3,
    deal_count: 2,
    open_deal_count: 1,
    open_value: 12500,
    ...details,
  }
}

export function aContact(details: Partial<Contact> = {}): Contact {
  return {
    id: 1,
    name: 'Sam Lee',
    email: 'sam@example.com',
    phone: '555 0100',
    job_title: 'Buyer',
    organization_id: 1,
    organization_name: 'Northwind Traders',
    status: 'Lead',
    deal_count: 1,
    activity_count: 0,
    status_change_count: 0,
    ...details,
  }
}

export function aDeal(details: Partial<Deal> = {}): Deal {
  return {
    id: 1,
    name: 'Shop refit',
    organization_id: 1,
    organization_name: 'Northwind Traders',
    contact_id: 1,
    contact_name: 'Sam Lee',
    stage: 'Proposal',
    value: 12500,
    probability: 60,
    close_date: '2026-08-01',
    expected_close_date: null,
    is_late: false,
    activity_count: 0,
    stage_change_count: 0,
    ...details,
  }
}

export function anActivity(details: Partial<Activity> = {}): Activity {
  return {
    id: 1,
    kind: 'activity',
    contact_id: null,
    contact_name: null,
    deal_id: 1,
    deal_name: 'Shop refit',
    occurred_at: '2026-06-12T14:30:00Z',
    type: 'Call',
    description: 'Talked through the plans.',
    follow_up_date: null,
    follow_up_status: null,
    done: false,
    ...details,
  }
}

export function anEvent(details: Partial<AppEvent> = {}): AppEvent {
  return {
    id: 1,
    kind: 'stage_changed',
    contact_id: null,
    contact_name: null,
    deal_id: 1,
    deal_name: 'Shop refit',
    occurred_at: '2026-06-10T09:00:00Z',
    from_value: 'Qualified',
    to_value: 'Proposal',
    ...details,
  }
}

export function aTask(details: Partial<Task> = {}): Task {
  return {
    ...anActivity(),
    follow_up_date: '2026-06-20',
    follow_up_status: 'Upcoming',
    deal_stage: 'Proposal',
    ...details,
  }
}

/** The figures that docs/plan.md works out by hand, on 15 June 2026. */
export function aDashboard(details: Partial<Dashboard> = {}): Dashboard {
  const won: Record<string, number> = { '2025-07': 50_000, '2026-06': 40_000 }
  const months = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6].map((number) => {
    const month = `${number > 6 ? 2025 : 2026}-${String(number).padStart(2, '0')}`
    return { month, revenue: won[month] ?? 0, deals_won: month in won ? 1 : 0 }
  })
  return {
    revenue_this_month: 40_000,
    deals_won_this_month: 1,
    open_value: 68_001,
    expected_revenue: 37_501,
    open_deals: 4,
    late_deals: 1,
    months,
    funnel: [
      { stage: 'New', value: 293_001, share: null },
      { stage: 'Qualified', value: 278_001, share: 95 },
      { stage: 'Proposal', value: 200_001, share: 72 },
      { stage: 'Negotiation', value: 180_001, share: 90 },
      { stage: 'Won', value: 150_000, share: 83 },
    ],
    follow_ups: [aTask()],
    recent_activity: [anEvent()],
    ...details,
  }
}
