import path from 'node:path'
import { frontend, nodeModules, python, root, venv } from './paths.mjs'
import { runSteps } from './programs.mjs'

/** @typedef {import('./programs.mjs').Step} Step */

const node = process.execPath
// The TypeScript at the repo root is an older one, only there for ESLint.
const tsc = path.join(frontend, 'node_modules', 'typescript', 'bin', 'tsc')
const eslint = path.join(nodeModules, 'eslint', 'bin', 'eslint.js')
const oxlint = path.join(nodeModules, 'oxlint', 'bin', 'oxlint')
const prettier = path.join(nodeModules, 'prettier', 'bin', 'prettier.cjs')
const vitest = path.join(nodeModules, 'vitest', 'vitest.mjs')
const playwright = path.join(nodeModules, '@playwright', 'test', 'cli.js')
// Allows .env, so it's only for the files here. In a commit, a .env is a leak like any other.
const allowEnvFile = path.join(root, 'scripts', 'gitleaks-files.toml')
const gitleaks = ['--no-banner', '--redact', '--log-level', 'warn']

/** @type {Step[]} */
const codeChecks = [
  { name: 'Frontend layout (Prettier)', command: node, args: [prettier, '--check', '.'], cwd: root },
  { name: 'Frontend code (ESLint)', command: node, args: [eslint, '.', '--max-warnings', '0'], cwd: root },
  { name: 'Frontend code (Oxlint)', command: node, args: [oxlint], cwd: root },
  { name: 'Backend layout (Ruff)', command: python, args: ['-m', 'ruff', 'format', '--check', 'backend'], cwd: root },
  { name: 'Backend code (Ruff)', command: python, args: ['-m', 'ruff', 'check', 'backend'], cwd: root },
  { name: 'Frontend types (tsc)', command: node, args: [tsc, '-p', frontend], cwd: root },
  { name: 'Script and end-to-end test types (tsc)', command: node, args: [tsc, '-p', root], cwd: root },
  { name: 'Backend types (ty)', command: python, args: ['-m', 'ty', 'check', '--python', venv], cwd: root },
  { name: 'Secrets in the commits (gitleaks)', command: 'gitleaks', args: ['git', ...gitleaks, '.'], cwd: root },
  {
    name: 'Secrets in the files (gitleaks)',
    command: 'gitleaks',
    args: ['dir', ...gitleaks, '--config', allowEnvFile, '.'],
    cwd: root,
  },
]

/** @type {Step[]} */
const unitTests = [
  { name: 'Backend tests', command: python, args: ['-m', 'pytest', '--cov', '--cov-report='], cwd: root },
  { name: 'Frontend tests', command: node, args: [vitest, 'run', '--coverage'], cwd: frontend },
]

/** @type {Step} */
const endToEndTests = { name: 'End-to-end tests', command: node, args: [playwright, 'test'], cwd: root }

/** @type {Step[]} */
export const tests = [...unitTests, endToEndTests]

/** @type {Step[]} */
export const formatting = [
  { name: 'Frontend (Prettier)', command: node, args: [prettier, '--write', '--log-level', 'warn', '.'], cwd: root },
  { name: 'Backend (Ruff)', command: python, args: ['-m', 'ruff', 'format', 'backend'], cwd: root },
]

/**
 * @param {{ isQuick: boolean }} options a quick check leaves out the end-to-end tests
 * @returns {Step[]}
 */
export function checks({ isQuick }) {
  return [...codeChecks, ...(isQuick ? unitTests : tests)]
}

/**
 * Runs every step and says how it went. Nothing runs if there's already a problem.
 * @param {Step[]} steps
 * @param {{ problem: string | null, done: string }} options
 * @returns {Promise<void>}
 */
export async function runAndReport(steps, { problem, done }) {
  const failed = problem ? [] : await runSteps(steps)
  if (problem || failed.length > 0) {
    console.error(`\n${problem ?? `Failed: ${failed.join(', ')}`}\n`)
    process.exitCode = 1
  } else {
    console.log(`\n${done}\n`)
  }
}
