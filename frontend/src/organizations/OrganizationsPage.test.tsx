import { onlineManager } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend, Refusal } from '@/test/backend'
import { anOrganization } from '@/test/records'

const NORTHWIND = anOrganization()
const ACME = anOrganization({
  id: 2,
  name: 'Acme',
  website: null,
  industry: 'Energy',
  notes: null,
  contact_count: 0,
  deal_count: 0,
})

afterEach(() => {
  onlineManager.setOnline(true)
})

function box(name: string): HTMLElement {
  return screen.getByRole(/^(Industry)$/.test(name) ? 'combobox' : 'textbox', { name })
}

async function openForm(button: string): Promise<HTMLElement> {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  return screen.findByRole('dialog')
}

async function save(): Promise<void> {
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save' }))
}

test('the table shows each organization with its counts and open value', async () => {
  fakeBackend({ 'GET /organizations': [NORTHWIND, ACME] })
  openApp('/organizations')

  const row = await screen.findByRole('row', { name: /Northwind/ })
  const cells = within(row)
    .getAllByRole('cell')
    .slice(0, 6)
    .map((cell) => cell.textContent)
  expect(cells).toEqual(['Northwind Traders', 'Retail', 'northwind.example.com', '3', '1', '$12,500'])
  expect(within(row).getByRole('link', { name: 'northwind.example.com' })).toHaveAttribute(
    'href',
    'https://northwind.example.com/',
  )
})

test('adding one sends what was typed, shows it in the table and says so', async () => {
  const saved = [NORTHWIND]
  const sent = fakeBackend({
    'GET /organizations': () => saved,
    'POST /organizations': (body: unknown) => {
      const added = anOrganization({ id: 9, ...(body as object) })
      saved.push(added)
      return added
    },
  })
  openApp('/organizations')
  await openForm('Add organization')
  expect(box('Name')).toHaveFocus()

  await userEvent.type(box('Name'), '  Birch & Co ')
  await userEvent.type(box('Website'), 'birch.example.com')
  await userEvent.type(box('Notes'), 'Met at the fair')
  await userEvent.type(box('Industry'), 'Design{Enter}')

  expect(await screen.findByRole('row', { name: /Birch & Co/ })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByText('Added Birch & Co.')).toBeInTheDocument()
  expect(sent).toEqual([
    {
      method: 'POST',
      path: '/organizations',
      body: { name: 'Birch & Co', website: 'birch.example.com', industry: 'Design', notes: 'Met at the fair' },
    },
  ])
})

test('editing starts from what is saved and sends only what was changed', async () => {
  const sent = fakeBackend({
    'GET /organizations': [NORTHWIND],
    'PATCH /organizations/1': { ...NORTHWIND, industry: null, notes: 'Prefers email.' },
  })
  openApp('/organizations')
  await openForm('Edit Northwind Traders')
  expect(box('Name')).toHaveValue('Northwind Traders')

  await userEvent.clear(box('Industry'))
  await userEvent.clear(box('Notes'))
  await userEvent.type(box('Notes'), 'Prefers email.')
  await save()

  expect(await screen.findByText('Saved Northwind Traders.')).toBeInTheDocument()
  expect(sent[0]?.body).toEqual({ industry: null, notes: 'Prefers email.' })
})

test('saving with nothing changed sends nothing', async () => {
  const sent = fakeBackend({ 'GET /organizations': [NORTHWIND] })
  openApp('/organizations')
  await openForm('Edit Northwind Traders')

  await save()

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(sent).toEqual([])
})

test('a form that is not right says what to fix and sends nothing', async () => {
  const sent = fakeBackend({ 'GET /organizations': [NORTHWIND] })
  openApp('/organizations')
  await openForm('Add organization')

  await userEvent.type(box('Name'), '   ')
  await userEvent.type(box('Website'), 'not a website')
  await save()

  expect(await screen.findByText('Name is required.')).toBeInTheDocument()
  expect(screen.getByText('Enter a web address, such as acme.com.')).toBeInTheDocument()
  expect(box('Name')).toHaveAccessibleDescription('Name is required.')
  expect(box('Name')).toBeInvalid()
  expect(box('Name')).toHaveFocus()
  expect(sent).toEqual([])
})

test.each(['acme.com', 'http://acme.com', 'https://www.acme.co.uk/about?x=1', ''])(
  'the website "%s" is accepted',
  async (website) => {
    const sent = fakeBackend({ 'GET /organizations': [NORTHWIND], 'POST /organizations': ACME })
    openApp('/organizations')
    await openForm('Add organization')

    await userEvent.type(box('Name'), 'Acme')
    if (website) await userEvent.type(box('Website'), website)
    await save()

    await waitFor(() => expect(sent).toHaveLength(1))
  },
)

test.each(['javascript:alert(1)', 'acme', 'mailto:sam@example.com', 'ftp://acme.com'])(
  'the website "%s" is refused',
  async (website) => {
    fakeBackend({ 'GET /organizations': [NORTHWIND] })
    openApp('/organizations')
    await openForm('Add organization')

    await userEvent.type(box('Name'), 'Acme')
    await userEvent.type(box('Website'), website)
    await save()

    expect(await screen.findByText('Enter a web address, such as acme.com.')).toBeInTheDocument()
  },
)

test("the backend's errors show by their field, and the form keeps what was typed", async () => {
  fakeBackend({
    'GET /organizations': [NORTHWIND],
    'POST /organizations': new Refusal(422, 'Industry can be up to 200 characters.', {
      industry: 'Industry can be up to 200 characters.',
    }),
  })
  openApp('/organizations')
  await openForm('Add organization')

  await userEvent.type(box('Name'), 'Acme')
  await save()

  await waitFor(() => expect(box('Industry')).toHaveAccessibleDescription('Industry can be up to 200 characters.'))
  expect(box('Name')).toHaveValue('Acme')
})

test("an error that isn't about a field shows in the form", async () => {
  fakeBackend({
    'GET /organizations': [NORTHWIND],
    'PATCH /organizations/1': new Refusal(404, "That organization doesn't exist. It may have been deleted."),
  })
  openApp('/organizations')
  await openForm('Edit Northwind Traders')

  await userEvent.type(box('Name'), '!')
  await save()

  const alert = await within(screen.getByRole('dialog')).findByRole('alert')
  expect(alert).toHaveTextContent("That organization doesn't exist. It may have been deleted.")
})

test('pressing Save twice adds one organization', async () => {
  let answer: (added: unknown) => void = () => {}
  const sent = fakeBackend({
    'GET /organizations': [NORTHWIND],
    'POST /organizations': () => new Promise((resolve) => (answer = resolve)),
  })
  openApp('/organizations')
  await openForm('Add organization')
  await userEvent.type(box('Name'), 'Acme{Enter}{Enter}')
  expect(screen.getByRole('button', { name: 'Saving' })).toBeDisabled()

  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('dialog')).toBeInTheDocument()

  answer(ACME)
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(sent).toHaveLength(1)
})

test('industries already in use are suggested once each', async () => {
  fakeBackend({
    'GET /organizations': [
      NORTHWIND,
      ACME,
      anOrganization({ id: 3, name: 'Birch' }),
      anOrganization({ id: 4, name: 'Cole', industry: null }),
    ],
  })
  openApp('/organizations')
  await openForm('Add organization')

  const suggestions = document.getElementById(box('Industry').getAttribute('list') ?? '')
  expect([...(suggestions?.querySelectorAll('option') ?? [])].map((option) => option.value)).toEqual([
    'Energy',
    'Retail',
  ])
})

test('closing a form with nothing changed just closes it, and focus goes back to the button', async () => {
  fakeBackend({ 'GET /organizations': [NORTHWIND] })
  openApp('/organizations')
  await openForm('Edit Northwind Traders')

  await userEvent.keyboard('{Escape}')

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Northwind Traders' })).toHaveFocus())
})

test.each([
  ['Escape', () => userEvent.keyboard('{Escape}')],
  ['Cancel', () => userEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
  ['the close button', () => userEvent.click(screen.getByRole('button', { name: 'Close' }))],
])('closing a form with unsaved changes asks first (%s)', async (_way, close) => {
  fakeBackend({ 'GET /organizations': [NORTHWIND] })
  openApp('/organizations')
  await openForm('Edit Northwind Traders')
  await userEvent.type(box('Name'), '!')

  await close()
  const question = await screen.findByRole('alertdialog', { name: 'Discard your changes?' })
  await userEvent.click(within(question).getByRole('button', { name: 'Keep editing' }))
  expect(box('Name')).toHaveValue('Northwind Traders!')

  await close()
  await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await openForm('Edit Northwind Traders')
  expect(box('Name')).toHaveValue('Northwind Traders')
})

test('leaving the page with unsaved changes asks first', async () => {
  fakeBackend({ 'GET /organizations': [NORTHWIND] })
  const router = openApp('/')
  await router.navigate('/organizations')
  await openForm('Add organization')
  await userEvent.type(box('Name'), 'Acme')

  await router.navigate(-1)
  await userEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
  expect(router.state.location.pathname).toBe('/organizations')
  expect(box('Name')).toHaveValue('Acme')

  await router.navigate(-1)
  await userEvent.click(await screen.findByRole('button', { name: 'Discard' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
})

test('deleting asks first, with the real numbers', async () => {
  let saved = [NORTHWIND, ACME]
  const sent = fakeBackend({
    'GET /organizations': () => saved,
    'DELETE /organizations/1': () => {
      saved = [ACME]
      return null
    },
  })
  openApp('/organizations')

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Northwind Traders' }))
  const question = await screen.findByRole('alertdialog', { name: 'Delete Northwind Traders?' })
  expect(question).toHaveTextContent('Its 3 contacts and 2 deals will be kept, with no organization.')
  expect(within(question).getByRole('button', { name: 'Cancel' })).toHaveFocus()
  await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }))
  expect(sent).toEqual([])

  await userEvent.click(screen.getByRole('button', { name: 'Delete Northwind Traders' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))

  expect(await screen.findByText('Deleted Northwind Traders.')).toBeInTheDocument()
  expect(screen.queryByRole('row', { name: /Northwind/ })).not.toBeInTheDocument()
  expect(sent).toEqual([{ method: 'DELETE', path: '/organizations/1', body: undefined }])
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
})

test('a delete that fails says why', async () => {
  fakeBackend({
    'GET /organizations': [NORTHWIND],
    'DELETE /organizations/1': new Refusal(500, 'Something went wrong. Please try again.'),
  })
  openApp('/organizations')

  await userEvent.click(await screen.findByRole('button', { name: 'Delete Northwind Traders' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))

  const alert = await within(screen.getByRole('alertdialog')).findByRole('alert')
  expect(alert).toHaveTextContent('Something went wrong. Please try again.')
})

test('it says when it is loading', async () => {
  fakeBackend({ 'GET /organizations': () => new Promise(() => {}) })
  openApp('/organizations')

  expect(await screen.findByText('Loading organizations')).toBeInTheDocument()
})

test('with nothing yet, it says what to add first', async () => {
  fakeBackend({ 'GET /organizations': [] })
  openApp('/organizations')

  expect(await screen.findByText('No organizations yet')).toBeInTheDocument()
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  await openForm('Add organization')
})

test('when loading fails, Try again loads it', async () => {
  let isWorking = false
  fakeBackend({
    'GET /organizations': () => (isWorking ? [NORTHWIND] : new Refusal(500, 'Something went wrong. Please try again.')),
  })
  openApp('/organizations')

  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again.')
  isWorking = true
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('row', { name: /Northwind/ })).toBeInTheDocument()
})

test('it works with the network off, since the backend is on this computer', async () => {
  onlineManager.setOnline(false)
  const sent = fakeBackend({ 'GET /organizations': [NORTHWIND], 'POST /organizations': ACME })
  openApp('/organizations')
  await openForm('Add organization')

  await userEvent.type(box('Name'), 'Acme{Enter}')

  expect(await screen.findByText('Added Acme.')).toBeInTheDocument()
  expect(sent).toHaveLength(1)
})
