import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Deal } from '@/api/types'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal, type SentRequest } from '@/test/backend'
import { aContact, aDeal, anOrganization } from '@/test/records'

const REFIT = aDeal()
const NORTHWIND = anOrganization()
const ACME = anOrganization({ id: 2, name: 'Acme', industry: null })
const SAM = aContact()
const PAT = aContact({ id: 2, name: 'Pat Rowe', organization_id: 2, organization_name: 'Acme' })
const LEE = aContact({ id: 3, name: 'Lee Moss', organization_id: null, organization_name: null })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 15, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

function openDeals(deals: Deal[] = [REFIT], replies: Record<string, unknown> = {}): SentRequest[] {
  const sent = fakeBackend({
    'GET /deals': deals,
    'GET /organizations': [ACME, NORTHWIND],
    'GET /contacts': [LEE, PAT, SAM],
    'POST /deals': REFIT,
    'PATCH /deals/1': REFIT,
    ...replies,
  })
  openApp('/deals')
  return sent
}

const box = (name: string) => screen.getByRole('textbox', { name })
const picker = (name: string) => screen.getByRole('combobox', { name })
const closeDate = () => screen.getByLabelText(/^Close date/)

async function openForm(button: string): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  await screen.findByRole('dialog')
}

async function pick(name: string, option: RegExp | string): Promise<void> {
  await userEvent.click(picker(name))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

async function chooseDate(date: string): Promise<void> {
  await userEvent.clear(closeDate())
  await userEvent.type(closeDate(), date)
}

async function save(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
}

test('the table shows each deal, and late ones stand out', async () => {
  openDeals([REFIT, aDeal({ id: 2, name: 'Old quote', close_date: '2026-06-14', is_late: true })])

  const row = await screen.findByRole('row', { name: /Shop refit/ })
  const cells = within(row)
    .getAllByRole('cell')
    .slice(0, 7)
    .map((cell) => cell.textContent)
  expect(cells).toEqual(['Shop refit', 'Northwind Traders', 'Sam Lee', 'Proposal', '$12,500', '60%', 'Aug 1, 2026'])

  const late = screen.getByRole('row', { name: /Old quote/ })
  expect(within(late).getByText('Late')).toBeInTheDocument()
  await userEvent.type(screen.getByRole('searchbox'), 'late')
  expect(screen.queryByRole('row', { name: /Shop refit/ })).not.toBeInTheDocument()
  expect(screen.getByRole('row', { name: /Old quote/ })).toBeInTheDocument()
})

test('dates sort by day, not by the name of the month', async () => {
  openDeals([
    aDeal({ id: 1, name: 'August', close_date: '2026-08-01' }),
    aDeal({ id: 2, name: 'February', close_date: '2027-02-01' }),
    aDeal({ id: 3, name: 'July', close_date: '2026-07-01' }),
  ])

  await userEvent.click(await screen.findByRole('button', { name: 'Close date' }))

  const names = screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
  expect(names).toEqual(['July', 'August', 'February'])
})

test('a new deal starts at New, at 10%, closing in 30 days', async () => {
  const sent = openDeals()
  await openForm('Add deal')
  expect(picker('Stage')).toHaveValue('New')
  expect(box('Probability (%)')).toHaveValue('10')
  expect(closeDate()).toHaveValue('2026-07-15')

  await userEvent.type(box('Name'), 'New shop')
  await userEvent.type(box('Value ($)'), '$12,500')
  await save()

  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]?.body).toEqual({
    name: 'New shop',
    organization_id: null,
    contact_id: null,
    stage: 'New',
    value: 12500,
    probability: 10,
    close_date: '2026-07-15',
  })
})

test('choosing a main contact fills in an empty organization', async () => {
  openDeals()
  await openForm('Add deal')

  await pick('Main contact', /Pat Rowe/)

  expect(picker('Organization')).toHaveTextContent('Acme')
})

test('but leaves one that was already chosen', async () => {
  openDeals()
  await openForm('Edit Shop refit')
  await pick('Main contact', /Pat Rowe/)
  expect(picker('Organization')).toHaveTextContent('Northwind Traders')

  await pick('Organization', 'No organization')
  await pick('Main contact', /Lee Moss/)
  expect(picker('Organization')).toHaveTextContent('No organization')
})

test('a new stage shows its likely probability and date, and sends all three', async () => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await userEvent.selectOptions(picker('Stage'), 'Negotiation')
  expect(box('Probability (%)')).toHaveValue('75')
  expect(closeDate()).toHaveValue('2026-08-01')
  await save()

  await waitFor(() =>
    expect(sent[0]?.body).toEqual({ stage: 'Negotiation', probability: 75, close_date: '2026-08-01' }),
  )
})

test('both can be changed before saving, even back to what they were', async () => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await userEvent.selectOptions(picker('Stage'), 'Negotiation')
  await userEvent.clear(box('Probability (%)'))
  await userEvent.type(box('Probability (%)'), '60')
  await chooseDate('2026-09-09')
  await save()

  await waitFor(() =>
    expect(sent[0]?.body).toEqual({ stage: 'Negotiation', probability: 60, close_date: '2026-09-09' }),
  )
})

test.each(['Won', 'Lost'])('a date typed by hand comes back after choosing %s by mistake', async (mistake) => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await chooseDate('2026-09-09')
  await userEvent.selectOptions(picker('Stage'), mistake)
  expect(closeDate()).toHaveValue('2026-06-15')
  await userEvent.selectOptions(picker('Stage'), 'Negotiation')
  expect(closeDate()).toHaveValue('2026-09-09')
  await save()

  await waitFor(() =>
    expect(sent[0]?.body).toEqual({ stage: 'Negotiation', probability: 75, close_date: '2026-09-09' }),
  )
})

test('and does so on a new deal, even through both Won and Lost', async () => {
  openDeals()
  await openForm('Add deal')

  await chooseDate('2026-09-09')
  for (const stage of ['Won', 'Lost', 'Proposal']) await userEvent.selectOptions(picker('Stage'), stage)

  expect(closeDate()).toHaveValue('2026-09-09')
})

test('a won deal closes today at a fixed 100%, and its date can be earlier but not later', async () => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await userEvent.selectOptions(picker('Stage'), 'Won')
  expect(box('Probability (%)')).toHaveValue('100')
  expect(box('Probability (%)')).toHaveAttribute('readonly')
  expect(closeDate()).toHaveValue('2026-06-15')

  await chooseDate('2026-06-16')
  await save()
  expect(await screen.findByText("The close date of a won deal can't be in the future.")).toBeInTheDocument()

  await chooseDate('2026-06-10')
  await save()
  await waitFor(() => expect(sent[0]?.body).toEqual({ stage: 'Won', probability: 100, close_date: '2026-06-10' }))
})

test('without a new stage, only what was changed is sent', async () => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await userEvent.selectOptions(picker('Stage'), 'Won')
  await userEvent.selectOptions(picker('Stage'), 'Proposal')
  await userEvent.clear(box('Value ($)'))
  await userEvent.type(box('Value ($)'), '0')
  await save()

  await waitFor(() => expect(sent[0]?.body).toEqual({ value: 0 }))
})

test.each([
  ['', 'Value is required.'],
  ['-5', 'Enter whole dollars, such as 12,500.'],
  ['12.50', 'Enter whole dollars, such as 12,500.'],
  ['12,50', 'Enter whole dollars, such as 12,500.'],
  ['1e5', 'Enter whole dollars, such as 12,500.'],
  ['1,000,000,000,000', "Value can't be more than $999,999,999,999."],
])('a value of "%s" is refused', async (value, message) => {
  const sent = openDeals()
  await openForm('Edit Shop refit')

  await userEvent.clear(box('Value ($)'))
  if (value) await userEvent.type(box('Value ($)'), value)
  await save()

  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(sent).toEqual([])
})

test.each(['', '101', '-1', '12.5', 'half'])('a probability of "%s" is refused', async (probability) => {
  openDeals()
  await openForm('Edit Shop refit')

  await userEvent.clear(box('Probability (%)'))
  if (probability) await userEvent.type(box('Probability (%)'), probability)
  await save()

  expect(await screen.findByText('Enter a whole number from 0 to 100.')).toBeInTheDocument()
})

test('a deal needs a name and a close date', async () => {
  openDeals()
  await openForm('Edit Shop refit')

  await userEvent.clear(box('Name'))
  await userEvent.clear(closeDate())
  await save()

  expect(await screen.findByText('Name is required.')).toBeInTheDocument()
  expect(screen.getByText('Close date is required.')).toBeInTheDocument()
})

test('a contact deleted meanwhile shows by its field', async () => {
  const message = "That contact doesn't exist. It may have been deleted."
  openDeals([REFIT], { 'PATCH /deals/1': new Refusal(422, message, { contact_id: message }) })
  await openForm('Edit Shop refit')

  await pick('Main contact', /Pat Rowe/)
  await save()

  await waitFor(() => expect(picker('Main contact')).toHaveAccessibleDescription(message))
})

test('deleting a won deal says how much revenue goes', async () => {
  openDeals([aDeal({ stage: 'Won', value: 46000, stage_change_count: 2 })])

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Shop refit' }))

  expect(await screen.findByRole('alertdialog', { name: 'Delete Shop refit?' })).toHaveTextContent(
    '$46,000 of won revenue will go from the dashboard. Its 2 stage changes will be deleted too.',
  )
})
