import { expect, test } from 'vitest'
import { activityDeleteMessage } from './deleteMessage'

test.each([
  [null, false, 'It will be removed from the timeline.'],
  ['2026-06-20', false, 'Its follow-up on Jun 20, 2026 will be deleted too.'],
  ['2026-06-20', true, 'It will be removed from the timeline.'],
])('with the follow-up date %s and done %s', (follow_up_date, done, message) => {
  expect(activityDeleteMessage({ follow_up_date, done })).toBe(message)
})
