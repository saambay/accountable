import { expect, test } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { needsInstall, recordInstall } from '../scripts/lib/install.mjs'
import { portInUse } from '../scripts/lib/ports.mjs'
import { runSteps } from '../scripts/lib/programs.mjs'
import { nodeProblem, uvProblem } from '../scripts/lib/versions.mjs'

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

function startDev(env: NodeJS.ProcessEnv = {}): { dev: ChildProcess; output: () => string } {
  const dev = spawn(process.execPath, ['scripts/dev.mjs'], {
    env: {
      ...process.env,
      ACCOUNTABLE_API_PORT: String(API_PORT),
      ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
      ...env,
    },
  })
  let text = ''
  dev.stdout.on('data', (chunk) => (text += chunk))
  dev.stderr.on('data', (chunk) => (text += chunk))
  return { dev, output: () => text }
}

function exitCode(program: ChildProcess): Promise<number | null> {
  return new Promise((resolve) => program.once('close', resolve))
}

function listen(port: number, host: string): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(port, host, () => resolve(server))
  })
}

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

test('npm run dev says how to fix a missing uv', async () => {
  const { dev, output } = startDev({ PATH: folder, Path: folder })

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
      const { dev, output } = startDev()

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

test('stopping npm run dev stops the backend and the frontend', async () => {
  test.skip(process.platform === 'win32', "Windows can't send Ctrl+C to another program")
  const { dev, output } = startDev()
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

test('packages are installed the first time and when the lock file changes', async () => {
  const lockFile = path.join(folder, 'lock.json')
  const stampFile = path.join(folder, 'installed')
  await writeFile(lockFile, 'version 1')
  expect(needsInstall(lockFile, stampFile)).toBe(true)

  recordInstall(lockFile, stampFile)
  expect(needsInstall(lockFile, stampFile)).toBe(false)

  await writeFile(lockFile, 'version 2')
  expect(needsInstall(lockFile, stampFile)).toBe(true)
})

test('npm test runs every step and reports each one that failed', async () => {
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
