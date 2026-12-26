import { spawnSync } from 'node:child_process'
import { installPackages } from './lib/install.mjs'
import { checks, runAndReport } from './lib/steps.mjs'
import { gitleaksProblem, versionProblem } from './lib/versions.mjs'

const isQuick = process.argv.includes('--quick')
const gitleaks = spawnSync('gitleaks', ['version'], { encoding: 'utf8' })
const problem = versionProblem() ?? gitleaksProblem(gitleaks.error ? null : gitleaks.stdout) ?? installPackages()

await runAndReport(checks({ isQuick }), {
  problem,
  done: isQuick ? 'All checks passed. The end-to-end tests were left out.' : 'All checks passed.',
})
