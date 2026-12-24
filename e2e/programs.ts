import { spawn, type ChildProcess } from 'node:child_process'

/** Starts the app as `npm run dev` does, and keeps what it prints. */
export function startDev(env: NodeJS.ProcessEnv): { dev: ChildProcess; output: () => string } {
  const dev = spawn(process.execPath, ['scripts/dev.mjs'], { env: { ...process.env, ...env } })
  let text = ''
  dev.stdout.on('data', (chunk) => (text += chunk))
  dev.stderr.on('data', (chunk) => (text += chunk))
  return { dev, output: () => text }
}

/** Waits for a program to end, or answers at once if it already has. */
export function exitCode(program: ChildProcess): Promise<number | null> {
  if (program.exitCode !== null) return Promise.resolve(program.exitCode)
  return new Promise((resolve) => program.once('close', resolve))
}
