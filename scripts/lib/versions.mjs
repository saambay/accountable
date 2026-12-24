import { spawnSync } from 'node:child_process'

// This file has to load on an old Node.js, so that it can say it's too old.

const MIN_NODE = 24
const MIN_UV = { major: 0, minor: 8 }
const HOW_TO_INSTALL = 'docs/STATUS.md explains how to install it. Then try again.'

/**
 * @param {string} version such as v24.1.0
 * @returns {string | null} what's wrong, in plain English
 */
export function nodeProblem(version) {
  const major = Number(version.replace('v', '').split('.')[0])
  if (major >= MIN_NODE) return null
  return `Accountable needs Node.js ${MIN_NODE} or later, and this computer has ${version}. ${HOW_TO_INSTALL}`
}

/**
 * @param {string | null} versionOutput what `uv --version` printed, or null if uv isn't there
 * @returns {string | null} what's wrong, in plain English
 */
export function uvProblem(versionOutput) {
  const needed = `Accountable needs uv ${MIN_UV.major}.${MIN_UV.minor} or later`
  const match = versionOutput?.match(/(\d+)\.(\d+)\.\d+/)
  if (!match) return `${needed}, and it isn't on this computer. ${HOW_TO_INSTALL}`

  const major = Number(match[1])
  const minor = Number(match[2])
  const isNewEnough = major > MIN_UV.major || (major === MIN_UV.major && minor >= MIN_UV.minor)
  if (isNewEnough) return null
  return `${needed}, and this computer has ${match[0]}. ${HOW_TO_INSTALL}`
}

/** @returns {string | null} what's wrong with the programs Accountable needs, in plain English */
export function versionProblem() {
  const uv = spawnSync('uv', ['--version'], { encoding: 'utf8' })
  return nodeProblem(process.version) ?? uvProblem(uv.error ? null : uv.stdout)
}
