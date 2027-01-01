import type { Locator, Page } from '@playwright/test'
import { faintText } from './contrast'
import { expect, test } from './fixtures'
import { open } from './table'

const SECTIONS = [
  { name: 'Dashboard', address: '/' },
  { name: 'Organizations', address: '/organizations' },
  { name: 'Contacts', address: '/contacts' },
  { name: 'Deals', address: '/deals' },
  { name: 'Pipeline', address: '/pipeline' },
]

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const MIDNIGHT = 'rgb(7, 59, 76)'

/** The button that switches mode, whichever one it offers. */
function toggle(page: Page): Locator {
  return page.getByRole('button', { name: /^(Dark|Light) mode$/ })
}

/** Opens every page as if dark mode had been chosen before. */
async function startInDarkMode(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('accountable-mode', 'dark'))
}

async function expectMode(page: Page, mode: 'light' | 'dark'): Promise<void> {
  await expect(toggle(page)).toHaveAccessibleName(mode === 'dark' ? 'Light mode' : 'Dark mode')
  await expect(page.locator('body')).toHaveCSS('background-color', mode === 'dark' ? DARK_PAGE : LIGHT_PAGE)
}

/** The color behind something, which may be set on what it's in. */
function surfaceOf(part: Locator): Promise<string> {
  return part.evaluate((element) => {
    const colors: string[] = []
    for (let next: Element | null = element; next; next = next.parentElement) {
      colors.push(getComputedStyle(next).backgroundColor)
    }
    return colors.find((color) => color !== 'rgba(0, 0, 0, 0)') ?? 'none'
  })
}

function surfacesOf(page: Page, headings: string[]): Promise<string[]> {
  return Promise.all(headings.map((name) => surfaceOf(page.getByRole('heading', { name, exact: true }))))
}

async function expectLoaded(page: Page): Promise<void> {
  await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(0)
}

async function goTo(page: Page, address: string, heading: string): Promise<void> {
  await page.goto(address)
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  await expectLoaded(page)
}

/** Opens the page of the first record in a table. */
async function openRecord(page: Page, table: string): Promise<void> {
  await page.goto(table)
  await page.locator('tbody').getByRole('link').first().click()
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
  await expectLoaded(page)
}

async function openFormWithErrors(page: Page): Promise<void> {
  await goTo(page, '/deals', 'Deals')
  const form = await open(page, 'Add deal')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.getByText('Name is required.')).toBeVisible()
}

/** Puts the pointer on a button, and waits until its color has finished changing. */
async function pointAt(button: Locator): Promise<void> {
  const before = await button.evaluate((element) => getComputedStyle(element).backgroundColor)
  await button.hover()
  await expect(button).not.toHaveCSS('background-color', before)
  await button.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)))
}

/** Everything someone can have on the screen that has text of its own. */
const SCREENS: { name: string; show: (page: Page) => Promise<void> }[] = [
  ...SECTIONS.map(({ name, address }) => ({
    name: `the ${name} section`,
    show: (page: Page) => goTo(page, address, name),
  })),
  { name: "an organization's page", show: (page) => openRecord(page, '/organizations') },
  { name: "a contact's page", show: (page) => openRecord(page, '/contacts') },
  { name: "a deal's page", show: (page) => openRecord(page, '/deals') },
  { name: "a page that doesn't exist", show: (page) => goTo(page, '/no-such-page', 'Page not found') },
  { name: 'a form with errors', show: openFormWithErrors },
  {
    name: 'a page with the pointer on its main button',
    show: async (page) => {
      await goTo(page, '/deals', 'Deals')
      await pointAt(page.getByRole('button', { name: 'Add deal', exact: true }))
    },
  },
  {
    name: 'a form with the pointer on Save',
    show: async (page) => {
      await goTo(page, '/deals', 'Deals')
      const form = await open(page, 'Add deal')
      await pointAt(form.getByRole('button', { name: 'Save' }))
    },
  },
  {
    name: 'an open list',
    show: async (page) => {
      await openFormWithErrors(page)
      await page.getByRole('combobox', { name: 'Organization' }).click()
      await page.getByRole('option').nth(1).hover()
      await expect(page.getByRole('option').nth(1)).toHaveAttribute('data-selected', 'true')
    },
  },
  {
    name: 'a delete dialog',
    show: async (page) => {
      await goTo(page, '/organizations', 'Organizations')
      await open(page, 'Delete Alder Legal')
    },
  },
  {
    name: 'a message with Undo',
    show: async (page) => {
      await goTo(page, '/', 'Dashboard')
      await page.getByRole('checkbox').first().click()
      await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
    },
  },
  {
    name: "a chart's readout",
    show: async (page) => {
      await goTo(page, '/', 'Dashboard')
      await page.getByRole('region', { name: 'Revenue won this month' }).getByRole('application').hover()
      await expect(page.locator('.recharts-tooltip-wrapper').first()).toContainText('$')
    },
  },
]

test("the app starts in light mode, whatever the computer's own setting", async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')

  await expectMode(page, 'light')
})

test('the toggle switches at once, and a reload keeps the choice', async ({ page }) => {
  await page.goto('/')
  let loads = 0
  page.on('load', () => loads++)

  await toggle(page).click()
  await expectMode(page, 'dark')
  expect(loads, 'pages loaded by switching').toBe(0)
  await page.reload()
  await expectMode(page, 'dark')

  await toggle(page).click()
  await expectMode(page, 'light')
  await page.reload()
  await expectMode(page, 'light')
})

test('the toggle is on every page, and dark mode stays on between them', async ({ page }) => {
  await page.goto('/')
  await toggle(page).click()

  for (const { name } of SECTIONS) {
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expectMode(page, 'dark')
  }
  await openRecord(page, '/contacts')
  await expectMode(page, 'dark')
  await goTo(page, '/no-such-page', 'Page not found')
  await expectMode(page, 'dark')
})

test('the page is already dark before the app has loaded', async ({ page }) => {
  await page.goto('/')
  await toggle(page).click()
  await page.route('**/src/main.tsx', () => {}) // Never answers.

  await page.reload({ waitUntil: 'commit' })

  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE)
  await expect(toggle(page)).toHaveCount(0)
})

test('the toggle works with the keyboard and keeps the focus', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Pipeline', exact: true }).focus()

  await page.keyboard.press('Tab')
  await expect(toggle(page)).toBeFocused()
  await expect(toggle(page)).toHaveCSS('outline-style', 'solid')

  await page.keyboard.press('Enter')
  await expectMode(page, 'dark')
  await expect(toggle(page)).toBeFocused()
  await page.keyboard.press('Space')
  await expectMode(page, 'light')
  await expect(toggle(page)).toBeFocused()
})

for (const { mode, outline } of [
  { mode: 'light', outline: 'rgb(17, 138, 178)' },
  { mode: 'dark', outline: 'rgb(15, 119, 153)' },
] as const) {
  test(`the focus on Undo stands out from its message in ${mode} mode`, async ({ page }) => {
    if (mode === 'dark') await startInDarkMode(page)
    await goTo(page, '/', 'Dashboard')
    await page.getByRole('checkbox').first().focus()
    await page.keyboard.press('Space')
    const undo = page.getByRole('button', { name: 'Undo' })
    await expect(undo).toBeVisible()

    await page.keyboard.press('Alt+KeyT') // Sonner's key for its messages
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    await expect(undo).toBeFocused()
    await expect(undo).toHaveCSS('outline-style', 'solid')
    await expect(undo).toHaveCSS('outline-color', outline)
  })
}

test('the toggle can be reached in a short window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 })
  // A long page, where the bar stays in its place and has to scroll by itself.
  await goTo(page, '/contacts', 'Contacts')

  await toggle(page).click()

  // All of it, give or take a fraction of a pixel.
  await expect(toggle(page)).toBeInViewport({ ratio: 0.99 })
  await expectMode(page, 'dark')
})

for (const { address, section, headings } of [
  {
    address: '/',
    section: 'Dashboard',
    headings: ['Revenue won this month', 'Deals won this month', 'Open pipeline', 'Expected revenue'],
  },
  { address: '/pipeline', section: 'Pipeline', headings: ['New', 'Qualified', 'Proposal', 'Negotiation'] },
]) {
  test(`the solid colors on the ${section} section are the same in both modes`, async ({ page }) => {
    await goTo(page, address, section)
    const inLight = await surfacesOf(page, headings)

    await toggle(page).click()
    await expectMode(page, 'dark')

    expect(await surfacesOf(page, headings)).toEqual(inLight)
  })
}

test('Won and Lost swap colors in dark mode, and keep their names', async ({ page }) => {
  await goTo(page, '/pipeline', 'Pipeline')
  const [won, lost] = await surfacesOf(page, ['Won', 'Lost'])
  expect(won).not.toBe(lost)

  await toggle(page).click()
  await expectMode(page, 'dark')

  expect(await surfacesOf(page, ['Won', 'Lost'])).toEqual([lost, won])
  await expect(page.getByRole('heading', { name: 'Won', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Lost', exact: true })).toBeVisible()
})

test('dialogs, lists and date boxes can be told apart in dark mode', async ({ page }) => {
  await startInDarkMode(page)
  await goTo(page, '/deals', 'Deals')
  const form = await open(page, 'Add deal')
  await expect(form).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(form.getByLabel('Close date')).toHaveCSS('color-scheme', 'dark')

  await page.getByRole('combobox', { name: 'Organization' }).click()
  const choice = page.getByRole('option').nth(1)
  await choice.hover()

  await expect(page.locator('[data-slot=popover-content]')).toHaveCSS('background-color', DARK_PAGE)
  await expect(choice).toHaveCSS('background-color', MIDNIGHT)
})

for (const mode of ['light', 'dark'] as const) {
  for (const { name, show } of SCREENS) {
    test(`all the text on ${name} stands out in ${mode} mode`, async ({ page }) => {
      if (mode === 'dark') await startInDarkMode(page)
      await show(page)
      await expect(page.locator('html')).toHaveClass(mode === 'dark' ? 'dark' : '')

      // Asks again until anything that fades in has finished.
      await expect.poll(() => faintText(page)).toEqual([])
    })
  }
}
