import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal, type SentRequest } from '@/test/backend'
import { aContact, anOrganization } from '@/test/records'

const NORTHWIND = anOrganization()
const ACME = anOrganization({ id: 2, name: 'Acme', industry: 'Energy' })
const SAM = aContact()
const PAT = aContact({
  id: 2,
  name: 'Pat Rowe',
  email: null,
  phone: null,
  job_title: null,
  organization_id: null,
  organization_name: null,
  status: 'Customer',
})

function box(name: string): HTMLElement {
  return screen.getByRole('textbox', { name })
}

function picker(name: string): HTMLElement {
  return screen.getByRole('combobox', { name })
}

async function openForm(button: string): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  await screen.findByRole('dialog')
}

async function save(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
}

/** What the open list offers, from the top. */
function choices(): (string | null)[] {
  return screen.getAllByRole('option').map((option) => option.textContent)
}

test('the table shows each contact', async () => {
  fakeBackend({ 'GET /contacts': [PAT, SAM] })
  openApp('/contacts')

  const row = await screen.findByRole('row', { name: /Sam Lee/ })
  const cells = within(row)
    .getAllByRole('cell')
    .slice(0, 6)
    .map((cell) => cell.textContent)
  expect(cells).toEqual(['Sam Lee', 'Lead', 'Northwind Traders', 'Buyer', 'sam@example.com', '555 0100'])
})

test('the status filter shows one status, and statuses sort in their natural order', async () => {
  const contacts = [PAT, aContact({ id: 3, name: 'Quin', status: 'Qualified' }), SAM]
  fakeBackend({ 'GET /contacts': contacts })
  openApp('/contacts')
  const names = () =>
    screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

  await userEvent.click(await screen.findByRole('button', { name: 'Status' }))
  expect(names()).toEqual(['Sam Lee', 'Quin', 'Pat Rowe'])

  const filter = screen.getByRole('group', { name: 'Status' })
  await userEvent.click(within(filter).getByRole('button', { name: 'Customer' }))
  expect(names()).toEqual(['Pat Rowe'])
})

test('a new contact starts as a lead, and can be given an organization', async () => {
  const sent = fakeBackend({ 'GET /contacts': [SAM], 'GET /organizations': [ACME, NORTHWIND], 'POST /contacts': PAT })
  openApp('/contacts')
  await openForm('Add contact')
  expect(picker('Status')).toHaveValue('Lead')
  expect(picker('Organization')).toHaveTextContent('No organization')

  await userEvent.type(box('Name'), 'Pat Rowe')
  await userEvent.type(box('Phone'), '555 0199')
  await userEvent.click(picker('Organization'))
  await userEvent.type(screen.getByRole('combobox', { name: 'Search organizations' }), 'NORTH')
  expect(choices()).toEqual(['Northwind TradersRetail'])
  await userEvent.keyboard('{Enter}')
  expect(picker('Organization')).toHaveTextContent('Northwind Traders')
  await save()

  expect(await screen.findByText('Added Pat Rowe.')).toBeInTheDocument()
  expect(sent[0]?.body).toEqual({
    name: 'Pat Rowe',
    email: null,
    phone: '555 0199',
    job_title: null,
    organization_id: 1,
    status: 'Lead',
  })
})

test('an organization can be cleared, and the status changed', async () => {
  const sent = fakeBackend({
    'GET /contacts': [SAM],
    'GET /organizations': [ACME, NORTHWIND],
    'PATCH /contacts/1': SAM,
  })
  openApp('/contacts')
  await openForm('Edit Sam Lee')
  expect(picker('Organization')).toHaveTextContent('Northwind Traders')

  await userEvent.click(picker('Organization'))
  await userEvent.click(await screen.findByRole('option', { name: 'No organization' }))
  await userEvent.selectOptions(picker('Status'), 'Qualified')
  await save()

  await waitFor(() => expect(sent[0]?.body).toEqual({ organization_id: null, status: 'Qualified' }))
})

test('Escape closes the list and leaves the form open', async () => {
  fakeBackend({ 'GET /contacts': [SAM], 'GET /organizations': [ACME, NORTHWIND] })
  openApp('/contacts')
  await openForm('Edit Sam Lee')
  await userEvent.click(picker('Organization'))
  await screen.findByRole('option', { name: /Acme/ })

  await userEvent.keyboard('{Escape}')

  await waitFor(() => expect(screen.queryByRole('option', { name: /Acme/ })).not.toBeInTheDocument())
  expect(screen.getByRole('dialog', { name: 'Edit Sam Lee' })).toBeInTheDocument()
  await waitFor(() => expect(picker('Organization')).toHaveFocus())
})

test('the list opens at the current choice, so Enter twice changes nothing', async () => {
  fakeBackend({ 'GET /contacts': [SAM], 'GET /organizations': [ACME, NORTHWIND] })
  openApp('/contacts')
  await openForm('Edit Sam Lee')

  picker('Organization').focus()
  await userEvent.keyboard('{Enter}')
  const current = await screen.findByRole('option', { name: /Northwind Traders/ })
  await waitFor(() => expect(current).toHaveAttribute('aria-selected', 'true'))
  await userEvent.keyboard('{Enter}')

  await waitFor(() => expect(screen.queryByRole('option', { name: /Acme/ })).not.toBeInTheDocument())
  expect(picker('Organization')).toHaveTextContent('Northwind Traders')
})

test('a long list shows the first 50 and says to type for the rest', async () => {
  const many = Array.from({ length: 5000 }, (_, index) =>
    anOrganization({ id: index + 1, name: `Company ${index + 1}` }),
  )
  fakeBackend({ 'GET /contacts': [PAT], 'GET /organizations': many })
  openApp('/contacts')
  await openForm('Edit Pat Rowe')
  await userEvent.click(picker('Organization'))

  await screen.findByRole('option', { name: /Company 1Retail/ })
  expect(screen.getAllByRole('option')).toHaveLength(51) // with "No organization"
  expect(screen.getByText('Showing 50 of 5,000. Type to find the others.')).toBeInTheDocument()

  await userEvent.type(screen.getByRole('combobox', { name: 'Search organizations' }), 'company 4321')
  expect(choices()).toEqual(['Company 4321Retail'])

  await userEvent.type(screen.getByRole('combobox', { name: 'Search organizations' }), 'x')
  expect(screen.getByText('No organizations match.')).toBeInTheDocument()
})

test('a current choice beyond the first 50 is kept by Enter too', async () => {
  const many = Array.from({ length: 60 }, (_, index) => anOrganization({ id: index + 1, name: `Company ${index + 1}` }))
  const member = aContact({ organization_id: 60, organization_name: 'Company 60' })
  fakeBackend({ 'GET /contacts': [member], 'GET /organizations': many })
  openApp('/contacts')
  await openForm('Edit Sam Lee')
  await userEvent.click(picker('Organization'))
  await screen.findByRole('option', { name: /Company 1Retail/ })

  await userEvent.keyboard('{Enter}{Escape}')

  await waitFor(() => expect(screen.queryByRole('option', { name: /Company/ })).not.toBeInTheDocument())
  expect(picker('Organization')).toHaveTextContent('Company 60')
})

test('a list that cannot be loaded says so', async () => {
  fakeBackend({
    'GET /contacts': [PAT],
    'GET /organizations': new Refusal(500, 'Something went wrong. Please try again.'),
  })
  openApp('/contacts')
  await openForm('Edit Pat Rowe')
  await userEvent.click(picker('Organization'))

  expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument()
})

async function saveWithEmail(email: string): Promise<SentRequest[]> {
  const sent = fakeBackend({ 'GET /contacts': [PAT], 'GET /organizations': [], 'PATCH /contacts/2': PAT })
  openApp('/contacts')
  await openForm('Edit Pat Rowe')

  await userEvent.type(box('Phone'), '1')
  if (email) await userEvent.type(box('Email'), email)
  await save()
  return sent
}

test.each(['sam', 'sam@example', 'sam lee@example.com'])('the email "%s" is refused', async (email) => {
  const sent = await saveWithEmail(email)

  expect(await screen.findByText('Enter an email address, such as sam@example.com.')).toBeInTheDocument()
  expect(sent).toEqual([])
})

test.each(['sam@example.com', ''])('the email "%s" is accepted', async (email) => {
  const sent = await saveWithEmail(email)

  await waitFor(() => expect(sent).toHaveLength(1))
})

test('deleting says what happens to their deals and activities', async () => {
  fakeBackend({ 'GET /contacts': [aContact({ deal_count: 2, activity_count: 1 })] })
  openApp('/contacts')

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Sam Lee' }))

  expect(await screen.findByRole('alertdialog', { name: 'Delete Sam Lee?' })).toHaveTextContent(
    'Their 2 deals will be kept, with their timelines but no main contact. Their own 1 activity will be deleted too.',
  )
})
