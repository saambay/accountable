import type { Contact, Deal, Organization } from '@/api/types'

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
