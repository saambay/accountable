import { spawn } from 'node:child_process'

const STOP_TIMEOUT_MS = 5000

/**
 * @typedef {{ name: string, command: string, args: string[], cwd?: string, env?: NodeJS.ProcessEnv }} Step
 * @typedef {{ name: string, child: import('node:child_process').ChildProcess, exited: Promise<number> }} Program
 */

/**
 * @param {Step} step
 * @returns {Program}
 */
export function startProgram({ name, command, args, cwd, env }) {
  const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'inherit', 'inherit'] })
  /** @type {Promise<number>} */
  const exited = new Promise((resolve) => {
    child.once('exit', (code) => resolve(code ?? 1))
    child.once('error', (error) => {
      console.error(`Couldn't start ${name}: ${error.message}`)
      resolve(1)
    })
  })
  return { name, child, exited }
}

/**
 * @param {Program} program
 * @returns {Promise<void>}
 */
export async function stopProgram({ child, exited }) {
  child.kill()
  const force = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS)
  await exited
  clearTimeout(force)
}

/**
 * Runs every step in turn, even after one fails.
 * @param {Step[]} steps
 * @returns {Promise<string[]>} the names of the steps that failed
 */
export async function runSteps(steps) {
  const failed = []
  for (const step of steps) {
    console.log(`\n${step.name}`)
    const code = await startProgram(step).exited
    if (code !== 0) failed.push(step.name)
  }
  return failed
}
