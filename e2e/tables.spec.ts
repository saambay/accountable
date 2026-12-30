import type { Locator, Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { dataIn } from './api'
import { expect, test } from './fixtures'
import { open } from './table'

const TABLES = [
  { address: '/organizations', add: 'Add organization', empty: 'No organizations yet' },
  { address: '/contacts', add: 'Add contact', empty: 'No contacts yet' },
  { address: '/deals', add: 'Add deal', empty: 'No deals yet' },
]
const LONG = 'Averyveryverylongnamewithoutanyspaces'.repeat(5)

test('nothing scrolls sideways at 1280 pixels, even with long names and a scroll bar', async ({ page, request }) => {
  const headers = { 'Content-Type': 'application/json' }
  const addRecord = async (kind: string, data: object): Promise<number> => {
    const { id } = await dataIn<{ id: number }>(await request.post(`/api/${kind}`, { headers, data }))
    return id
  }
  const organization_id = await addRecord('organizations', {
    name: LONG,
    industry: LONG,
    website: `${LONG.slice(0, 60)}.com/${LONG}`,
  })
  const contact_id = await addRecord('contacts', { name: LONG, job_title: LONG, phone: LONG, organization_id })
  const deal = { name: LONG, organization_id, contact_id, value: 999_999_999_999, close_date: '2020-01-01' }
  const deal_id = await addRecord('deals', deal)
  await addRecord('activities', { type: 'Note', deal_id, description: LONG, follow_up_date: '2020-01-01' })
  await addRecord('deals', { name: 'Huge sale', value: 999_999_999_999, stage: 'Won' })

  await page.setViewportSize({ width: 1265, height: 800 }) // A 1280-pixel window, less a 15-pixel scroll bar
  for (const { address, add } of TABLES) {
    await page.goto(`${address}?q=${LONG}`)
    await expect(page.getByRole('row')).toHaveCount(2)
    const wide = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cells: [...document.querySelectorAll('td, th')]
        .filter((cell) => cell.scrollWidth > cell.clientWidth + 1)
        .map((cell) => cell.textContent),
    }))
    expect(wide, address).toEqual({ page: 0, cells: [] })

    const form = await open(page, add)
    expect(await form.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  }

  for (const address of [
    `/organizations/${organization_id}`,
    `/contacts/${contact_id}`,
    `/deals/${deal_id}`,
    '/pipeline',
    '/',
  ]) {
    await page.goto(address)
    await expect(page.getByRole('main').getByRole('listitem').first()).toBeVisible()
    const wide = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      panels: [...document.querySelectorAll('main section, main header, main li')]
        .filter((part) => part.scrollWidth > part.clientWidth + 1)
        .map((part) => part.textContent),
    }))
    expect(wide, address).toEqual({ page: 0, panels: [] })
  }
})

test('every form can be filled in and saved with the keyboard alone', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('Keyboard deal')
  await page.keyboard.press('Tab') // Organization
  await page.keyboard.press('Enter')
  await page.keyboard.type('alder')
  await expect(page.getByRole('option', { name: /Alder Legal/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('combobox', { name: 'Organization' })).toBeFocused()
  await page.keyboard.press('Tab') // Main contact
  await page.keyboard.press('Tab') // Stage
  await page.keyboard.type('P')
  await page.keyboard.press('Tab') // Value
  await page.keyboard.type('900')
  await expect(page.getByRole('textbox', { name: 'Probability (%)' })).toHaveValue('50')
  await page.keyboard.press('Enter')

  await expect(page.getByText('Added Keyboard deal.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add deal' })).toBeFocused()
})

test('it loads and saves with the network off', async ({ page }) => {
  await page.goto('/organizations')
  // The browser says it's offline, but this computer still answers.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { value: false })
    window.dispatchEvent(new Event('offline'))
  })

  await page.getByRole('link', { name: 'Deals' }).click()
  await expect(page.getByRole('row').nth(1)).toBeVisible()
  const form = await open(page, 'Add deal')
  await form.getByRole('textbox', { name: 'Name' }).fill('Offline deal')
  await form.getByRole('textbox', { name: 'Value ($)' }).fill('1')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Added Offline deal.')).toBeVisible()
})

/** Clicks twice in the same place, whatever is there by the second click. */
async function doubleClick(page: Page, button: Locator, pause: number): Promise<void> {
  await button.scrollIntoViewIfNeeded()
  await button.hover()
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForTimeout(pause)
  await page.mouse.down()
  await page.mouse.up()
}

test('a double click opens a form and leaves it open', async ({ page }) => {
  await page.goto('/deals')
  for (const pause of [60, 200, 350]) {
    await doubleClick(page, page.getByRole('button', { name: 'Add deal' }), pause)
    const form = page.getByRole('dialog', { name: 'Add deal' })
    await page.waitForTimeout(300) // Long enough for a closing form to have gone
    await expect(form).toBeVisible()

    // After that moment, a click outside closes it as usual.
    await page.waitForTimeout(400)
    await page.mouse.click(5, 5)
    await expect(form).toBeHidden()
  }
})

test('Next stays under the pointer, so it can be clicked again and again', async ({ page, request }) => {
  const headers = { 'Content-Type': 'application/json' }
  for (let number = 0; number < 60; number++) {
    // Long names in some places make the pages different heights.
    const name = `Paging ${String(number).padStart(2, '0')}${number > 30 && number < 45 ? ' with a name that takes two lines' : ''}`
    await request.post('/api/organizations', { headers, data: { name } })
  }
  await page.goto('/organizations?q=Paging')
  await expect(page.getByText('1 to 25 of 60 organizations')).toBeVisible()
  const next = page.getByRole('button', { name: 'Next page' })
  await next.scrollIntoViewIfNeeded()
  const before = await next.boundingBox()
  await next.click()
  await expect(page.getByText('26 to 50 of 60 organizations')).toBeVisible()
  expect((await next.boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0)

  await page.goBack()
  await expect(page.getByText('1 to 25 of 60 organizations')).toBeVisible()
  await doubleClick(page, next, 200)
  await expect(page.getByText('51 to 60 of 60 organizations')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('an empty app says what to add first on each screen', async ({ page }) => {
  execFileSync(process.execPath, ['scripts/empty.mjs', '--yes'], { stdio: 'pipe' })

  const pipeline = { address: '/pipeline', add: 'Add deal', empty: 'No deals in the pipeline' }
  const dashboard = { address: '/', add: 'Add deal', empty: 'Nothing to show yet' }
  for (const { address, add, empty } of [...TABLES, pipeline, dashboard]) {
    await page.goto(address)
    await expect(page.getByRole('heading', { name: empty })).toBeVisible()
    const form = await open(page, add)
    await form.getByRole('button', { name: 'Cancel' }).click()
    await expect(form).toBeHidden()
  }
})
