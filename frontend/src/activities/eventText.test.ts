import { expect, test } from 'vitest'
import { anEvent } from '@/test/records'
import { eventText } from './eventText'

test.each([
  ['deal_added', null, 'New', 'Deal added at New'],
  ['stage_changed', 'Proposal', 'Negotiation', 'Moved from Proposal to Negotiation'],
  ['status_changed', 'Qualified', 'Customer', 'Status changed from Qualified to Customer'],
] as const)('a %s entry from %s to %s', (kind, from_value, to_value, text) => {
  expect(eventText(anEvent({ kind, from_value, to_value }))).toBe(text)
})
