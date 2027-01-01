import type { Locator, Page } from '@playwright/test'
import { dataIn } from './api'
import { expect, test } from './fixtures'
import { confirm, day, open, row, search } from './table'

interface Deal {
  stage: string
  value: number
  probability: number
  close_date: string
}

interface Dashboard {
  months: { revenue: number }[]
  funnel: { share: number | null }[]
}

const dollars = (value: number): string => `$${value.toLocaleString('en-US')}`

function part(page: Page, name: string): Locator {
  return page.getByRole('region', { name })
}

/** Goes to a section without loading the page again, as someone using the app would. */
async function goTo(page: Page, section: string): Promise<void> {
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: section }).click()
  await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible()
}

/** Shows figures that the sample data doesn't have. */
async function changeDashboard(page: Page, change: (dashboard: Dashboard) => void): Promise<void> {
  await page.route('**/api/dashboard', async (route) => {
    const response = await route.fetch()
    const answer = (await response.json()) as { data: Dashboard }
    change(answer.data)
    await route.fulfill({ response, json: answer })
  })
}

/** What the figures should be, worked out from the list of deals. */
async function expectFiguresToMatchTheDeals(page: Page): Promise<void> {
  const deals = await dataIn<Deal[]>(await page.request.get('/api/deals'))
  const openDeals = deals.filter(({ stage }) => stage !== 'Won' && stage !== 'Lost')
  const today = await day(page)
  const won = deals.filter(({ stage, close_date }) => stage === 'Won' && close_date.slice(0, 7) === today.slice(0, 7))
  const total = (some: Deal[]): number => some.reduce((sum, { value }) => sum + value, 0)
  const expected = Math.round(openDeals.reduce((sum, { value, probability }) => sum + value * probability, 0) / 100)

  await expect(
    part(page, 'Revenue won this month')
      .getByText(dollars(total(won)), { exact: true })
      .first(),
  ).toBeVisible()
  await expect(part(page, 'Deals won this month').locator('p').first()).toHaveText(String(won.length))
  await expect(part(page, 'Open pipeline')).toContainText(dollars(total(openDeals)))
  await expect(part(page, 'Open pipeline')).toContainText(`${openDeals.length} deals`)
  await expect(part(page, 'Expected revenue')).toContainText(dollars(expected))
}

test('the figures match the deals, and the pipeline agrees', async ({ page }) => {
  await page.goto('/')
  await expectFiguresToMatchTheDeals(page)
  const value = await part(page, 'Open pipeline').locator('p').first().innerText()
  const expected = await part(page, 'Expected revenue').locator('p').first().innerText()

  await goTo(page, 'Pipeline')

  await expect(part(page, 'Open deals')).toContainText(value)
  await expect(part(page, 'Open deals')).toContainText(expected)
})

test('winning a deal changes the figures and makes its contact a customer', async ({ page }) => {
  await page.goto('/')
  const wonBefore = Number(await part(page, 'Deals won this month').locator('p').first().innerText())
  const stepWon = part(page, 'Sales funnel').getByRole('listitem').last()
  const reachedBefore = await stepWon.innerText()

  await goTo(page, 'Deals')
  await search(page, 'Booking system renewal')
  await row(page, 'Booking system renewal').getByRole('button', { name: /^Edit/ }).click()
  const form = page.getByRole('dialog')
  await form.getByRole('combobox', { name: 'Stage' }).selectOption('Won')
  await confirm(form, 'Save')
  const contact = await row(page, 'Booking system renewal').getByRole('link').last().innerText()

  await goTo(page, 'Dashboard')
  await expect(part(page, 'Deals won this month').locator('p').first()).toHaveText(String(wonBefore + 1))
  await expectFiguresToMatchTheDeals(page)
  await expect(stepWon).not.toHaveText(reachedBefore)
  const recent = part(page, 'Recent activity').getByRole('listitem')
  await expect(recent.filter({ hasText: 'Moved from Negotiation to Won' }).first()).toContainText(
    'Booking system renewal',
  )
  const table = page.getByRole('table', { name: 'Deals won per month' })
  await expect(table.getByRole('row').last()).toContainText(`${wonBefore + 1} deals`)

  await goTo(page, 'Contacts')
  await search(page, contact)
  await expect(row(page, contact)).toContainText('Customer')
})

test('a new follow-up appears, is marked done, and Undo brings it back', async ({ page }) => {
  await page.goto('/deals?q=Site+safety+upgrade')
  await page.getByRole('link', { name: 'Site safety upgrade', exact: true }).click()
  const form = await open(page, 'Log activity')
  await form.getByRole('textbox', { name: 'Description' }).fill('Check the delivery slot')
  await form.getByLabel('Follow-up date').fill(await day(page, -40))
  await confirm(form, 'Save')

  await goTo(page, 'Dashboard')
  // The oldest date, so it's first.
  const first = part(page, 'Follow-ups').getByRole('listitem').first()
  await expect(first).toContainText('Check the delivery slot')
  await expect(first).toContainText('Site safety upgrade, Proposal')
  await expect(first).toContainText('Overdue')
  await expect(part(page, 'Recent activity').getByRole('listitem').first()).toContainText('Check the delivery slot')

  const box = page.getByRole('checkbox', { name: 'Mark done: Check the delivery slot' })
  await box.click()
  await expect(box).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(box).not.toBeChecked()

  await box.click()
  await expect(box).toHaveCount(0)
  await page.reload()
  await expect(part(page, 'Follow-ups').getByRole('listitem')).toHaveCount(8)
  await expect(box).toHaveCount(0)
})

test('a follow-up can be marked done and brought back with the keyboard alone', async ({ page }) => {
  await page.goto('/')
  const boxes = part(page, 'Follow-ups').getByRole('checkbox')
  await expect(boxes).toHaveCount(8)
  const names = await boxes.evaluateAll((all) => all.map((box) => box.getAttribute('aria-label') ?? ''))
  await boxes.nth(1).focus()

  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox', { name: names[2], exact: true })).toBeFocused()

  await page.keyboard.press('Alt+KeyT') // Sonner's key for its messages
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('checkbox', { name: names[1], exact: true })).toBeVisible()
})

test('the charts show each month to the pointer and the arrow keys', async ({ page }) => {
  await page.goto('/')
  const revenue = part(page, 'Revenue won this month')
  const line = revenue.getByRole('application')
  const rows = page.getByRole('table', { name: 'Revenue won per month' }).getByRole('row')
  const best = await rows.nth(11).getByRole('cell').innerText()
  const readout = revenue.locator('.recharts-tooltip-wrapper')

  await line.hover({ position: { x: 2 + ((await line.boundingBox())?.width ?? 0) * 0.9, y: 120 } })
  await expect(readout).toContainText(best)

  await page.mouse.move(0, 0)
  await line.focus()
  await page.keyboard.press('ArrowRight')
  const second = await rows.nth(2).innerText()
  await expect(readout).toHaveText(second.replace(/\s+/g, ' '))

  await expect(part(page, 'Deals won this month').locator('.recharts-bar-rectangle')).toHaveCount(12)
})

test("the best month's figure is on the line chart whichever month it is", async ({ page }) => {
  const cases = [0, 1, 6, 10, 11].map((best) => ({ best, revenue: 98_765 }))
  // So much that rounding puts the dot a hair outside the chart.
  for (const { best, revenue } of [...cases, { best: 0, revenue: 4_999_999_999_995_000 }]) {
    await page.unrouteAll()
    await changeDashboard(page, ({ months }) => {
      months.forEach((month, index) => (month.revenue = index === best ? revenue : 20_000))
    })
    await page.goto('/')

    const chart = part(page, 'Revenue won this month').getByRole('application')
    const label = chart.getByText(dollars(revenue))
    await expect(label, `month ${best + 1}`).toBeVisible()
    const text = await label.evaluate((element) => {
      const { left, right } = element.getBoundingClientRect()
      return { left, right }
    })
    const scaleEnds = await chart
      .locator('.recharts-yAxis text')
      .evaluateAll((amounts) => Math.max(...amounts.map((amount) => amount.getBoundingClientRect().right)))
    const chartEnds = await chart.evaluate((element) => element.getBoundingClientRect().right)
    expect(text.left, `month ${best + 1}`).toBeGreaterThan(scaleEnds)
    expect(text.right, `month ${best + 1}`).toBeLessThanOrEqual(chartEnds)
    // On the best month, and on the latest if that's another.
    await expect(chart.locator('.recharts-reference-dot-dot')).toHaveCount(2)
  }
})

test("the funnel's labels take one line each at 1280 pixels", async ({ page }) => {
  // The longest share there can be: every deal that reached a stage carried on.
  await changeDashboard(page, ({ funnel }) => {
    for (const step of funnel) if (step.share !== null) step.share = 100
  })
  for (const width of [1265, 1280, 1425, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const steps = part(page, 'Sales funnel').getByRole('listitem')
    await expect(steps).toHaveCount(5)
    await expect(steps.nth(1)).toContainText('100%')
    const wrapped = await steps
      .locator('> span:not([aria-hidden])')
      .evaluateAll((labels) =>
        labels
          .filter((label) => label.clientHeight > 1.5 * parseFloat(getComputedStyle(label).lineHeight))
          .map((label) => label.textContent),
      )
    expect(wrapped, `${width} pixels`).toEqual([])
  }
})
