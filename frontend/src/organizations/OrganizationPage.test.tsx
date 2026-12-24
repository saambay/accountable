import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal } from '@/test/backend'
import { aContact, aDeal, anOrganization } from '@/test/records'

const NORTHWIND = anOrganization()
const SAM = aContact()
const REFIT = aDeal({ is_late: true })
const PAGE = { ...NORTHWIND, contacts: [SAM], deals: [REFIT] }

const list = (name: string) => screen.findByRole('region', { name })

test('it shows the details, and links to the contacts and deals', async () => {
  fakeBackend({ 'GET /organizations/1': PAGE })
  openApp('/organizations/1')

  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Traders' })).toBeInTheDocument()
  const details = within(await list('Details'))
  expect(details.getByText('Retail')).toBeInTheDocument()
  expect(details.getByText('Met at the spring fair.')).toBeInTheDocument()
  expect(details.getByRole('link', { name: 'northwind.example.com' })).toHaveAttribute('href', NORTHWIND.website)

  const contacts = within(await list('Contacts'))
  expect(contacts.getByRole('link', { name: 'Sam Lee' })).toHaveAttribute('href', '/contacts/1')
  expect(contacts.getByText('Lead')).toBeInTheDocument()
  const deals = within(await list('Deals'))
  expect(deals.getByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
  for (const text of ['$12,500', 'Proposal', 'Late']) expect(deals.getByText(text)).toBeInTheDocument()
})

test('one with nothing linked says so', async () => {
  fakeBackend({ 'GET /organizations/1': { ...PAGE, contacts: [], deals: [] } })
  openApp('/organizations/1')

  expect(await screen.findByText('No contacts yet.')).toBeInTheDocument()
  expect(screen.getByText('No deals yet.')).toBeInTheDocument()
})

test.each([
  ['Add contact', '/contacts', 'Aaron Vale', undefined],
  ['Add deal', '/deals', 'New shelves', '900'],
])('%s fills in the organization', async (button, path, name, value) => {
  const sent = fakeBackend({
    'GET /organizations/1': PAGE,
    'GET /organizations': [NORTHWIND],
    'GET /contacts': [SAM],
    'POST /contacts': SAM,
    'POST /deals': REFIT,
  })
  openApp('/organizations/1')

  await userEvent.click(await screen.findByRole('button', { name: button }))
  expect(await screen.findByRole('combobox', { name: 'Organization' })).toHaveTextContent('Northwind Traders')
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), name)
  if (value) await userEvent.type(screen.getByRole('textbox', { name: 'Value ($)' }), value)
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(sent).toEqual([{ method: 'POST', path, body: expect.objectContaining({ name, organization_id: 1 }) }])
})

test('a form opened from it closes without asking when nothing was typed', async () => {
  fakeBackend({ 'GET /organizations/1': PAGE, 'GET /organizations': [NORTHWIND] })
  openApp('/organizations/1')

  await userEvent.click(await screen.findByRole('button', { name: 'Add contact' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

test('editing shows the change on the page', async () => {
  let saved = PAGE
  const sent = fakeBackend({
    'GET /organizations/1': () => saved,
    'GET /organizations': [NORTHWIND],
    'PATCH /organizations/1': (changes: object) => (saved = { ...saved, ...changes }),
  })
  openApp('/organizations/1')

  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const name = await screen.findByRole('textbox', { name: 'Name' })
  await userEvent.clear(name)
  await userEvent.type(name, 'Northwind Group{Enter}')

  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Group' })).toBeInTheDocument()
  expect(sent[0]?.body).toEqual({ name: 'Northwind Group' })
})

test('deleting goes back to the table, and never asks for the deleted one again', async () => {
  let isDeleted = false
  let askedAfter = 0
  fakeBackend({
    'GET /organizations/1': () => {
      if (isDeleted) askedAfter += 1
      return isDeleted ? new Refusal(404, 'Gone.') : PAGE
    },
    'GET /organizations': () => (isDeleted ? [] : [NORTHWIND]),
    'DELETE /organizations/1': () => {
      isDeleted = true
      return null
    },
  })
  const router = openApp('/organizations/1')

  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const question = await screen.findByRole('alertdialog', { name: 'Delete Northwind Traders?' })
  expect(question).toHaveTextContent('Its 3 contacts and 2 deals will be kept, with no organization.')
  await userEvent.click(within(question).getByRole('button', { name: 'Delete' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/organizations')
  expect(await screen.findByText('Deleted Northwind Traders.')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
  expect(askedAfter).toBe(0)
})

test('a delete that fails says why and stays on the page', async () => {
  fakeBackend({ 'GET /organizations/1': PAGE, 'DELETE /organizations/1': new Refusal(500, 'Something went wrong.') })
  openApp('/organizations/1')

  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const question = await screen.findByRole('alertdialog')
  await userEvent.click(within(question).getByRole('button', { name: 'Delete' }))

  expect(await within(question).findByRole('alert')).toHaveTextContent('Something went wrong.')
})

test('one that has been deleted says so and leads to the table', async () => {
  fakeBackend({ 'GET /organizations/7': new Refusal(404, "That organization doesn't exist. It may have been deleted.") })
  openApp('/organizations/7')

  expect(await screen.findByRole('heading', { level: 1, name: 'Organization not found' })).toBeInTheDocument()
  expect(screen.getByText("That organization doesn't exist. It may have been deleted.")).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'See all organizations' })).toHaveAttribute('href', '/organizations')
})

test('an address that is no record number is not found, without asking the backend', async () => {
  fakeBackend({})
  openApp('/organizations/acme')

  expect(await screen.findByRole('heading', { level: 1, name: 'Organization not found' })).toBeInTheDocument()
})

test('one that cannot be loaded offers to try again', async () => {
  let isAnswering = false
  fakeBackend({ 'GET /organizations/1': () => (isAnswering ? PAGE : new Refusal(500, 'Something went wrong.')) })
  openApp('/organizations/1')

  const retry = await screen.findByRole('button', { name: 'Try again' })
  isAnswering = true
  await userEvent.click(retry)

  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Traders' })).toBeInTheDocument()
})
