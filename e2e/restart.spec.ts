import { expect, test } from '@playwright/test'
import type { ChildProcess } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { exitCode, startDev } from './programs'
import { confirm, open, row, search } from './table'

const ADDRESS = 'http://localhost:5276'

let folder: string
let app: ChildProcess

async function start(): Promise<void> {
  const { dev, output } = startDev({
    ACCOUNTABLE_API_PORT: '8103',
    ACCOUNTABLE_WEB_PORT: '5276',
    ACCOUNTABLE_DB: path.join(folder, 'accountable.db'),
  })
  app = dev
  await expect.poll(output, { timeout: 25_000 }).toContain(`Open ${ADDRESS}`)
}

async function stop(): Promise<void> {
  app.kill('SIGINT')
  await exitCode(app)
}

test.beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'accountable-test-'))
})

test.afterEach(async () => {
  await stop()
  await rm(folder, { recursive: true })
})

test('what was added, edited and deleted is still so after the app is stopped and started', async ({ page }) => {
  test.skip(process.platform === 'win32', "Windows can't send Ctrl+C to another program")
  await start()
  await page.goto(`${ADDRESS}/organizations`)

  let form = await open(page, 'Add organization')
  await form.getByRole('textbox', { name: 'Name' }).fill('Kept Company')
  await confirm(form, 'Save')
  form = await open(page, 'Edit Kept Company')
  await form.getByRole('textbox', { name: 'Notes' }).fill('Still here tomorrow')
  await confirm(form, 'Save')
  await confirm(await open(page, 'Delete Alder Legal'), 'Delete')

  // Vite reloads an open page when the app comes back, which could cancel the next page.goto.
  await page.goto('about:blank')
  await stop()
  await start()

  await page.goto(`${ADDRESS}/organizations`)
  await expect(row(page, 'Kept Company')).toBeVisible()
  await expect(row(page, 'Alder Legal')).toHaveCount(0)
  await search(page, 'Kept Company')
  await page.getByRole('link', { name: 'Kept Company' }).click()
  await expect(page.getByText('Still here tomorrow')).toBeVisible()
})
