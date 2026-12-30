import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { Task } from '@/api/types'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal, type SentRequest } from '@/test/backend'
import { aDashboard, anActivity, anEvent, aTask } from '@/test/records'

afterEach(() => {
  vi.useRealTimers()
})

function part(name: string): Promise<HTMLElement> {
  return screen.findByRole('region', { name })
}

/** A backend whose follow-ups can be marked done and not done again. */
function backendWith(tasks: Task[]): SentRequest[] {
  const done = new Set<number>()
  const saves = tasks.map(({ id }): [string, unknown] => [
    `PATCH /activities/${id}`,
    (changes: { done: boolean }) => {
      if (changes.done) done.add(id)
      else done.delete(id)
      return anActivity({ id, done: changes.done })
    },
  ])
  return fakeBackend({
    'GET /dashboard': () => aDashboard({ follow_ups: tasks.filter(({ id }) => !done.has(id)) }),
    ...Object.fromEntries(saves),
  })
}

const THREE_TASKS = [
  aTask({ id: 1, description: 'Chase the quote' }),
  aTask({ id: 2, description: 'Book the visit' }),
  aTask({ id: 3, description: 'Send the costs' }),
]

test('the key figures are the ones the backend works out', async () => {
  fakeBackend({ 'GET /dashboard': aDashboard() })
  openApp('/')

  expect(await part('Revenue won this month')).toHaveTextContent('$40,000')
  expect(within(await part('Deals won this month')).getByText('1', { selector: 'p' })).toBeInTheDocument()
  expect(await part('Open pipeline')).toHaveTextContent('$68,001')
  expect(await part('Open pipeline')).toHaveTextContent('4 deals, 1 late')
  expect(await part('Expected revenue')).toHaveTextContent('$37,501')
})

test('the date moves on in a tab that is left open overnight', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 18) })
  fakeBackend({ 'GET /dashboard': aDashboard() })
  openApp('/')
  expect(await screen.findByText('Monday, June 15')).toBeInTheDocument()

  vi.setSystemTime(new Date(2026, 5, 16, 9))
  // What the browser says when someone comes back to the tab.
  window.dispatchEvent(new Event('visibilitychange'))

  expect(await screen.findByText('Tuesday, June 16')).toBeInTheDocument()
})

test('each chart has a table with the same figures', async () => {
  fakeBackend({ 'GET /dashboard': aDashboard() })
  openApp('/')

  const revenue = await screen.findByRole('table', { name: 'Revenue won per month' })
  expect(within(revenue).getAllByRole('row')).toHaveLength(13)
  expect(within(revenue).getByRole('row', { name: 'Jul 2025 $50,000' })).toBeInTheDocument()
  expect(within(revenue).getByRole('row', { name: 'Jun 2026 so far $40,000' })).toBeInTheDocument()

  const won = screen.getByRole('table', { name: 'Deals won per month' })
  expect(within(won).getByRole('row', { name: 'Jul 2025 1 deal' })).toBeInTheDocument()
  expect(within(won).getByRole('row', { name: 'Aug 2025 0 deals' })).toBeInTheDocument()
})

test('the funnel shows what reached each stage and the share that carried on', async () => {
  fakeBackend({ 'GET /dashboard': aDashboard() })
  openApp('/')

  const steps = within(await part('Sales funnel')).getAllByRole('listitem')

  expect(steps.map((step) => step.textContent)).toEqual([
    'New$293,001All deals',
    'Qualified$278,00195% carried on',
    'Proposal$200,00172% carried on',
    'Negotiation$180,00190% carried on',
    'Won$150,00083% carried on',
  ])
})

test('a funnel with nothing in it has flat steps', async () => {
  const funnel = aDashboard().funnel.map((step) => ({ ...step, value: 0, share: step.share && 0 }))
  fakeBackend({ 'GET /dashboard': aDashboard({ funnel }) })
  openApp('/')

  const blocks = (await part('Sales funnel')).querySelectorAll<HTMLElement>('[style*="height"]')

  expect([...blocks].map((block) => block.style.height)).toEqual(['0%', '0%', '0%', '0%', '0%'])
})

test('a follow-up says when it is due, and links to its deal or contact', async () => {
  fakeBackend({
    'GET /dashboard': aDashboard({
      follow_ups: [
        aTask({ id: 1, description: 'Chase the quote', follow_up_date: '2026-06-10', follow_up_status: 'Overdue' }),
        aTask({ id: 2, follow_up_date: '2026-06-15', follow_up_status: 'Today' }),
        aTask({ id: 3, deal_id: null, deal_name: null, deal_stage: null, contact_id: 7, contact_name: 'Sam Lee' }),
      ],
    }),
  })
  openApp('/')

  const [overdue, today, upcoming] = within(await part('Follow-ups')).getAllByRole('listitem')

  expect(overdue).toHaveTextContent('Chase the quote')
  expect(overdue).toHaveTextContent('Shop refit, Proposal')
  expect(overdue).toHaveTextContent('Overdue')
  expect(overdue).toHaveTextContent('Jun 10, 2026')
  expect(within(overdue!).getByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
  expect(within(today!).getByText('Today')).toBeInTheDocument()
  expect(today).toHaveTextContent('Jun 15, 2026')
  expect(upcoming).toHaveTextContent('Upcoming')
  expect(upcoming).toHaveTextContent('Jun 20, 2026')
  expect(within(upcoming!).getByRole('link', { name: 'Sam Lee' })).toHaveAttribute('href', '/contacts/7')
})

test('only the first 8 follow-ups show until the rest are asked for', async () => {
  backendWith(Array.from({ length: 11 }, (_, index) => aTask({ id: index + 1 })))
  openApp('/')
  const followUps = await part('Follow-ups')
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(8)

  await userEvent.click(within(followUps).getByRole('button', { name: 'Show 3 more' }))
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(11)

  await userEvent.click(within(followUps).getByRole('button', { name: 'Show fewer' }))
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(8)
})

test('a long list of follow-ups shows 50 more at a time, and says how many there are', async () => {
  backendWith(Array.from({ length: 70 }, (_, index) => aTask({ id: index + 1 })))
  openApp('/')
  const followUps = await part('Follow-ups')
  expect(followUps).toHaveTextContent('Showing 8 of 70')

  await userEvent.click(within(followUps).getByRole('button', { name: 'Show 50 more' }))
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(58)
  expect(followUps).toHaveTextContent('Showing 58 of 70')

  await userEvent.click(within(followUps).getByRole('button', { name: 'Show 12 more' }))
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(70)
  expect(followUps).not.toHaveTextContent('Showing')

  await userEvent.click(within(followUps).getByRole('button', { name: 'Show fewer' }))
  expect(within(followUps).getAllByRole('listitem')).toHaveLength(8)
})

test('with 8 follow-ups or fewer there is no button for the rest', async () => {
  backendWith(Array.from({ length: 8 }, (_, index) => aTask({ id: index + 1 })))
  openApp('/')

  expect(within(await part('Follow-ups')).queryByRole('button')).not.toBeInTheDocument()
})

test('marking a follow-up done removes it, and Undo brings it back', async () => {
  const sent = backendWith(THREE_TASKS)
  openApp('/')

  await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Book the visit' }))
  expect(await screen.findByText('The follow-up for Shop refit is done.')).toBeInTheDocument()
  expect(screen.queryByText('Book the visit')).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('checkbox', { name: 'Mark done: Book the visit' })).not.toBeChecked()
  expect(sent).toEqual([
    { method: 'PATCH', path: '/activities/2', body: { done: true } },
    { method: 'PATCH', path: '/activities/2', body: { done: false } },
  ])
})

test('the focus goes to the next follow-up when one is marked done', async () => {
  backendWith(THREE_TASKS)
  openApp('/')

  ;(await screen.findByRole('checkbox', { name: 'Mark done: Book the visit' })).focus()
  await userEvent.keyboard('[Space]')
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Mark done: Send the costs' })).toHaveFocus())

  await userEvent.keyboard('[Space]')
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Mark done: Chase the quote' })).toHaveFocus())

  await userEvent.keyboard('[Space]')
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
  expect(await part('Follow-ups')).toHaveTextContent('Nothing to follow up.')
})

test("a follow-up that can't be marked done stays, and a message says so", async () => {
  fakeBackend({
    'GET /dashboard': aDashboard(),
    'PATCH /activities/1': new Refusal(500, 'Something went wrong. Please try again.'),
  })
  openApp('/')

  const box = await screen.findByRole('checkbox', { name: /^Mark done/ })
  await userEvent.click(box)

  expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument()
  expect(box).not.toBeChecked()
  expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
})

test("an Undo that can't be saved says why", async () => {
  let saves = 0
  fakeBackend({
    'GET /dashboard': () => aDashboard({ follow_ups: saves === 0 ? [aTask()] : [] }),
    'PATCH /activities/1': () => {
      saves += 1
      return saves === 1 ? anActivity({ done: true }) : new Refusal(404, "That activity doesn't exist.")
    },
  })
  openApp('/')

  await userEvent.click(await screen.findByRole('checkbox', { name: /^Mark done/ }))
  await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))

  expect(await screen.findByText("That activity doesn't exist.")).toBeInTheDocument()
})

test('recent activity says what happened, and links to its deal or contact', async () => {
  fakeBackend({
    'GET /dashboard': aDashboard({
      recent_activity: [
        anEvent(),
        anActivity({ deal_id: null, deal_name: null, contact_id: 7, contact_name: 'Sam Lee' }),
      ],
    }),
  })
  openApp('/')

  const [move, call] = within(await part('Recent activity')).getAllByRole('listitem')

  expect(move).toHaveTextContent('Moved from Qualified to Proposal')
  expect(move).toHaveTextContent('Jun 10, 2026')
  expect(within(move!).getByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
  expect(call).toHaveTextContent('Talked through the plans.')
  expect(within(call!).getByRole('link', { name: 'Sam Lee' })).toHaveAttribute('href', '/contacts/7')
})

test('an empty app says what to add first', async () => {
  fakeBackend({
    'GET /dashboard': aDashboard({ follow_ups: [], recent_activity: [] }),
    'GET /organizations': [],
    'GET /contacts': [],
  })
  openApp('/')

  expect(await screen.findByRole('heading', { name: 'Nothing to show yet' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Sales funnel' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
})

test('it says it is loading, and offers to try again if that fails', async () => {
  let isAnswering = false
  fakeBackend({ 'GET /dashboard': () => (isAnswering ? aDashboard() : new Refusal(500, 'Something went wrong.')) })
  openApp('/')
  expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard')

  const retry = await screen.findByRole('button', { name: 'Try again' })
  isAnswering = true
  await userEvent.click(retry)

  expect(await part('Open pipeline')).toHaveTextContent('$68,001')
})
