import { installPackages } from './lib/install.mjs'
import { runAndReport, tests } from './lib/steps.mjs'
import { versionProblem } from './lib/versions.mjs'

await runAndReport(tests, { problem: versionProblem() ?? installPackages(), done: 'All tests passed.' })
