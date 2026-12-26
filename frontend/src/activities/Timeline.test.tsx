import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal } from '@/test/backend'
import { aContact, aDeal, anActivity, anEvent } from '@/test/records'

const CONTACT_PAGE = { ...aContact(), deals: [aDeal()] }

async function entries(): Promise<HTMLElement[]> {
  return within(await screen.findByRole('list', { name: 'Timeline' })).getAllByRole('listitem')
}

test('it shows what was logged and what the app added, in the order the backend gives', async () => {
  fakeBackend({ 'GET /deals/1': aDeal(), 'GET /deals/1/timeline': [anActivity(), anEvent()] })
  openApp('/deals/1')

  const [call, move] = await entries()
  expect(call).toHaveTextContent('Call')
  expect(call).toHaveTextContent('Talked through the plans.')
  expect(call).toHaveTextContent('Jun 12, 2026')
  expect(move).toHaveTextContent('Moved from Qualified to Proposal')
  // On the deal's own page, its name on every entry would only repeat the heading.
  expect(screen.queryByRole('link', { name: 'Shop refit' })).not.toBeInTheDocument()
})

test("a contact's timeline names the deal on each of its deals' entries", async () => {
  const own = anEvent({
    id: 2,
    kind: 'status_changed',
    deal_id: null,
    deal_name: null,
    contact_id: 1,
    contact_name: 'Sam Lee',
  })
  fakeBackend({ 'GET /contacts/1': CONTACT_PAGE, 'GET /contacts/1/timeline': [anEvent(), own] })
  openApp('/contacts/1')

  const [ofDeal, ofContact] = await entries()
  expect(within(ofDeal!).getByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
  expect(within(ofContact!).queryByRole('link')).not.toBeInTheDocument()
})

test.each(['Overdue', 'Today', 'Upcoming'] as const)(
  'a follow-up that is %s says so, with its date',
  async (status) => {
    const entry = anActivity({ follow_up_date: '2026-06-20', follow_up_status: status })
    fakeBackend({ 'GET /deals/1': aDeal(), 'GET /deals/1/timeline': [entry] })
    openApp('/deals/1')

    const [call] = await entries()
    expect(within(call!).getByRole('checkbox', { name: 'Follow up by Jun 20, 2026' })).not.toBeChecked()
    expect(within(call!).getByText(status)).toBeInTheDocument()
  },
)

test('an empty timeline says what goes there', async () => {
  fakeBackend({ 'GET /contacts/1': CONTACT_PAGE, 'GET /contacts/1/timeline': [] })
  openApp('/contacts/1')

  expect(await screen.findByText('Nothing here yet. Log a note, call or email to start.')).toBeInTheDocument()
})

test('a timeline that cannot be loaded offers to try again, beside the rest of the page', async () => {
  let isAnswering = false
  fakeBackend({
    'GET /deals/1': aDeal(),
    'GET /deals/1/timeline': () => (isAnswering ? [anEvent()] : new Refusal(500, 'Something went wrong.')),
  })
  openApp('/deals/1')

  const retry = await screen.findByRole('button', { name: 'Try again' })
  expect(screen.getByRole('heading', { level: 1, name: 'Shop refit' })).toBeInTheDocument()
  isAnswering = true
  await userEvent.click(retry)

  expect(await entries()).toHaveLength(1)
})
