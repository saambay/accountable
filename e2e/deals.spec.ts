import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { column, confirm, open, pick, row, search, sortBy } from './table'

test.beforeEach(async ({ page }) => {
  await page.goto('/deals')
  await expect(page.getByText('1 to 25 of 45 deals')).toBeVisible()
})

/** The browser's own date, as a date box holds it. */
function day(page: Page, daysFromToday = 0): Promise<string> {
  return page.evaluate((days) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return date.toLocaleDateString('en-CA')
  }, daysFromToday)
}

test('one can be added, won and deleted, and each change survives a refresh', async ({ page }) => {
  const form = await open(page, 'Add deal')
  await expect(form.getByLabel(/^Close date/)).toHaveValue(await day(page, 30))
  await form.getByRole('textbox', { name: 'Name' }).fill('Aardvark enclosure')
  await form.getByRole('textbox', { name: 'Value ($)' }).fill('12,500')
  await pick(page, 'Main contact', 'Ravi Kapoor')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Lantern Software')
  await confirm(form, 'Save')
  await page.reload()
  for (const text of ['Lantern Software', 'Ravi Kapoor', 'New', '$12,500', '10%']) {
    await expect(row(page, 'Aardvark enclosure')).toContainText(text)
  }

  const edit = await open(page, 'Edit Aardvark enclosure')
  await edit.getByRole('combobox', { name: 'Stage' }).selectOption('Won')
  await expect(edit.getByRole('textbox', { name: 'Probability (%)' })).toHaveValue('100')
  await expect(edit.getByLabel(/^Close date/)).toHaveValue(await day(page))
  await confirm(edit, 'Save')
  await page.reload()
  await expect(row(page, 'Aardvark enclosure')).toContainText('Won')
  await expect(row(page, 'Aardvark enclosure')).toContainText('100%')

  const question = await open(page, 'Delete Aardvark enclosure')
  await expect(question).toContainText(
    '$12,500 of won revenue will go from the dashboard. Its 1 stage change will be deleted too. ' +
      'Its organization and main contact will be kept.',
  )
  await confirm(question, 'Delete')
  await page.reload()
  await expect(page.getByText('1 to 25 of 45 deals')).toBeVisible()
})

test('what the form shows for each new stage is what gets saved', async ({ page }) => {
  await search(page, 'Case archive move')
  for (const stage of ['Won', 'Lost', 'Negotiation', 'Qualified']) {
    const form = await open(page, 'Edit Case archive move')
    await form.getByRole('combobox', { name: 'Stage' }).selectOption(stage)
    const probability = await form.getByRole('textbox', { name: 'Probability (%)' }).inputValue()
    const closeDate = await form.getByLabel(/^Close date/).inputValue()
    await confirm(form, 'Save')

    const saved = await open(page, 'Edit Case archive move')
    await expect(saved.getByRole('combobox', { name: 'Stage' })).toHaveValue(stage)
    await expect(saved.getByRole('textbox', { name: 'Probability (%)' })).toHaveValue(probability)
    await expect(saved.getByLabel(/^Close date/)).toHaveValue(closeDate)
    await page.keyboard.press('Escape')
    await expect(saved).toBeHidden()
  }
})

test('late deals have a Late badge, and only they do', async ({ page, request }) => {
  const { data } = await (await request.get('/api/deals')).json()
  const late = data.filter((deal: { is_late: boolean }) => deal.is_late).map((deal: { name: string }) => deal.name)
  expect(late.length).toBeGreaterThan(0)

  await search(page, 'late')
  await expect(page.getByText('Late', { exact: true })).toHaveCount(late.length)
  for (const name of late) await expect(row(page, name).getByText('Late', { exact: true })).toBeVisible()
})

test('the stage filter works from its buttons and from a link', async ({ page }) => {
  await page.getByRole('button', { name: 'Proposal', exact: true }).click()
  await expect(page).toHaveURL('/deals?stage=Proposal')
  await expect.poll(async () => new Set(await column(page, 'Stage'))).toEqual(new Set(['Proposal']))

  await page.goto('/deals?stage=Lost')
  await expect(page.getByText('7 deals')).toBeVisible()
  expect(new Set(await column(page, 'Stage'))).toEqual(new Set(['Lost']))
})

test('stages sort in the order of a sale', async ({ page }) => {
  await sortBy(page, 'Stage')

  await expect.poll(async () => (await column(page, 'Stage'))[0]).toBe('New')
  const stages = [...new Set(await column(page, 'Stage'))]
  expect(stages).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'].slice(0, stages.length))
  expect(stages.length).toBeGreaterThan(3)
})

test('a list in the form scrolls, and Escape closes only the list', async ({ page }) => {
  const form = await open(page, 'Add deal')
  const contacts = form.getByRole('combobox', { name: 'Main contact' })
  await contacts.click()
  const list = page.getByRole('listbox')
  await expect(list.getByRole('option')).toHaveCount(41)

  await list.hover()
  await page.mouse.wheel(0, 200)
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)

  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(contacts).toBeFocused()
  await expect(form).toBeVisible()
})
