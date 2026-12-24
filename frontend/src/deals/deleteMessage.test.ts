import { expect, test } from 'vitest'
import { dealDeleteMessage, type DeletedDeal } from './deleteMessage'

const deal: DeletedDeal = {
  stage: 'Proposal',
  value: 46000,
  organization_id: null,
  contact_id: null,
  activity_count: 0,
  stage_change_count: 0,
}

test('its activities and stage changes go', () => {
  expect(dealDeleteMessage({ ...deal, activity_count: 4, stage_change_count: 1 })).toBe(
    'Its 4 activities and 1 stage change will be deleted too.',
  )
  expect(dealDeleteMessage({ ...deal, activity_count: 1 })).toBe('Its 1 activity will be deleted too.')
})

test('its organization and contact stay', () => {
  expect(dealDeleteMessage({ ...deal, organization_id: 1, contact_id: 2 })).toBe(
    'Its organization and main contact will be kept.',
  )
  expect(dealDeleteMessage({ ...deal, organization_id: 1 })).toBe('Its organization will be kept.')
  expect(dealDeleteMessage({ ...deal, contact_id: 2, stage_change_count: 3 })).toBe(
    'Its 3 stage changes will be deleted too. Its main contact will be kept.',
  )
})

test('a won deal takes its revenue off the dashboard', () => {
  expect(dealDeleteMessage({ ...deal, stage: 'Won', stage_change_count: 1 })).toBe(
    '$46,000 of won revenue will go from the dashboard. Its 1 stage change will be deleted too.',
  )
  expect(dealDeleteMessage({ ...deal, stage: 'Won', value: 0 })).toBe('Nothing else is linked to it.')
  expect(dealDeleteMessage({ ...deal, stage: 'Lost' })).toBe('Nothing else is linked to it.')
})
