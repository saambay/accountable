import { expect, type Locator, type Page } from '@playwright/test'

/** The row of the record with this name. */
export function row(page: Page, name: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: `Edit ${name}`, exact: true }) })
}

/** What one column shows, from the top. */
export async function column(page: Page, heading: string): Promise<string[]> {
  const headings = await page.getByRole('columnheader').allInnerTexts()
  const place = headings.findIndex((text) => text.trim() === heading)
  expect(place, `a column called ${heading}`).toBeGreaterThanOrEqual(0)
  return page.locator(`tbody td:nth-child(${place + 1})`).allInnerTexts()
}

export async function search(page: Page, text: string): Promise<void> {
  await page.getByRole('searchbox').fill(text)
}

export async function sortBy(page: Page, heading: string): Promise<void> {
  await page.getByRole('columnheader', { name: heading }).getByRole('button').click()
}

/** Opens a form or a question from the button with this name. */
export async function open(page: Page, button: string): Promise<Locator> {
  await page.getByRole('button', { name: button, exact: true }).click()
  const dialog = page.getByRole(button.startsWith('Delete') ? 'alertdialog' : 'dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

/** Finds and chooses a linked record in a form. */
export async function pick(page: Page, field: string, name: string): Promise<void> {
  await page.getByRole('combobox', { name: field }).click()
  await page
    .getByPlaceholder(/^Search/)
    .last()
    .fill(name)
  await page.getByRole('option', { name }).click()
}

/** Saves a form, or confirms a delete, and waits until it's done. */
export async function confirm(dialog: Locator, button: 'Save' | 'Delete'): Promise<void> {
  await dialog.getByRole('button', { name: button, exact: true }).click()
  await expect(dialog).toBeHidden()
}

/** The browser's own date, as a date box holds it. */
export function day(page: Page, daysFromToday = 0): Promise<string> {
  return page.evaluate((days) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return date.toLocaleDateString('en-CA')
  }, daysFromToday)
}
