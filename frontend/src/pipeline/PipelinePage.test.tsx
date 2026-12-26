import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Deal, PipelineColumn } from '@/api/types'
import { STAGES, type Stage } from '@/lib/stages'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal, type SentRequest } from '@/test/backend'
import { layOutBoard } from '@/test/layout'
import { aDeal } from '@/test/records'

const REFIT = aDeal({ id: 1, name: 'Shop refit', stage: 'New', value: 10_000, probability: 10 })
const SIGNS = aDeal({ id: 2, name: 'New signs', stage: 'New', value: 30_000, probability: 10 })
const VAN = aDeal({ id: 3, name: 'Van lease', stage: 'Qualified', value: 60_000, probability: 25 })
const TILLS = aDeal({ id: 4, name: 'Till upgrade', stage: 'Won', value: 5000, probability: 100 })
const DEALS = [REFIT, SIGNS, VAN, TILLS]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 15, 12))
  layOutBoard()
})

afterEach(() => {
  vi.useRealTimers()
})

function aBoard(deals: Deal[]): PipelineColumn[] {
  return STAGES.map((stage) => ({ stage, deals: deals.filter((deal) => deal.stage === stage) }))
}

function openPipeline(replies: Record<string, unknown> = {}, deals = DEALS): SentRequest[] {
  const sent = fakeBackend({
    'GET /pipeline': aBoard(deals),
    'GET /organizations': [],
    'GET /contacts': [],
    'GET /deals': deals,
    ...replies,
  })
  openApp('/pipeline')
  return sent
}

const column = (stage: Stage) => screen.getByRole('region', { name: stage })
const card = (name: string) => screen.getByRole('link', { name: new RegExp(name) })
const totals = () => screen.getByRole('region', { name: 'Open deals' })

function cards(stage: Stage): (string | undefined)[] {
  const links = within(column(stage)).queryAllByRole('listitem')
  return links.map((item) => DEALS.find(({ name }) => item.textContent?.includes(name))?.name)
}

async function press(name: string, keys: string): Promise<void> {
  await screen.findByRole('region', { name: 'New' })
  act(() => card(name).focus())
  // One key at a time, as each one is worked out from where the last one left the card.
  for (const key of keys.split(' ')) {
    await userEvent.keyboard(`[${key}]`)
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
  }
}

/** An answer that the backend gives only when the test says so. */
function later<Reply>(): { reply: Promise<Reply>; give: (reply: Reply) => void } {
  let give: (reply: Reply) => void = () => {}
  const reply = new Promise<Reply>((resolve) => (give = resolve))
  return { reply, give }
}

test('each column shows its cards, its total and its expected revenue', async () => {
  openPipeline()

  expect(await screen.findByRole('region', { name: 'New' })).toHaveTextContent('$40,000Expected $4,000')
  expect(cards('New')).toEqual(['Shop refit', 'New signs'])
  expect(column('Qualified')).toHaveTextContent('$60,000Expected $15,000')
  expect(column('Proposal')).toHaveTextContent('$0Expected $0')
  expect(card('Shop refit')).toHaveTextContent('$10,000Shop refitNorthwind Traders10%Aug 1, 2026')
})

test('the totals cover open deals only, with the share at each stage', async () => {
  openPipeline()

  const open = await screen.findByRole('region', { name: 'Open deals' })
  expect(open).toHaveTextContent('Open pipeline$100,000')
  expect(open).toHaveTextContent('Expected revenue$19,000')
  const shares = within(open)
    .getAllByRole('listitem')
    .map((share) => share.textContent)
  expect(shares).toEqual(['New40%', 'Qualified60%'])
})

test('a late card says so', async () => {
  openPipeline({}, [REFIT, { ...VAN, is_late: true }])

  await screen.findByRole('region', { name: 'New' })

  expect(within(card('Van lease')).getByText('Late')).toBeInTheDocument()
  expect(within(card('Shop refit')).queryByText('Late')).not.toBeInTheDocument()
})

test('won and lost say what they cover, and lead to the rest', async () => {
  openPipeline()
  await screen.findByRole('region', { name: 'New' })

  for (const stage of ['Won', 'Lost'] as const) {
    const link = within(column(stage)).getByRole('link', { name: /Last 90 days/ })
    expect(link).toHaveAttribute('href', `/deals?stage=${stage}`)
  }
  expect(within(column('New')).queryByText(/Last 90 days/)).not.toBeInTheDocument()
})

test('clicking a card opens its deal', async () => {
  openPipeline({ 'GET /deals/1': REFIT, 'GET /deals/1/timeline': [] })
  await screen.findByRole('region', { name: 'New' })

  await userEvent.click(card('Shop refit'))

  expect(await screen.findByRole('heading', { level: 1, name: 'Shop refit' })).toBeInTheDocument()
})

test.each([
  ['Add a deal at Negotiation', 'Negotiation', '75', '2026-07-15'],
  ['Add a deal at Won', 'Won', '100', '2026-06-15'],
  ['Add deal', 'New', '10', '2026-07-15'],
])('%s opens the form at that stage', async (button, stage, probability, closeDate) => {
  openPipeline()

  await userEvent.click(await screen.findByRole('button', { name: button }))

  const form = await screen.findByRole('dialog', { name: 'Add deal' })
  expect(within(form).getByRole('combobox', { name: 'Stage' })).toHaveValue(stage)
  expect(within(form).getByRole('textbox', { name: 'Probability (%)' })).toHaveValue(probability)
  expect(within(form).getByLabelText(/^Close date/)).toHaveValue(closeDate)
})

test('a card moved by keyboard changes the board at once, before it is saved', async () => {
  const { reply, give } = later<Deal>()
  const sent = openPipeline({ 'POST /deals/1/move': reply })

  await press('Shop refit', 'Space ArrowRight ArrowRight Space')

  expect(cards('New')).toEqual(['New signs'])
  expect(cards('Proposal')).toEqual(['Shop refit'])
  expect(card('Shop refit')).toHaveTextContent('50%')
  expect(column('Proposal')).toHaveTextContent('$10,000Expected $5,000')
  expect(totals()).toHaveTextContent('Expected revenue$23,000')
  expect(sent).toEqual([{ method: 'POST', path: '/deals/1/move', body: { stage: 'Proposal', before_deal_id: null } }])
  give({ ...REFIT, stage: 'Proposal', probability: 50 })
})

test('a card can be moved down its own column', async () => {
  const sent = openPipeline({ 'POST /deals/1/move': () => new Promise(() => {}) })

  await press('Shop refit', 'Space ArrowDown Space')

  expect(cards('New')).toEqual(['New signs', 'Shop refit'])
  expect(sent.map(({ body }) => body)).toEqual([{ stage: 'New', before_deal_id: null }])
})

test('a card can be put above one in another column', async () => {
  const sent = openPipeline({ 'POST /deals/3/move': () => new Promise(() => {}) })

  await press('Van lease', 'Space ArrowLeft ArrowDown Space')

  expect(cards('New')).toEqual(['Shop refit', 'Van lease', 'New signs'])
  expect(sent.map(({ body }) => body)).toEqual([{ stage: 'New', before_deal_id: 2 }])
})

test('a card moved by keyboard keeps the focus', async () => {
  openPipeline({ 'POST /deals/1/move': () => new Promise(() => {}) })

  await press('Shop refit', 'Space ArrowRight Space')

  await waitFor(() => expect(card('Shop refit')).toHaveFocus())
})

test('a card put back where it was saves nothing', async () => {
  const sent = openPipeline()

  await press('Shop refit', 'Space ArrowDown ArrowUp Space')
  await press('Shop refit', 'Space ArrowRight Escape')

  expect(cards('New')).toEqual(['Shop refit', 'New signs'])
  expect(sent).toEqual([])
})

test("a move that can't be saved goes back, with its totals, and says so", async () => {
  const { reply, give } = later<Refusal>()
  openPipeline({ 'POST /deals/1/move': reply })
  await press('Shop refit', 'Space ArrowRight ArrowRight Space')
  expect(cards('Proposal')).toEqual(['Shop refit'])

  give(new Refusal(409, "The card you dropped this above isn't in that column any more."))

  expect(await screen.findByText(/Shop refit wasn't moved\. The card you dropped this above/)).toBeInTheDocument()
  expect(cards('New')).toEqual(['Shop refit', 'New signs'])
  expect(cards('Proposal')).toEqual([])
  expect(totals()).toHaveTextContent('Expected revenue$19,000')
})

test('two quick moves are both kept, and saved one at a time', async () => {
  const first = later<Deal>()
  const second = later<Deal>()
  const moved = { ...REFIT, stage: 'Proposal' as const, probability: 50 }
  const movedToo = { ...VAN, stage: 'Proposal' as const, probability: 50 }
  // A list asked for between the two saves shows only the first.
  const boards = [aBoard(DEALS), aBoard([SIGNS, VAN, TILLS, moved]), aBoard([SIGNS, TILLS, moved, movedToo])]
  let saves = 0
  const saved = (reply: Promise<Deal>) => () => reply.then((deal) => (saves++, deal))
  const sent = openPipeline({
    'GET /pipeline': () => boards[saves],
    'POST /deals/1/move': saved(first.reply),
    'POST /deals/3/move': saved(second.reply),
  })

  await press('Shop refit', 'Space ArrowRight ArrowRight Space')
  await press('Van lease', 'Space ArrowRight ArrowDown Space')
  expect(cards('Proposal')).toEqual(['Shop refit', 'Van lease'])
  expect(sent).toHaveLength(1)

  first.give(moved)
  await waitFor(() => expect(sent).toHaveLength(2))
  expect(cards('Proposal')).toEqual(['Shop refit', 'Van lease'])

  second.give(movedToo)
  await waitFor(() => expect(saves).toBe(2))
  expect(cards('Proposal')).toEqual(['Shop refit', 'Van lease'])
  expect(cards('Qualified')).toEqual([])
})

test('when the first of two moves fails, the second is kept', async () => {
  const first = later<Refusal>()
  openPipeline({
    'POST /deals/1/move': first.reply,
    'POST /deals/3/move': () => new Promise(() => {}),
  })
  await press('Shop refit', 'Space ArrowRight ArrowRight Space')
  await press('Van lease', 'Space ArrowLeft Space')

  first.give(new Refusal(404, "That deal doesn't exist."))

  expect(await screen.findByText(/Shop refit wasn't moved/)).toBeInTheDocument()
  expect(cards('New')).toHaveLength(3)
  expect(cards('Proposal')).toEqual([])
  expect(cards('Qualified')).toEqual([])
})

/** Deals called Deal 001, Deal 002 and so on, the first with the id given. */
function manyDeals(count: number, stage: Stage, firstId = 1): Deal[] {
  return Array.from({ length: count }, (_, index) => {
    const id = firstId + index
    return aDeal({ id, name: `Deal ${String(id).padStart(3, '0')}`, stage, value: 1000, probability: 10 })
  })
}

test('a long column shows 50 cards at a time, and its total covers them all', async () => {
  openPipeline({}, manyDeals(120, 'New'))
  const long = await screen.findByRole('region', { name: 'New' })
  expect(within(long).getAllByRole('listitem')).toHaveLength(50)
  expect(long).toHaveTextContent('$120,000Expected $12,000')
  expect(long).toHaveTextContent('Showing 50 of 120')

  await userEvent.click(within(long).getByRole('button', { name: 'Show 50 more at New' }))
  expect(within(long).getAllByRole('listitem')).toHaveLength(100)
  expect(card('Deal 051')).toHaveFocus()

  await userEvent.click(within(long).getByRole('button', { name: 'Show 20 more at New' }))
  expect(within(long).getAllByRole('listitem')).toHaveLength(120)
  expect(card('Deal 101')).toHaveFocus()
  expect(within(long).queryByRole('button', { name: /^Show/ })).not.toBeInTheDocument()
  expect(long).not.toHaveTextContent('Showing')
})

test('a card moved below the last one shown goes above the hidden ones, and stays in sight', async () => {
  const deals = [...manyDeals(120, 'New'), ...manyDeals(50, 'Qualified', 201)]
  const sent = openPipeline({ 'POST /deals/250/move': () => new Promise(() => {}) }, deals)

  await press('Deal 250', 'Space ArrowLeft ArrowDown Space')

  expect(sent.map(({ body }) => body)).toEqual([{ stage: 'New', before_deal_id: 51 }])
  const shown = within(column('New')).getAllByRole('listitem')
  expect(shown).toHaveLength(51)
  expect(shown.at(-1)).toHaveTextContent('Deal 250')
  await waitFor(() => expect(card('Deal 250')).toHaveFocus())
  expect(column('New')).toHaveTextContent('Showing 51 of 121')
})

test('an empty pipeline says what to add', async () => {
  openPipeline({}, [])

  expect(await screen.findByRole('heading', { name: 'No deals in the pipeline' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
})

test("a pipeline that can't be loaded offers Try again", async () => {
  let isDown = true
  openPipeline({ 'GET /pipeline': () => (isDown ? new Refusal(500, 'Something went wrong.') : aBoard(DEALS)) })
  expect(await screen.findByRole('heading', { name: "Your pipeline couldn't be loaded" })).toBeInTheDocument()

  isDown = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('region', { name: 'New' })).toBeInTheDocument()
})
