import { dataIn } from './api'
import { expect, test } from './fixtures'
import { column, confirm, open, row, search, sortBy } from './table'

test.beforeEach(async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.getByText('15 organizations')).toBeVisible()
})

test('one can be added, edited and deleted, and each change survives a refresh', async ({ page }) => {
  const form = await open(page, 'Add organization')
  await form.getByRole('textbox', { name: 'Name' }).fill('Birch & Co')
  await form.getByRole('textbox', { name: 'Website' }).fill('birch.example.com')
  await form.getByRole('combobox', { name: 'Industry' }).fill('Design')
  await confirm(form, 'Save')
  await expect(page.getByText('Added Birch & Co.')).toBeVisible()
  await page.reload()
  await expect(row(page, 'Birch & Co')).toContainText('birch.example.com')
  await expect(row(page, 'Birch & Co').getByRole('link', { name: 'birch.example.com' })).toHaveAttribute(
    'href',
    'https://birch.example.com',
  )

  const edit = await open(page, 'Edit Birch & Co')
  await edit.getByRole('textbox', { name: 'Name' }).fill('Birch and Company')
  await confirm(edit, 'Save')
  await page.reload()
  await expect(row(page, 'Birch and Company')).toContainText('Design')

  const question = await open(page, 'Delete Birch and Company')
  await expect(question).toContainText('It has no contacts or deals.')
  await confirm(question, 'Delete')
  await page.reload()
  await expect(page.getByText('15 organizations')).toBeVisible()
  await expect(row(page, 'Birch and Company')).toBeHidden()
})

test('the table can be searched and sorted, and a refresh keeps both', async ({ page }) => {
  await sortBy(page, 'Open value')
  await sortBy(page, 'Open value')
  const values = (await column(page, 'Open value')).map((text) => Number(text.replace(/\D/g, '')))
  expect(values).toEqual(values.toSorted((a, b) => b - a))

  await search(page, 'RETAIL')
  await expect(page.getByText(/^\d organizations$/)).toBeVisible()
  const found = await column(page, 'Name')
  expect(new Set(await column(page, 'Industry'))).toEqual(new Set(['Retail']))

  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('RETAIL')
  await expect(page.getByRole('columnheader', { name: 'Open value' })).toHaveAttribute('aria-sort', 'descending')
  expect(await column(page, 'Name')).toEqual(found)
})

test('typing quickly loses no letters', async ({ page }) => {
  await page.getByRole('searchbox').pressSequentially('brightwater hotels')

  await expect(page.getByRole('searchbox')).toHaveValue('brightwater hotels')
  await expect(page.getByText('1 organization', { exact: true })).toBeVisible()
  await expect(page).toHaveURL('/organizations?q=brightwater+hotels')
})

test('deleting shows the real numbers, and keeps the contacts and deals', async ({ page, request }) => {
  const linkedTo = async (kind: string, name: string | null): Promise<string[]> => {
    const records = await dataIn<{ name: string; organization_name: string | null }[]>(
      await request.get(`/api/${kind}`),
    )
    return records.filter((record) => record.organization_name === name).map((record) => record.name)
  }
  const contacts = await linkedTo('contacts', 'Kestrel Logistics')
  const deals = await linkedTo('deals', 'Kestrel Logistics')
  expect(contacts.length).toBeGreaterThan(1)
  expect(deals.length).toBeGreaterThan(1)

  const question = await open(page, 'Delete Kestrel Logistics')
  await expect(question).toContainText(
    `Its ${contacts.length} contacts and ${deals.length} deals will be kept, with no organization.`,
  )
  await question.getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page, 'Kestrel Logistics')).toBeVisible()

  await confirm(await open(page, 'Delete Kestrel Logistics'), 'Delete')
  await expect(row(page, 'Kestrel Logistics')).toBeHidden()
  expect(await linkedTo('contacts', null)).toEqual(expect.arrayContaining(contacts))
  expect(await linkedTo('deals', null)).toEqual(expect.arrayContaining(deals))

  await confirm(
    await open(page, 'Add organization').then(async (form) => {
      await form.getByRole('textbox', { name: 'Name' }).fill('Kestrel Logistics')
      return form
    }),
    'Save',
  )
})

test('a save that fails says so, keeps the form, and works the second time', async ({ page, consoleErrors }) => {
  await page.route('**/api/organizations', async (route) => {
    if (route.request().method() === 'POST') await route.abort()
    else await route.continue()
  })
  const form = await open(page, 'Add organization')
  await form.getByRole('textbox', { name: 'Name' }).fill('Dunmore Ltd')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.getByRole('alert')).toContainText("Accountable isn't answering.")
  expect(consoleErrors.splice(0)).toEqual([expect.stringContaining('ERR_FAILED')])

  await page.unroute('**/api/organizations')
  await confirm(form, 'Save')
  await expect(row(page, 'Dunmore Ltd')).toBeVisible()
  await confirm(await open(page, 'Delete Dunmore Ltd'), 'Delete')
})

test("its page shows what's linked, and adds a contact and a deal to it", async ({ page }) => {
  await page.getByRole('link', { name: 'Kestrel Logistics' }).click()
  const name = 'Kestrel Logistics'
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

  const contactForm = await open(page, 'Add contact')
  await expect(contactForm.getByRole('combobox', { name: 'Organization' })).toHaveText(name)
  await contactForm.getByRole('textbox', { name: 'Name' }).fill('Aaron Vale')
  await confirm(contactForm, 'Save')
  const dealForm = await open(page, 'Add deal')
  await expect(dealForm.getByRole('combobox', { name: 'Organization' })).toHaveText(name)
  await dealForm.getByRole('textbox', { name: 'Name' }).fill('Aardvark enclosure')
  await dealForm.getByRole('textbox', { name: 'Value ($)' }).fill('700')
  await confirm(dealForm, 'Save')
  await page.reload()

  // Each record leads to the next, and deleting one goes back to its table.
  await page.getByRole('link', { name: 'Aardvark enclosure' }).click()
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('$700')
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible()
  await confirm(await open(page, 'Delete'), 'Delete')
  await expect(page).toHaveURL('/deals')
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeFocused()
  await expect(page.getByText('1 to 25 of 45 deals')).toBeVisible()

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await page.getByRole('link', { name: 'Aaron Vale' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Aaron Vale' })).toBeVisible()
  await confirm(await open(page, 'Delete'), 'Delete')
  await expect(page).toHaveURL('/contacts')
  await expect(page.getByText('1 to 25 of 40 contacts')).toBeVisible()
})
