import type { Locator, Page } from '@playwright/test'
import { dataIn } from './api'
import { expect, test } from './fixtures'
import { confirm, day, open, row } from './table'

const column = (page: Page, stage: string): Locator => page.getByRole('region', { name: stage, exact: true })
const cards = (page: Page, stage: string): Locator => column(page, stage).getByRole('listitem')
const card = (page: Page, name: string): Locator => page.getByRole('listitem').filter({ hasText: name })

/** The names of a column's cards, from the top. */
async function names(page: Page, stage: string): Promise<string[]> {
  const known = await dealNames(page)
  const texts = await cards(page, stage).allInnerTexts()
  return texts.map((text) => text.split('\n').find((line) => known.has(line)) ?? text)
}

async function dealNames(page: Page): Promise<Set<string>> {
  const deals = await dataIn<{ name: string }[]>(await page.request.get('/api/deals'))
  return new Set(deals.map(({ name }) => name))
}

/** What the backend works out for the dashboard, which the board has to agree with. */
async function savedTotals(page: Page): Promise<string[]> {
  const dashboard = await dataIn<{ open_value: number; expected_revenue: number }>(
    await page.request.get('/api/dashboard'),
  )
  return [dashboard.open_value, dashboard.expected_revenue].map((dollars) => `$${dollars.toLocaleString('en-US')}`)
}

async function expectSavedTotals(page: Page): Promise<void> {
  for (const total of await savedTotals(page)) {
    await expect(page.getByRole('region', { name: 'Open deals' })).toContainText(total)
  }
}

/** Drags a card by mouse, as a person does, until its middle is just above or below another's. */
async function drag(page: Page, name: string, target: Locator, side: 'above' | 'below'): Promise<void> {
  const from = await boxOf(card(page, name))
  const to = await boxOf(target)
  const nudge = side === 'above' ? -10 : 10
  await page.mouse.move(from.x + 40, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + 40, to.y + to.height / 2 + nudge, { steps: 15 })
  await page.mouse.up()
  // It glides into place, and can't be picked up again until it's there.
  await expect(liftedCard(page)).toHaveCount(0)
}

/** The copy of a card that's under the pointer while it's dragged. */
function liftedCard(page: Page): Locator {
  return page.locator('.cursor-grabbing')
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await locator.boundingBox()
  if (!box) throw new Error(`${String(locator)} isn't on the screen`)
  return box
}

async function saved(page: Page): Promise<void> {
  const answer = await page.waitForResponse((response) => response.url().endsWith('/move'))
  expect(answer.ok()).toBe(true)
}

test.beforeEach(async ({ page }) => {
  // Tall enough that the board doesn't scroll by itself while a card is dragged.
  await page.setViewportSize({ width: 1280, height: 1600 })
  await page.goto('/pipeline')
  await expect(cards(page, 'New').first()).toBeVisible()
})

test('a card dragged to another column changes its stage, probability and totals, and stays there', async ({
  page,
}) => {
  const [first, second] = await names(page, 'Proposal')
  const [moved] = await names(page, 'New')
  if (!first || !second || !moved) throw new Error('The sample data has too few cards.')
  await expectSavedTotals(page)

  const save = saved(page)
  await drag(page, moved, card(page, second), 'above')
  await expect.poll(async () => (await names(page, 'Proposal')).slice(0, 3)).toEqual([first, moved, second])
  await expect(card(page, moved)).toContainText('50%')
  await save
  await expectSavedTotals(page)
  await expect(page).toHaveURL('/pipeline')

  await page.reload()
  await expect(cards(page, 'New').first()).toBeVisible()
  expect((await names(page, 'Proposal')).slice(0, 3)).toEqual([first, moved, second])
  await expectSavedTotals(page)
  await page.goto(`/deals?q=${encodeURIComponent(moved)}`)
  await expect(row(page, moved)).toContainText('Proposal')
  await expect(row(page, moved)).toContainText('50%')
})

test('a card can be dragged down and up its own column', async ({ page }) => {
  const before = await names(page, 'Qualified')
  const [first, second, third] = before
  if (!first || !second || !third) throw new Error('The sample data has too few cards.')

  let save = saved(page)
  await drag(page, first, card(page, third), 'below')
  await expect.poll(async () => (await names(page, 'Qualified')).slice(0, 3)).toEqual([second, third, first])
  await save
  save = saved(page)
  await drag(page, first, card(page, second), 'above')
  await expect.poll(() => names(page, 'Qualified')).toEqual(before)
  await save

  await page.reload()
  await expect(cards(page, 'New').first()).toBeVisible()
  expect(await names(page, 'Qualified')).toEqual(before)
})

test('a card dropped where it was opens nothing and saves nothing', async ({ page }) => {
  const before = await names(page, 'New')
  const moves: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' || request.isNavigationRequest()) moves.push(request.url())
  })
  const from = await boxOf(cards(page, 'New').first())

  await page.mouse.move(from.x + 40, from.y + 40)
  await page.mouse.down()
  await page.mouse.move(from.x + 80, from.y + 60, { steps: 5 })
  await page.mouse.move(from.x + 40, from.y + 40, { steps: 5 })
  await page.mouse.up()
  await expect(liftedCard(page)).toHaveCount(0)

  await expect(page).toHaveURL('/pipeline')
  expect(await names(page, 'New')).toEqual(before)
  expect(moves).toEqual([])
})

test('a card dropped below the last one goes at the end, even far below it', async ({ page }) => {
  const [moved] = await names(page, 'Qualified')
  if (!moved) throw new Error('The sample data has too few cards.')
  const from = await boxOf(card(page, moved))
  const lost = await boxOf(column(page, 'Lost'))

  const save = saved(page)
  await page.mouse.move(from.x + 40, from.y + 40)
  await page.mouse.down()
  await page.mouse.move(lost.x + 40, 1200, { steps: 15 })
  await page.mouse.up()
  await expect.poll(async () => (await names(page, 'Lost')).at(-1)).toBe(moved)
  await save

  await page.reload()
  await expect(cards(page, 'New').first()).toBeVisible()
  expect((await names(page, 'Lost')).at(-1)).toBe(moved)
  await expect(card(page, moved)).toContainText('0%')
})

test('a card can be moved with the keyboard, and keeps the focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  const [moved] = await names(page, 'Negotiation')
  if (!moved) throw new Error('The sample data has too few cards.')
  const link = page.getByRole('link', { name: moved })
  const spoken = page.getByRole('status')

  await link.focus()
  await page.keyboard.press('Space')
  await expect(spoken.filter({ hasText: `${moved} is over Negotiation, place 1` })).toHaveCount(1)
  await page.keyboard.press('ArrowRight')
  await expect(spoken.filter({ hasText: `${moved} is over Won, place 1` })).toHaveCount(1)
  await page.keyboard.press('ArrowDown')
  await expect(spoken.filter({ hasText: `${moved} is over Won, place 2` })).toHaveCount(1)
  const save = saved(page)
  await page.keyboard.press('Space')

  await expect.poll(async () => (await names(page, 'Won'))[1]).toBe(moved)
  await expect(link).toBeFocused()
  await save
  await page.reload()
  await expect(cards(page, 'New').first()).toBeVisible()
  expect((await names(page, 'Won'))[1]).toBe(moved)

  await page.getByRole('link', { name: moved }).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: moved })).toBeVisible()
})

test('a card moved by keyboard into a shorter column stays in sight, and so does one put back', async ({
  page,
  request,
}) => {
  const headers = { 'Content-Type': 'application/json' }
  for (let number = 1; number <= 20; number++) {
    await request.post('/api/deals', { headers, data: { name: `Filler ${number}`, value: 1, stage: 'New' } })
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.reload()
  const last = cards(page, 'New').last().getByRole('link')
  await last.focus()

  await page.keyboard.press('Space')
  for (const stage of ['Qualified', 'Proposal']) {
    await page.keyboard.press('ArrowRight')
    // It glides there, so it's only settled once it's level with the column.
    const { x } = await boxOf(column(page, stage))
    await expect.poll(async () => Math.abs((await boxOf(liftedCard(page))).x - x)).toBeLessThan(1)
    await expect(liftedCard(page)).toBeInViewport({ ratio: 1 })
  }

  await page.keyboard.press('Escape')
  await expect(liftedCard(page)).toHaveCount(0)
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: 1 })
})

test('late cards have a Late badge, and only they do', async ({ page, request }) => {
  const deals = await dataIn<{ name: string; is_late: boolean }[]>(await request.get('/api/deals'))
  const late = deals.filter((deal) => deal.is_late).map((deal) => deal.name)
  expect(late.length).toBeGreaterThan(0)

  await expect(page.getByText('Late', { exact: true })).toHaveCount(late.length)
  for (const name of late) await expect(card(page, name).getByText('Late', { exact: true })).toBeVisible()
})

test('a deal added in a column goes to its top', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a deal at Negotiation' }).click()
  const form = page.getByRole('dialog', { name: 'Add deal' })
  await expect(form.getByLabel(/^Close date/)).toHaveValue(await day(page, 30))
  await form.getByRole('textbox', { name: 'Name' }).fill('Harbor kiosk')
  await form.getByRole('textbox', { name: 'Value ($)' }).fill('7,500')
  await confirm(form, 'Save')

  await expect(cards(page, 'Negotiation').first()).toContainText('Harbor kiosk')
  await expect(cards(page, 'Negotiation').first()).toContainText('75%')
  await expectSavedTotals(page)
})

test("a move that can't be saved puts the card back and says so", async ({ page, consoleErrors }) => {
  const [moved] = await names(page, 'New')
  const [target] = await names(page, 'Proposal')
  if (!moved || !target) throw new Error('The sample data has too few cards.')
  const before = await names(page, 'New')
  await page.route('**/api/deals/*/move', (route) => route.abort())

  await drag(page, moved, card(page, target), 'above')

  await expect(page.getByText(`${moved} wasn't moved.`)).toBeVisible()
  await expect.poll(() => names(page, 'New')).toEqual(before)
  await expectSavedTotals(page)
  await expect.poll(() => consoleErrors.length).toBeGreaterThan(0)
  for (const error of consoleErrors.splice(0)) expect(error).toContain('ERR_FAILED')
})

test('won and lost lead to every deal at that stage', async ({ page }) => {
  await column(page, 'Won').getByRole('link', { name: 'Last 90 days, see all' }).click()

  await expect(page).toHaveURL('/deals?stage=Won')
})

test('the add button on the page starts at New', async ({ page }) => {
  const form = await open(page, 'Add deal')

  await expect(form.getByRole('combobox', { name: 'Stage' })).toHaveValue('New')
})
