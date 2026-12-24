import { expect, test } from './fixtures'

const SECTIONS = [
  { name: 'Dashboard', address: '/' },
  { name: 'Organizations', address: '/organizations' },
  { name: 'Contacts', address: '/contacts' },
  { name: 'Deals', address: '/deals' },
  { name: 'Pipeline', address: '/pipeline' },
]

test('the app opens on the dashboard', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveTitle('Dashboard - Accountable')
})

for (const { name, address } of SECTIONS) {
  test(`${name} opens from the navigation bar and survives a refresh`, async ({ page }) => {
    await page.goto(address === '/' ? '/deals' : '/')

    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name }).click()
    await expect(page).toHaveURL(address)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  })
}

test('the brand fonts load and nothing is fetched from the internet', async ({ page }) => {
  const hosts = new Set<string>()
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http')) hosts.add(url.hostname)
  })

  for (const { name, address } of SECTIONS) {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  const headingFont = await page
    .getByRole('heading', { level: 1 })
    .evaluate((heading) => getComputedStyle(heading).fontFamily)
  const facesLoaded = await page.evaluate(async () => {
    const families = ['Instrument Sans Variable', 'Instrument Serif', 'JetBrains Mono Variable']
    const faces = await Promise.all(families.map((family) => document.fonts.load(`16px "${family}"`)))
    return faces.map((loaded) => loaded.length)
  })

  expect(headingFont).toContain('Instrument Sans Variable')
  expect(facesLoaded).toEqual([1, 1, 1])
  expect([...hosts]).toEqual(['localhost'])
})

test("the backend answers through the app's own address", async ({ request }) => {
  const response = await request.get('/api/health')

  expect(await response.json()).toEqual({ success: true, data: { status: 'ok' }, error: null })
})
