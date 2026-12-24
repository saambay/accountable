import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { nodeModules, root, venv } from './paths.mjs'

const STAMP = '.accountable-installed'

/** @param {string} file */
function fingerprint(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

/**
 * @param {string} lockFile
 * @param {string} stampFile records which lock file was last installed
 * @returns {boolean}
 */
export function needsInstall(lockFile, stampFile) {
  return !existsSync(stampFile) || readFileSync(stampFile, 'utf8') !== fingerprint(lockFile)
}

/**
 * @param {string} lockFile
 * @param {string} stampFile
 * @returns {void}
 */
export function recordInstall(lockFile, stampFile) {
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
      command: process.execPath,
      // npm sets npm_execpath. Running npm's own file with Node.js works on Windows without a shell.
      args: [process.env.npm_execpath ?? '', 'ci', '--include=dev', '--no-audit', '--no-fund', '--loglevel=error'],
    },
    {
      lockFile: path.join(root, 'uv.lock'),
      stampFile: path.join(venv, STAMP),
      command: 'uv',
      args: ['sync', '--locked', '--quiet'],
    },
  ]
  const needed = installs.filter(({ lockFile, stampFile }) => needsInstall(lockFile, stampFile))
  if (needed.length === 0) return null
  if (!process.env.npm_execpath) return 'Start this with npm, for example: npm run dev'

  console.log('Installing what Accountable needs. This can take a few minutes.')
  for (const { lockFile, stampFile, command, args } of needed) {
    const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
    if (status !== 0) return "The install didn't finish. Check your internet connection, then try again."
    recordInstall(lockFile, stampFile)
  }
  return null
}
