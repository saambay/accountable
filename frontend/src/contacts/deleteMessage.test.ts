import { expect, test } from 'vitest'
import { contactDeleteMessage } from './deleteMessage'

test.each([
  [
    2,
    3,
    1,
    'Their 2 deals will be kept, with their timelines but no main contact. Their own 3 activities and 1 status change will be deleted too.',
  ],
  [1, 0, 0, 'Their 1 deal will be kept, with its timeline but no main contact.'],
  [0, 1, 0, 'Their 1 activity will be deleted too.'],
  [0, 0, 2, 'Their 2 status changes will be deleted too.'],
  [
    1,
    0,
    1,
    'Their 1 deal will be kept, with its timeline but no main contact. Their own 1 status change will be deleted too.',
  ],
  [0, 0, 0, 'They have no deals or activities.'],
])('with %i deals, %i activities and %i status changes', (deal_count, activity_count, status_change_count, message) => {
  expect(contactDeleteMessage({ deal_count, activity_count, status_change_count })).toBe(message)
})
