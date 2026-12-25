import { setTimeout as wait } from 'node:timers/promises'
import { installPackages } from './lib/install.mjs'
import { frontend, python, root, vite } from './lib/paths.mjs'
import { portProblem } from './lib/ports.mjs'
import { startProgram, stopProgram } from './lib/programs.mjs'
import { versionProblem } from './lib/versions.mjs'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'
const webPort = process.env.ACCOUNTABLE_WEB_PORT ?? '5173'
const address = `http://localhost:${webPort}`

function startBackend() {
  const app = ['app.main:app', '--app-dir', 'backend']
  // 127.0.0.1 keeps the data on this computer: nothing else on the network can reach it.
  const server = ['--host', '127.0.0.1', '--port', apiPort, '--log-level', 'warning']
  return startProgram({ name: 'the backend', command: python, args: ['-m', 'uvicorn', ...app, ...server], cwd: root })
}

function startFrontend() {
  return startProgram({
    name: 'the frontend',
    command: process.execPath,
    args: [vite, '--logLevel', 'warn', '--clearScreen', 'false'],
    cwd: frontend,
    env: { ...process.env, ACCOUNTABLE_API_PORT: apiPort, ACCOUNTABLE_WEB_PORT: webPort },
  })
}

/** @param {string} url */
async function isReady(url) {
  try {
    return (await fetch(url)).ok
  } catch {
    return false // It hasn't started listening yet.
  }
}

/** @param {AbortSignal} stopping */
async function announceWhenReady(stopping) {
  while (!stopping.aborted) {
    // The backend goes first, because the frontend prints an error if it can't reach it yet.
    // Then going through the frontend's address checks the link between them.
    if ((await isReady(`http://127.0.0.1:${apiPort}/api/health`)) && (await isReady(`${address}/api/health`))) {
      console.log(`\nAccountable is running. Open ${address} in Chrome.\nTo stop it, press Ctrl+C here.\n`)
      return
    }
    await wait(200)
  }
}

/** @returns {Promise<void>} when Ctrl+C is pressed, or the window is closed */
function stopRequested() {
  return new Promise((resolve) => {
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => resolve())
  })
}

/** @returns {Promise<string | null>} what went wrong, in plain English */
async function run() {
  const problem = versionProblem() ?? (await portProblem([Number(apiPort), Number(webPort)])) ?? installPackages()
  if (problem) return problem

  const requested = stopRequested().then(() => null)
  const programs = [startBackend(), startFrontend()]
  const stoppedEarly = programs.map(({ name, exited }) => exited.then(() => name))

  const stopping = new AbortController()
  void announceWhenReady(stopping.signal)
  const failed = await Promise.race([requested, ...stoppedEarly])
  stopping.abort()
  await Promise.all(programs.map(stopProgram))

  return failed && `Accountable stopped because ${failed} stopped. The reason should be shown above.`
}

const problem = await run()
if (problem) {
  console.error(`\n${problem}\n`)
  process.exitCode = 1
}
