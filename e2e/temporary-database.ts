import { existsSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { root } from '../scripts/lib/paths.mjs'

/** What's wrong with the database the tests would use, or null if it's a temporary file. */
export function databaseProblem(database: string | undefined, temporaryFolder = tmpdir()): string | null {
  const file = database && realPath(database)
  if (file && isInside(realpathSync(temporaryFolder), file) && !isInside(realpathSync(root), file)) return null
  return "The tests won't start: ACCOUNTABLE_DB isn't a temporary file."
}

function isInside(folder: string, file: string): boolean {
  const relative = path.relative(folder, file)
  return !relative.startsWith('..') && !path.isAbsolute(relative)
}

/** Follows any links, so a link to the app's own data isn't taken for a temporary file. */
function realPath(file: string): string {
  if (existsSync(file)) return realpathSync(file)
  const folder = path.dirname(path.resolve(file))
  return path.join(existsSync(folder) ? realpathSync(folder) : folder, path.basename(file))
}

/** Keeps the tests away from the app's own data. Playwright's workers get the same file. */
export function useTemporaryDatabase(): void {
  if (process.env.ACCOUNTABLE_DB === undefined) {
    const folder = mkdtempSync(path.join(tmpdir(), 'accountable-e2e-'))
    process.env.ACCOUNTABLE_DB = path.join(folder, 'accountable.db')
    process.once('exit', () => rmSync(folder, { recursive: true, force: true }))
  }
  const problem = databaseProblem(process.env.ACCOUNTABLE_DB)
  if (problem) throw new Error(problem)
}
