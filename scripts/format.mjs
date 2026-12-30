import { installPackages } from './lib/install.mjs'
import { formatting, runAndReport } from './lib/steps.mjs'
import { versionProblem } from './lib/versions.mjs'

await runAndReport(formatting, { problem: versionProblem() ?? installPackages(), done: 'The code is formatted.' })
