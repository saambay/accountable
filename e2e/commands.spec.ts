import { expect, test } from '@playwright/test'
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { needsInstall, recordInstall } from '../scripts/lib/install.mjs'
import { portInUse } from '../scripts/lib/ports.mjs'
import { runSteps } from '../scripts/lib/programs.mjs'
import { checks } from '../scripts/lib/steps.mjs'
import { gitleaksProblem, nodeProblem, uvProblem } from '../scripts/lib/versions.mjs'
import { exitCode, startDev } from './programs'
import { databaseProblem } from './temporary-database'

// Not the app's ports, nor those in playwright.config.ts: both may be in use.
const API_PORT = 8101
const WEB_PORT = 5274

let folder: string

test.beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'accountable-test-'))
})

test.afterEach(async () => {
  await rm(folder, { recursive: true })
})

/** On ports of its own, with a database in this test's folder. */
function startApp(env: NodeJS.ProcessEnv = {}): ReturnType<typeof startDev> {
  return startDev({
    ACCOUNTABLE_API_PORT: String(API_PORT),
    ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
    ACCOUNTABLE_DB: path.join(folder, 'accountable.db'),
    ...env,
  })
}

function listen(port: number, host: string): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(port, host, () => resolve(server))
  })
}

test('the tests refuse to start without a temporary database', async () => {
  const realDatabase = path.resolve('backend/data/accountable.db')
  const link = path.join(folder, 'link.db')
  await writeFile(path.join(folder, 'accountable.db'), '')

  expect(databaseProblem(undefined)).toContain("ACCOUNTABLE_DB isn't a temporary file")
  expect(databaseProblem('')).toContain("ACCOUNTABLE_DB isn't a temporary file")
  expect(databaseProblem(realDatabase)).toContain("ACCOUNTABLE_DB isn't a temporary file")
  expect(databaseProblem(path.join(folder, 'accountable.db'))).toBeNull()
  expect(databaseProblem(path.join(folder, 'not-made-yet.db'))).toBeNull()

  // As when the whole project was copied into the temporary folder
  expect(databaseProblem(realDatabase, path.resolve('.'))).toContain("ACCOUNTABLE_DB isn't a temporary file")

  test.skip(process.platform === 'win32', 'Windows needs permission to make links')
  await symlink(path.resolve('package.json'), link)
  expect(databaseProblem(link)).toContain("ACCOUNTABLE_DB isn't a temporary file")
})

test('an old Node.js gets a clear message, and a new enough one is accepted', () => {
  expect(nodeProblem('v22.21.0')).toContain('Node.js 24 or later')
  expect(nodeProblem('v9.11.2')).toContain('v9.11.2')
  expect(nodeProblem('v24.0.0')).toBeNull()
  expect(nodeProblem('v26.3.1')).toBeNull()
})

test('an old uv gets a clear message, and a new enough one is accepted', () => {
  expect(uvProblem('uv 0.7.22 (Homebrew 2025-07-17)')).toContain('uv 0.8 or later')
  expect(uvProblem('uv 0.8.0')).toBeNull()
  expect(uvProblem('uv 0.13.6 (Homebrew 2026-10-26 aarch64-apple-darwin)')).toBeNull()
  expect(uvProblem('uv 1.0.0')).toBeNull()
})

test('a missing or old gitleaks gets a clear message, and a new enough one is accepted', () => {
  expect(gitleaksProblem(null)).toContain('gitleaks 8.19 or later')
  expect(gitleaksProblem('8.18.4')).toContain('this computer has 8.18.4')
  expect(gitleaksProblem('8.19.0')).toBeNull()
  expect(gitleaksProblem('8.30.1')).toBeNull()
})

test('npm run check:quick runs everything npm run check does, except the end-to-end tests', () => {
  const all = checks({ isQuick: false }).map(({ name }) => name)
  const quick = checks({ isQuick: true }).map(({ name }) => name)

  expect(all).toContain('End-to-end tests')
  expect(quick).toEqual(all.filter((name) => name !== 'End-to-end tests'))
})

test('npm run dev says how to fix a missing uv', async () => {
  const { dev, output } = startApp({ PATH: folder, Path: folder })

  expect(await exitCode(dev)).toBe(1)
  expect(output()).toContain('Accountable needs uv')
  expect(output()).toContain('docs/STATUS.md')
  expect(output()).not.toContain('.mjs:')
})

for (const [port, variable] of [
  [API_PORT, 'ACCOUNTABLE_API_PORT'],
  [WEB_PORT, 'ACCOUNTABLE_WEB_PORT'],
] as const) {
  test(`npm run dev says when another program is using its port (${variable})`, async () => {
    const other = await listen(port, '127.0.0.1')
    try {
      const { dev, output } = startApp()

      expect(await exitCode(dev)).toBe(1)
      expect(output()).toContain(`Port ${port} is already in use`)
      expect(output()).not.toContain('.mjs:')
    } finally {
      other.close()
    }
  })
}

for (const host of ['127.0.0.1', '::1', '0.0.0.0']) {
  test(`a port is found to be in use on ${host}, and free afterwards`, async () => {
    const other = await listen(API_PORT, host)
    expect(await portInUse(API_PORT)).toBe(true)

    await new Promise((resolve) => other.close(resolve))
    expect(await portInUse(API_PORT)).toBe(false)
  })
}

test('starting the app prints only where to open it', async () => {
  const { dev, output } = startApp()
  try {
    await expect.poll(output, { timeout: 25_000 }).toContain('press Ctrl+C')
    expect(output().trim()).toBe(
      `Accountable is running. Open http://localhost:${WEB_PORT} in Chrome.\nTo stop it, press Ctrl+C here.`,
    )
  } finally {
    dev.kill()
    await exitCode(dev)
  }
})

test('stopping npm run dev stops the backend and the frontend', async () => {
  test.skip(process.platform === 'win32', "Windows can't send Ctrl+C to another program")
  const { dev, output } = startApp()
  try {
    await expect.poll(output, { timeout: 25_000 }).toContain(`Open http://localhost:${WEB_PORT}`)
    expect(await portInUse(API_PORT)).toBe(true)
    expect(await portInUse(WEB_PORT)).toBe(true)

    dev.kill('SIGINT')

    expect(await exitCode(dev)).toBe(0)
    expect(await portInUse(API_PORT)).toBe(false)
    expect(await portInUse(WEB_PORT)).toBe(false)
  } finally {
    dev.kill()
  }
})

test.describe('packages are installed', () => {
  let install: { lockFile: string; stampFile: string; program: string }

  test.beforeEach(async () => {
    install = {
      lockFile: path.join(folder, 'lock.json'),
      stampFile: path.join(folder, 'installed'),
      program: path.join(folder, 'program'),
    }
    await writeFile(install.lockFile, 'version 1')
    await writeFile(install.program, '')
  })

  test('the first time, and not again', () => {
    expect(needsInstall(install)).toBe(true)
    recordInstall(install)
    expect(needsInstall(install)).toBe(false)
  })

  test('when the lock file changes', async () => {
    recordInstall(install)
    await writeFile(install.lockFile, 'version 2')
    expect(needsInstall(install)).toBe(true)
  })

  test('when the installed program has gone, such as after a Python upgrade', async () => {
    recordInstall(install)
    await rm(install.program)
    expect(needsInstall(install)).toBe(true)
  })

  test('when the folder was copied from another kind of computer', () => {
    recordInstall(install)
    const thisPlatform = process.platform
    Object.defineProperty(process, 'platform', { value: 'another' })
    try {
      expect(needsInstall(install)).toBe(true)
    } finally {
      Object.defineProperty(process, 'platform', { value: thisPlatform })
    }
  })
})

test('a failed step is reported, and the rest still run', async () => {
  const marker = path.join(folder, 'ran')
  const node = process.execPath

  const failed = await runSteps([
    { name: 'fails', command: node, args: ['-e', 'process.exit(3)'] },
    { name: 'cannot start', command: path.join(folder, 'missing-program'), args: [] },
    { name: 'passes', command: node, args: ['-e', `fs.writeFileSync(${JSON.stringify(marker)}, 'yes')`] },
  ])

  expect(failed).toEqual(['fails', 'cannot start'])
  expect(await readFile(marker, 'utf8')).toBe('yes')
})
