import { expect, test } from 'vitest'
import { organizationDeleteMessage } from './deleteMessage'

test.each([
  [3, 2, 'Its 3 contacts and 2 deals will be kept, with no organization.'],
  [1, 1, 'Its 1 contact and 1 deal will be kept, with no organization.'],
  [0, 4, 'Its 4 deals will be kept, with no organization.'],
  [1, 0, 'Its 1 contact will be kept, with no organization.'],
  [0, 0, 'It has no contacts or deals.'],
])('with %i contacts and %i deals', (contact_count, deal_count, message) => {
  expect(organizationDeleteMessage({ contact_count, deal_count })).toBe(message)
})
