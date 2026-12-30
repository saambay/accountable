import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { row } from './table'

const MOST_STOPS = 150

/** Presses Tab until the focus is on the control with this name, as someone without a mouse does. */
async function tabTo(page: Page, name: string): Promise<void> {
  for (let stop = 0; stop < MOST_STOPS; stop++) {
    await page.keyboard.press('Tab')
    const { reached, isVisible } = await page.evaluate((wanted) => {
      const element = document.activeElement as HTMLInputElement
      const label = element.getAttribute('aria-label') ?? element.labels?.[0]?.innerText ?? element.innerText
      return {
        reached: label.replace('*', '').trim() === wanted,
        isVisible: getComputedStyle(element).outlineStyle !== 'none',
      }
    }, name)
    if (!reached) continue
    expect(isVisible, `the focus shows on ${name}`).toBe(true)
    return
  }
  throw new Error(`Tab never reached ${name}`)
}

async function press(page: Page, name: string): Promise<void> {
  await tabTo(page, name)
  await page.keyboard.press('Enter')
}

test('a table can be opened, filtered, sorted, paged, edited and deleted from', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await press(page, 'Contacts')
  await expect(page.getByText('1 to 25 of 40 contacts')).toBeVisible()

  await press(page, 'Next page')
  await expect(page.getByText('26 to 40 of 40 contacts')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next page' })).toBeFocused()

  await page.goto('/contacts')
  await expect(row(page, 'Amy Thornton')).toBeVisible()
  await press(page, 'Customer')
  await expect(page).toHaveURL('/contacts?status=Customer')
  await press(page, 'Name')
  await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending')

  await page.goto('/contacts')
  await expect(row(page, 'Amy Thornton')).toBeVisible()
  await press(page, 'Edit Amy Thornton')
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  await page.keyboard.type('Amy Keys') // The form opens with the name selected.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Edit Amy Keys' })).toBeFocused()

  await press(page, 'Delete Amy Keys')
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await press(page, 'Delete')
  await expect(row(page, 'Amy Keys')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('a deal can be opened, and an activity logged on it and deleted', async ({ page }) => {
  await page.goto('/deals')
  await expect(row(page, 'Annual support contract')).toBeVisible()
  await press(page, 'Annual support contract')
  await expect(page.getByRole('heading', { level: 1, name: 'Annual support contract' })).toBeVisible()

  await press(page, 'Log activity')
  await expect(page.getByRole('combobox', { name: 'Type' })).toBeFocused()
  await page.keyboard.type('C')
  await tabTo(page, 'Description')
  await page.keyboard.type('Rang without a mouse')
  await press(page, 'Save')
  const entry = page.getByRole('listitem').filter({ hasText: 'Rang without a mouse' })
  await expect(entry).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log activity' })).toBeFocused()

  const remove = await entry.getByRole('button', { name: /^Delete call/ }).getAttribute('aria-label')
  await press(page, remove ?? '')
  await press(page, 'Delete')
  await expect(entry).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})
