import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { nodeModules, python, root, venv, vite } from './paths.mjs'

const STAMP = '.accountable-installed'

/**
 * Packages differ between kinds of computer, so the kind is part of the fingerprint.
 * @param {string} lockFile
 */
function fingerprint(lockFile) {
  const hash = createHash('sha256').update(readFileSync(lockFile)).digest('hex')
  return `${process.platform} ${process.arch} ${hash}`
}

/**
 * @typedef {object} Install
 * @property {string} lockFile
 * @property {string} stampFile records what was last installed
 * @property {string} program a file that has to be there for the install to work
 */

/**
 * @param {Install} install
 * @returns {boolean}
 */
export function needsInstall({ lockFile, stampFile, program }) {
  if (!existsSync(program) || !existsSync(stampFile)) return true
  return readFileSync(stampFile, 'utf8') !== fingerprint(lockFile)
}

/**
 * @param {Install} install
 * @returns {void}
 */
export function recordInstall({ lockFile, stampFile }) {
  writeFileSync(stampFile, fingerprint(lockFile))
}

/**
 * Installs what the lock files list, but only if they changed since last time.
 * @returns {string | null} what went wrong, in plain English
 */
export function installPackages() {
  const installs = [
    {
      lockFile: path.join(root, 'package-lock.json'),
      stampFile: path.join(nodeModules, STAMP),
      program: vite,
      command: process.execPath,
      // npm sets npm_execpath. Running npm's own file with Node.js works on Windows without a shell.
      args: [process.env.npm_execpath ?? '', 'ci', '--include=dev', '--no-audit', '--no-fund', '--loglevel=error'],
    },
    {
      lockFile: path.join(root, 'uv.lock'),
      stampFile: path.join(venv, STAMP),
      program: python,
      command: 'uv',
      args: ['sync', '--locked', '--quiet'],
    },
  ]
  const needed = installs.filter(needsInstall)
  if (needed.length === 0) return null
  if (!process.env.npm_execpath) return 'Start this with npm, for example: npm run dev'

  console.log('Installing what Accountable needs. This can take a few minutes.')
  for (const install of needed) {
    const { status } = spawnSync(install.command, install.args, { cwd: root, stdio: 'inherit' })
    if (status !== 0) return "The install didn't finish. Check your internet connection, then try again."
    recordInstall(install)
  }
  return null
}
