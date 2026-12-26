import { dataIn } from './api'
import { expect, test } from './fixtures'
import { column, confirm, open, pick, row, search, sortBy } from './table'

test.beforeEach(async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.getByText('1 to 25 of 40 contacts')).toBeVisible()
})

test('one can be added with an organization, edited and deleted, and each change survives a refresh', async ({ page }) => {
  const form = await open(page, 'Add contact')
  await form.getByRole('textbox', { name: 'Name' }).fill('Aaron Vale')
  await form.getByRole('textbox', { name: 'Email' }).fill('aaron@example.com')
  await pick(page, 'Organization', 'Bluefin Foods')
  await confirm(form, 'Save')
  await page.reload()
  await expect(row(page, 'Aaron Vale')).toContainText('Bluefin Foods')
  await expect(row(page, 'Aaron Vale')).toContainText('Lead')

  const edit = await open(page, 'Edit Aaron Vale')
  await edit.getByRole('combobox', { name: 'Status' }).selectOption('Qualified')
  await confirm(edit, 'Save')
  await page.reload()
  await expect(row(page, 'Aaron Vale')).toContainText('Qualified')

  const question = await open(page, 'Delete Aaron Vale')
  await expect(question).toContainText('Their 1 status change will be deleted too.')
  await confirm(question, 'Delete')
  await page.reload()
  await expect(page.getByText('1 to 25 of 40 contacts')).toBeVisible()
  await expect(row(page, 'Aaron Vale')).toBeHidden()
})

test('the status filter, sort, search and page survive a refresh and the Back button', async ({ page }) => {
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('26 to 40 of 40 contacts')).toBeVisible()

  await page.getByRole('button', { name: 'Customer', exact: true }).click()
  await sortBy(page, 'Organization')
  await search(page, 'manager')
  await expect(page).toHaveURL('/contacts?status=Customer&sort=organization&q=manager')
  const found = await column(page, 'Name')
  expect(found.length).toBeGreaterThan(1)
  expect(new Set(await column(page, 'Status'))).toEqual(new Set(['Customer']))

  await page.reload()
  await expect.poll(() => column(page, 'Name')).toEqual(found)

  await page.getByRole('link', { name: 'Deals' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('searchbox')).toHaveValue('manager')
  expect(await column(page, 'Name')).toEqual(found)
})

test('statuses sort from lead to customer', async ({ page }) => {
  await sortBy(page, 'Status')
  await expect(row(page, (await column(page, 'Name'))[0] ?? '')).toContainText('Lead')

  await sortBy(page, 'Status')
  await expect.poll(async () => (await column(page, 'Status'))[0]).toBe('Customer')
})

test('deleting one keeps their deals', async ({ page, request }) => {
  const deals = async () =>
    dataIn<{ name: string; contact_name: string | null }[]>(await request.get('/api/deals'))
  const before = await deals()
  const name = before.find((deal) => deal.contact_name)?.contact_name ?? ''
  const theirs = before.filter((deal) => deal.contact_name === name).map((deal) => deal.name)

  await search(page, name)
  const question = await open(page, `Delete ${name}`)
  await expect(question).toContainText(`Their ${theirs.length} deal`)
  await confirm(question, 'Delete')

  const after = await deals()
  expect(after).toHaveLength(before.length)
  expect(after.filter((deal) => !deal.contact_name).map((deal) => deal.name)).toEqual(expect.arrayContaining(theirs))
  await page.reload()
  await expect(page.getByText('No contacts match your search.')).toBeVisible()
  await page.getByRole('button', { name: 'Show all contacts' }).click()
  await expect(page.getByText('1 to 25 of 39 contacts')).toBeVisible()

  const form = await open(page, 'Add contact')
  await form.getByRole('textbox', { name: 'Name' }).fill(name)
  await confirm(form, 'Save')
})
