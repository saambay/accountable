import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { TimelineEntry } from '@/api/types'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal, type SentRequest } from '@/test/backend'
import { aContact, aDeal, anActivity, anEvent } from '@/test/records'

const NOON = new Date(2026, 5, 15, 12, 0, 40)
const CALL = anActivity({ occurred_at: new Date(2026, 5, 12, 14, 30, 20).toISOString() })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOON)
})

afterEach(() => {
  vi.useRealTimers()
})

function openDeal(entries: TimelineEntry[] = [CALL], replies: Record<string, unknown> = {}): SentRequest[] {
  const sent = fakeBackend({
    'GET /deals/1': aDeal(),
    'GET /deals/1/timeline': entries,
    'POST /activities': CALL,
    'PATCH /activities/1': CALL,
    'DELETE /activities/1': null,
    ...replies,
  })
  openApp('/deals/1')
  return sent
}

const description = () => screen.getByRole('textbox', { name: 'Description' })
const happened = () => screen.getByLabelText(/^When it happened/)
const followUp = () => screen.getByLabelText('Follow-up date')

async function openForm(button: RegExp | string): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  await screen.findByRole('dialog')
}

async function save(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
}

test('logging a call on a deal sends it, and leaves the time to the backend', async () => {
  const sent = openDeal()
  await openForm('Log activity')
  expect(happened()).toHaveValue('2026-06-15T12:00')

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'Call')
  await userEvent.type(description(), ' Asked for a new quote. ')
  fireEvent.change(followUp(), { target: { value: '2026-06-20' } })
  await save()

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(await screen.findByText('Logged the call.')).toBeInTheDocument()
  // The box holds no seconds, so sending its time would put this below anything else from the last minute.
  expect(sent).toEqual([
    {
      method: 'POST',
      path: '/activities',
      body: { deal_id: 1, type: 'Call', description: 'Asked for a new quote.', follow_up_date: '2026-06-20' },
    },
  ])
})

test('an activity can be logged on a contact, at an earlier time', async () => {
  const sent = openDeal([], { 'GET /contacts/1': { ...aContact(), deals: [] }, 'GET /contacts/1/timeline': [] })
  await userEvent.click(await screen.findByRole('link', { name: 'Sam Lee' }))
  await openForm('Log activity')

  await userEvent.type(description(), 'Met at the fair.')
  fireEvent.change(happened(), { target: { value: '2026-06-14T09:15' } })
  await save()

  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]?.body).toEqual({
    contact_id: 1,
    type: 'Note',
    description: 'Met at the fair.',
    follow_up_date: null,
    occurred_at: new Date(2026, 5, 14, 9, 15).toISOString(),
  })
})

test('what is missing or in the future is explained, and nothing is sent', async () => {
  const sent = openDeal()
  await openForm('Log activity')

  fireEvent.change(happened(), { target: { value: '2026-06-15T12:01' } })
  await save()

  expect(await screen.findByText('Description is required.')).toBeInTheDocument()
  expect(screen.getByText("An activity can't be in the future. Use a follow-up date instead.")).toBeInTheDocument()
  fireEvent.change(happened(), { target: { value: '' } })
  expect(await screen.findByText('When it happened is required.')).toBeInTheDocument()
  expect(sent).toEqual([])
})

test('editing starts from what is saved and sends only what was changed', async () => {
  const sent = openDeal()
  await openForm(/^Edit call/)
  expect(screen.getByRole('combobox', { name: 'Type' })).toHaveValue('Call')
  expect(happened()).toHaveValue('2026-06-12T14:30')

  await userEvent.clear(description())
  await userEvent.type(description(), 'Agreed the plans.')
  await save()

  expect(await screen.findByText('Saved the call.')).toBeInTheDocument()
  expect(sent).toEqual([{ method: 'PATCH', path: '/activities/1', body: { description: 'Agreed the plans.' } }])
})

test('a follow-up date can be taken away', async () => {
  const sent = openDeal([{ ...CALL, follow_up_date: '2026-06-20', follow_up_status: 'Upcoming' }])
  await openForm(/^Edit call/)

  fireEvent.change(followUp(), { target: { value: '' } })
  await save()

  await waitFor(() => expect(sent[0]?.body).toEqual({ follow_up_date: null }))
})

test('deleting asks first, then takes it off the timeline', async () => {
  let saved: TimelineEntry[] = [CALL]
  const sent = openDeal([], {
    'GET /deals/1/timeline': () => saved,
    'DELETE /activities/1': () => {
      saved = []
      return null
    },
  })

  await userEvent.click(await screen.findByRole('button', { name: /^Delete call/ }))
  const question = await screen.findByRole('alertdialog', { name: 'Delete this call?' })
  expect(sent).toEqual([])
  await userEvent.click(within(question).getByRole('button', { name: 'Delete' }))

  expect(await screen.findByText('Nothing here yet. Log a note, call or email to start.')).toBeInTheDocument()
  expect(screen.getByText('Deleted the call.')).toBeInTheDocument()
})

test('ticking a follow-up marks it done, and unticking it brings it back', async () => {
  let done = false
  const sent = openDeal([], {
    'GET /deals/1/timeline': () => [
      { ...CALL, follow_up_date: '2026-06-14', follow_up_status: done ? null : 'Overdue', done },
    ],
    'PATCH /activities/1': (changes: { done: boolean }) => {
      done = changes.done
      return CALL
    },
  })
  const box = await screen.findByRole('checkbox', { name: 'Follow up by Jun 14, 2026' })
  expect(screen.getByText('Overdue')).toBeInTheDocument()

  await userEvent.click(box)
  await waitFor(() => expect(screen.queryByText('Overdue')).not.toBeInTheDocument())
  expect(box).toBeChecked()

  await userEvent.click(box)
  expect(await screen.findByText('Overdue')).toBeInTheDocument()
  expect(box).not.toBeChecked()
  expect(box).toHaveFocus()
  expect(sent.map(({ body }) => body)).toEqual([{ done: true }, { done: false }])
})

test('a tick that cannot be saved goes back, and says why', async () => {
  openDeal([{ ...CALL, follow_up_date: '2026-06-14', follow_up_status: 'Overdue' }], {
    'PATCH /activities/1': new Refusal(500, 'Something went wrong. Please try again.'),
  })
  const box = await screen.findByRole('checkbox')

  await userEvent.click(box)

  expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument()
  await waitFor(() => expect(box).not.toBeChecked())
})

test("entries the app added can't be edited or deleted", async () => {
  openDeal([anEvent()])

  const entry = await screen.findByText('Moved from Qualified to Proposal')
  expect(within(entry.closest('li')!).queryByRole('button')).not.toBeInTheDocument()
})
