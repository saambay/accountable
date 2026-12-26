import { test as base, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'

export { expect }

let fileWithFreshData: string | null = null

interface Fixtures {
  freshData: void
  consoleErrors: string[]
}

export const test = base.extend<Fixtures>({
  /** Puts back the sample data before each file's first test. */
  freshData: [
    // eslint-disable-next-line no-empty-pattern -- Playwright insists on a pattern here
    async ({}, use, { file }) => {
      if (fileWithFreshData !== file) {
        // ACCOUNTABLE_DB is a temporary file here: playwright.config.ts refuses to start without one.
        execFileSync(process.execPath, ['scripts/seed.mjs', '--yes'], { stdio: 'pipe' })
        fileWithFreshData = file
      }
      await use()
    },
    { auto: true },
  ],

  /** Fails any test that leaves an error in the browser's console. A test that causes one takes it out. */
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('pageerror', (error) => errors.push(error.message))

      await use(errors)

      expect(errors, "errors in the browser's console").toEqual([])
    },
    { auto: true },
  ],
})
