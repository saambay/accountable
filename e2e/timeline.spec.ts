import type { Locator, Page } from '@playwright/test'
import { dataIn } from './api'
import { expect, test } from './fixtures'
import { confirm, day, open } from './table'

function entries(page: Page): Locator {
  return page.getByRole('list', { name: 'Timeline' }).getByRole('listitem')
}

async function openRecord(page: Page, kind: 'contacts' | 'deals', name: string): Promise<void> {
  await page.goto(`/${kind}?q=${encodeURIComponent(name)}`)
  await page.getByRole('link', { name, exact: true }).first().click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

test('an activity can be logged, edited, marked done and deleted, and each change survives a refresh', async ({
  page,
}) => {
  await openRecord(page, 'deals', 'Site safety upgrade')
  await expect(entries(page).first()).toBeVisible()
  const before = await entries(page).count()

  const form = await open(page, 'Log activity')
  await form.getByRole('combobox', { name: 'Type' }).selectOption('Call')
  await form.getByRole('textbox', { name: 'Description' }).fill('Asked for two more barriers.')
  await form.getByLabel('Follow-up date').fill(await day(page, -1))
  await confirm(form, 'Save')
  await page.reload()
  await expect(entries(page)).toHaveCount(before + 1)
  const logged = entries(page).first()
  await expect(logged).toContainText('Asked for two more barriers.')
  await expect(logged).toContainText('Overdue')

  await logged.getByRole('button', { name: /^Edit call/ }).click()
  const edit = page.getByRole('dialog', { name: 'Edit activity' })
  await edit.getByRole('textbox', { name: 'Description' }).fill('Asked for three more barriers.')
  await edit.getByLabel('Follow-up date').fill(await day(page, 1))
  await confirm(edit, 'Save')
  await page.reload()
  await expect(entries(page).first()).toContainText('Asked for three more barriers.')
  await expect(entries(page).first()).toContainText('Upcoming')

  const height = (await entries(page).first().boundingBox())?.height
  await entries(page).first().getByRole('checkbox').click()
  await expect(entries(page).first()).not.toContainText('Upcoming')
  // Nothing below it jumps when the badge goes.
  expect((await entries(page).first().boundingBox())?.height).toBe(height)
  await page.reload()
  await expect(entries(page).first().getByRole('checkbox')).toBeChecked()
  await entries(page).first().getByRole('checkbox').click()
  await expect(entries(page).first()).toContainText('Upcoming')

  await entries(page)
    .first()
    .getByRole('button', { name: /^Delete call/ })
    .click()
  const question = page.getByRole('alertdialog', { name: 'Delete this call?' })
  await expect(question).toContainText('will be deleted too.')
  await confirm(question, 'Delete')
  await page.reload()
  await expect(entries(page)).toHaveCount(before)
})

test("a stage change shows in the deal's timeline and its main contact's, newest first", async ({ page }) => {
  await openRecord(page, 'deals', 'Annual support contract')
  // Logged in the same minute as the stage change, which still has to come above it.
  const form = await open(page, 'Log activity')
  await form.getByRole('textbox', { name: 'Description' }).fill('Ready to sign.')
  await confirm(form, 'Save')

  const edit = await open(page, 'Edit')
  await edit.getByRole('combobox', { name: 'Stage' }).selectOption('Won')
  await confirm(edit, 'Save')
  await expect(entries(page).nth(0)).toContainText('Moved from Negotiation to Won')
  await expect(entries(page).nth(1)).toContainText('Ready to sign.')
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('100%')

  await page.getByRole('link', { name: 'Ravi Kapoor' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ravi Kapoor' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Details' })).toContainText('Customer')
  const move = entries(page).filter({ hasText: 'Moved from Negotiation to Won' })
  await expect(move.getByRole('link', { name: 'Annual support contract' })).toBeVisible()
  await expect(entries(page).filter({ hasText: 'to Customer' })).toHaveCount(1)
})

test('an activity logged on a contact goes in their timeline', async ({ page }) => {
  await openRecord(page, 'contacts', 'Dana Whitlock')
  const form = await open(page, 'Log activity')
  await form.getByRole('combobox', { name: 'Type' }).selectOption('Email')
  await form.getByRole('textbox', { name: 'Description' }).fill('Sent the brochure.')
  await confirm(form, 'Save')
  await page.reload()

  await expect(entries(page).first()).toContainText('Sent the brochure.')
  await expect(entries(page).first().getByRole('link')).toHaveCount(0)
})

test('a record deleted in another tab says so', async ({ page, request, consoleErrors }) => {
  const headers = { 'Content-Type': 'application/json' }
  const added = await request.post('/api/contacts', { headers, data: { name: 'Aaron Vale' } })
  const { id } = await dataIn<{ id: number }>(added)
  await page.goto(`/contacts/${id}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Aaron Vale' })).toBeVisible()
  await request.delete(`/api/contacts/${id}`, { headers })

  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Contact not found' })).toBeVisible()
  await expect.poll(() => consoleErrors.length).toBeGreaterThan(0)
  for (const error of consoleErrors.splice(0)) expect(error).toContain('404')
})
