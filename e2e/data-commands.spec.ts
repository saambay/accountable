import { expect, test } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { dataIn } from './api'
import { exitCode, startDev } from './programs'

const API_PORT = 8102
const WEB_PORT = 5275
const ALL = { organizations: 15, contacts: 40, deals: 45 }
const NONE = { organizations: 0, contacts: 0, deals: 0 }

let folder: string
let database: string

test.beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'accountable-test-'))
  database = path.join(folder, 'accountable.db')
})

test.afterEach(async () => {
  await rm(folder, { recursive: true })
})

/** What's in the database file, whether or not the app is running. */
function saved(): typeof ALL {
  const file = new DatabaseSync(database, { readOnly: true })
  const count = (table: string) => Number(file.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n)
  try {
    return { organizations: count('organizations'), contacts: count('contacts'), deals: count('deals') }
  } finally {
    file.close()
  }
}

type Answer = 'nobody' | 'silence' | { typed: string }

/** Runs a command to its end, with someone's answer to its question. */
async function run(args: string[], answer: Answer = 'nobody'): Promise<{ code: number | null; output: string }> {
  const command: ChildProcess = spawn(process.execPath, args, {
    env: { ...process.env, ACCOUNTABLE_DB: database },
    stdio: [answer === 'nobody' ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  })
  let output = ''
  command.stdout?.on('data', (chunk) => (output += chunk))
  command.stderr?.on('data', (chunk) => (output += chunk))
  if (typeof answer === 'object') command.stdin?.end(answer.typed)
  return { code: await exitCode(command), output }
}

const seed = (answer?: Answer) => run(['scripts/seed.mjs'], answer)
const empty = (answer?: Answer) => run(['scripts/empty.mjs'], answer)

test('typing yes empties the app, and yes again brings back the sample data', async () => {
  const emptied = await empty({ typed: 'yes\n' })
  expect(emptied.code).toBe(0)
  expect(emptied.output).toContain('deletes everything')
  expect(emptied.output).toContain('Accountable is empty')
  expect(saved()).toEqual(NONE)

  const reset = await seed({ typed: ' Yes \n' })
  expect(reset.code).toBe(0)
  expect(reset.output).toContain('deletes everything')
  expect(reset.output).toContain('sample data is back')
  expect(saved()).toEqual(ALL)
})

test('any other answer changes nothing', async () => {
  await run(['scripts/seed.mjs', '--yes'])

  for (const typed of ['no\n', 'y\n', '\n', 'yes please\n']) {
    const { code, output } = await empty({ typed })
    expect(code).toBe(0)
    expect(output).toContain('Nothing was changed')
  }
  expect(saved()).toEqual(ALL)
})

for (const answer of ['nobody', 'silence', { typed: '' }] as const) {
  test(`with nobody there to answer, it stops and changes nothing (${JSON.stringify(answer)})`, async () => {
    await run(['scripts/seed.mjs', '--yes'])

    const results = await Promise.all([empty(answer), seed(answer)])

    for (const { code, output } of results) {
      expect(code).toBe(1)
      expect(output).toContain('Nothing was changed')
      expect(output).toContain('-- --yes')
      expect(output).not.toContain('.mjs:')
    }
    expect(saved()).toEqual(ALL)
  })
}

test('npm passes --yes on, which skips the question', async () => {
  const npm = process.env.npm_execpath
  test.skip(!npm, 'Run this with npm test')

  for (const [name, expected] of [
    ['seed', ALL],
    ['empty', NONE],
  ] as const) {
    const { code, output } = await run([npm!, 'run', name, '--', '--yes'])
    expect(code).toBe(0)
    expect(output).not.toContain('Type yes')
    expect(saved()).toEqual(expected)
  }
})

test('a data file that cannot be used gets a plain message', async () => {
  await writeFile(database, 'This is not a database. '.repeat(100))

  const { code, output } = await run(['scripts/empty.mjs', '--yes'])

  expect(code).toBe(1)
  expect(output).toContain("Accountable couldn't change its data")
  expect(output).toContain('Nothing was changed')
  expect(output).not.toContain('Traceback')
})

test('both work while the app is running, and an emptied app stays empty after a restart', async () => {
  test.skip(process.platform === 'win32', "Windows can't send Ctrl+C to another program")
  const inTheApp = async () => {
    const list = async (address: string) =>
      (await dataIn<unknown[]>(await fetch(`http://localhost:${WEB_PORT}/api/${address}`))).length
    return { organizations: await list('organizations'), contacts: await list('contacts'), deals: await list('deals') }
  }
  const start = async () => {
    const app = startDev({
      ACCOUNTABLE_API_PORT: String(API_PORT),
      ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
      ACCOUNTABLE_DB: database,
    })
    await expect.poll(app.output, { timeout: 25_000 }).toContain(`Open http://localhost:${WEB_PORT}`)
    return app.dev
  }

  let dev = await start()
  try {
    expect(await inTheApp()).toEqual(ALL)
    expect((await run(['scripts/empty.mjs', '--yes'])).code).toBe(0)
    expect(await inTheApp()).toEqual(NONE)

    dev.kill('SIGINT')
    expect(await exitCode(dev)).toBe(0)
    dev = await start()

    expect(await inTheApp()).toEqual(NONE)
    expect((await run(['scripts/seed.mjs', '--yes'])).code).toBe(0)
    expect(await inTheApp()).toEqual(ALL)
  } finally {
    dev.kill('SIGINT')
    await exitCode(dev)
  }
})
