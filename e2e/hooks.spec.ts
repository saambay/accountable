import { expect, test } from '@playwright/test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

/** Runs a coding agent's hook as the agent does: with JSON as its input. */
function runHook(name: string, input: object, env: NodeJS.ProcessEnv = {}): { status: number | null; message: string } {
  const { status, stderr } = spawnSync(process.execPath, [path.resolve('scripts/hooks', name)], {
    input: JSON.stringify(input),
    env: { ...process.env, ...env },
    encoding: 'utf8',
  })
  return { status, message: stderr }
}

test.describe('the hook that protects .env', () => {
  const blocked = [
    { file_path: '/project/.env' },
    { file_path: 'C:\\project\\.env' },
    { file_path: '/project/.ENV' }, // The same file on a Mac or Windows
    { command: 'echo KEY=1 >> .env' },
    { command: 'echo KEY=1 >.env' },
    { command: "sed -i '' s/a/b/ ./backend/.env" },
    { command: 'cp .env.example .env' },
    { command: 'rm ".env"; ls' },
    { command: 'rm .env*' },
  ]
  for (const input of blocked) {
    test(`blocks ${JSON.stringify(input)}`, () => {
      const { status, message } = runHook('protect-env.mjs', { tool_input: input })
      expect(status).toBe(2)
      expect(message).toContain('Ask the user')
    })
  }

  const allowed = [
    { file_path: '/project/.env.example' },
    { file_path: '/project/src/env.ts' },
    { file_path: '/project/notes.md', content: 'Put your key in .env' },
    { command: 'npm run check' },
    { command: 'cat .env.example' },
    { command: 'node -e "console.log(process.env.HOME)"' },
    { command: 'grep -r import.meta.env frontend/src' },
  ]
  for (const input of allowed) {
    test(`allows ${JSON.stringify(input)}`, () => {
      expect(runHook('protect-env.mjs', { tool_input: input })).toEqual({ status: 0, message: '' })
    })
  }
})

test.describe('the hook that checks the code when the agent finishes', () => {
  let folder: string

  test.beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'accountable-test-'))
  })

  test.afterEach(async () => {
    await rm(folder, { recursive: true })
  })

  /** Makes a project whose quick check leaves a file behind, prints a message and ends with this code. */
  async function projectWithCheck(code: number): Promise<NodeJS.ProcessEnv> {
    await writeFile(
      path.join(folder, 'check.mjs'),
      `import { writeFileSync } from 'node:fs'
      writeFileSync('ran', 'yes')
      console.log('what the check found')
      process.exitCode = ${code}`,
    )
    await writeFile(path.join(folder, 'package.json'), JSON.stringify({ scripts: { 'check:quick': 'node check.mjs' } }))
    return { CLAUDE_PROJECT_DIR: folder }
  }

  test('sends a failure back', async () => {
    const env = await projectWithCheck(1)

    const { status, message } = runHook('check-on-stop.mjs', { stop_hook_active: false }, env)

    expect(status).toBe(2)
    expect(message).toContain('npm run check:quick failed')
    expect(message).toContain('what the check found')
  })

  test('lets the agent stop when the check passes', async () => {
    const env = await projectWithCheck(0)

    expect(runHook('check-on-stop.mjs', { stop_hook_active: false }, env)).toEqual({ status: 0, message: '' })
    expect(await readFile(path.join(folder, 'ran'), 'utf8')).toBe('yes')
  })

  test('blocks only once, even if the check still fails', async () => {
    const env = await projectWithCheck(1)

    expect(runHook('check-on-stop.mjs', { stop_hook_active: true }, env)).toEqual({ status: 0, message: '' })
    await expect(readFile(path.join(folder, 'ran'))).rejects.toThrow('ENOENT')
  })
})
