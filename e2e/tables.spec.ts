import { execFileSync } from 'node:child_process'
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
  const add = async (kind: string, data: object): Promise<number> =>
    (await (await request.post(`/api/${kind}`, { headers, data })).json()).data.id
  const organization_id = await add('organizations', { name: LONG, industry: LONG, website: `${LONG.slice(0, 60)}.com/${LONG}` })
  const contact_id = await add('contacts', { name: LONG, job_title: LONG, phone: LONG, organization_id })
  await add('deals', { name: LONG, organization_id, contact_id, value: 999_999_999_999, close_date: '2020-01-01' })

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

test('an empty app says what to add first on each screen', async ({ page }) => {
  execFileSync(process.execPath, ['scripts/empty.mjs', '--yes'], { stdio: 'pipe' })

  for (const { address, add, empty } of TABLES) {
    await page.goto(address)
    await expect(page.getByRole('heading', { name: empty })).toBeVisible()
    const form = await open(page, add)
    await form.getByRole('button', { name: 'Cancel' }).click()
    await expect(form).toBeHidden()
  }
})
