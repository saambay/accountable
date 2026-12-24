import path from 'node:path'
import { askForYes } from './ask.mjs'
import { installPackages } from './install.mjs'
import { python, root } from './paths.mjs'
import { startProgram } from './programs.mjs'
import { versionProblem } from './versions.mjs'

const UNCHANGED = 'Nothing was changed.'

/**
 * Asks first, then deletes everything and leaves the app with the sample data, or with nothing.
 * @param {{ command: 'seed' | 'empty', warning: string, done: string }} what
 * @returns {Promise<void>}
 */
export async function replaceData({ command, warning, done }) {
  const problem = versionProblem()
  if (problem) return stop(problem)

  if (!process.argv.includes('--yes')) {
    const answer = await askForYes(`\n${warning}\nType yes to go ahead: `)
    if (answer === null) {
      return stop(`${UNCHANGED} Nobody answered. To skip the question, use: npm run ${command} -- --yes`)
    }
    if (!answer) {
      console.log(`\n${UNCHANGED}\n`)
      return
    }
  }

  const installProblem = installPackages()
  if (installProblem) return stop(installProblem)

  const program = startProgram({
    name: 'the backend',
    command: python,
    args: ['-m', 'app.sample_data', command],
    cwd: root,
    env: { ...process.env, PYTHONPATH: path.join(root, 'backend') },
  })
  if ((await program.exited) !== 0) return stop(`${UNCHANGED} The reason should be shown above.`)
  console.log(`\n${done} If the app is open, refresh the browser to see it.\n`)
}

/** @param {string} problem */
function stop(problem) {
  console.error(`\n${problem}\n`)
  process.exitCode = 1
}
