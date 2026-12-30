import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { loadManyRecords, MANY } from './many-records'

const LONGEST_WAIT = 2000

const rows = (page: Page): Locator => page.getByRole('row')
const cards = (page: Page, stage: string): Locator =>
  page.getByRole('region', { name: stage, exact: true }).getByRole('listitem')

interface Section {
  name: string
  address: string
  /** Something only there once the section's records are. */
  ready: (page: Page) => Locator
  /** Uses the section, and waits for it to answer. */
  use: (page: Page) => Promise<void>
}

async function find(page: Page): Promise<void> {
  await page.getByRole('searchbox').fill('4321')
  await expect(rows(page)).toHaveCount(2)
}

const SECTIONS: Section[] = [
  {
    name: 'Dashboard',
    address: '/',
    ready: (page) => page.getByRole('region', { name: 'Follow-ups' }).getByRole('listitem').first(),
    use: async (page) => {
      await page.getByRole('button', { name: 'Show 50 more' }).click()
      await expect(page.getByRole('region', { name: 'Follow-ups' }).getByRole('listitem')).toHaveCount(58)
    },
  },
  { name: 'Organizations', address: '/organizations', ready: (page) => rows(page).nth(25), use: find },
  { name: 'Contacts', address: '/contacts', ready: (page) => rows(page).nth(25), use: find },
  { name: 'Deals', address: '/deals', ready: (page) => rows(page).nth(25), use: find },
  {
    name: 'Pipeline',
    address: '/pipeline',
    ready: (page) => cards(page, 'New').first(),
    use: async (page) => {
      await page.getByRole('button', { name: 'Show 50 more at New' }).click()
      await expect(cards(page, 'New')).toHaveCount(100)
    },
  },
]

async function howLong(what: () => Promise<void>): Promise<number> {
  const start = performance.now()
  await what()
  return performance.now() - start
}

test.beforeEach(() => {
  // ACCOUNTABLE_DB is a temporary file here: playwright.config.ts refuses to start without one.
  loadManyRecords(process.env.ACCOUNTABLE_DB!)
})

for (const { name, address, ready, use } of SECTIONS) {
  test(`${name} is usable within 2 seconds with ${MANY.toLocaleString('en-US')} of each record`, async ({ page }) => {
    await page.goto('/no-such-page') // So the app itself has loaded, and only the section is timed.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const opening = await howLong(async () => {
      await page.goto(address)
      await expect(ready(page)).toBeVisible()
    })
    const using = await howLong(() => use(page))

    expect(opening, 'opening it').toBeLessThan(LONGEST_WAIT)
    expect(using, 'using it').toBeLessThan(LONGEST_WAIT)
  })
}

test('a card can be dragged across a very full pipeline without a wait', async ({ page }) => {
  await page.goto('/pipeline')
  const moved = await cards(page, 'New').first().getByRole('link').getAttribute('href')
  const from = await cards(page, 'New').first().boundingBox()
  const to = await cards(page, 'Negotiation').first().boundingBox()
  if (!moved || !from || !to) throw new Error("The pipeline's cards aren't on the screen.")

  const dragging = await howLong(async () => {
    await page.mouse.move(from.x + 40, from.y + 40)
    await page.mouse.down()
    await page.mouse.move(to.x + 40, to.y + 30, { steps: 30 })
    await page.mouse.up()
    await expect(cards(page, 'Negotiation').first().getByRole('link')).toHaveAttribute('href', moved)
  })

  expect(dragging).toBeLessThan(LONGEST_WAIT)
})
