import path from 'node:path'
import { installPackages } from './lib/install.mjs'
import { frontend, nodeModules, python, root } from './lib/paths.mjs'
import { runSteps } from './lib/programs.mjs'
import { versionProblem } from './lib/versions.mjs'

const node = process.execPath
const tsc = path.join(nodeModules, 'typescript', 'bin', 'tsc')
const oxlint = path.join(nodeModules, 'oxlint', 'bin', 'oxlint')
const vitest = path.join(nodeModules, 'vitest', 'vitest.mjs')
const playwright = path.join(nodeModules, '@playwright', 'test', 'cli.js')

const steps = [
  { name: 'Code checks (Oxlint)', command: node, args: [oxlint], cwd: root },
  { name: 'Code checks (Ruff)', command: python, args: ['-m', 'ruff', 'check', 'backend'], cwd: root },
  { name: 'Python layout (Ruff)', command: python, args: ['-m', 'ruff', 'format', '--check', 'backend'], cwd: root },
  { name: 'Frontend types', command: node, args: [tsc, '-p', frontend], cwd: root },
  { name: 'End-to-end test types', command: node, args: [tsc, '-p', root], cwd: root },
  { name: 'Backend tests', command: python, args: ['-m', 'pytest', '--cov', '--cov-report='], cwd: root },
  { name: 'Frontend tests', command: node, args: [vitest, 'run', '--coverage'], cwd: frontend },
  { name: 'End-to-end tests', command: node, args: [playwright, 'test'], cwd: root },
]

const problem = versionProblem() ?? installPackages()
const failed = problem ? [] : await runSteps(steps)

if (problem || failed.length > 0) {
  console.error(`\n${problem ?? `Failed: ${failed.join(', ')}`}\n`)
  process.exitCode = 1
} else {
  console.log('\nAll tests passed.\n')
}
