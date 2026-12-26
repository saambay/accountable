// The coding agent runs this when it finishes a turn. Exit code 2 sends it back to work with the message.
import { spawnSync } from 'node:child_process'
import { json } from 'node:stream/consumers'

const BLOCK = 2
// Long enough for the failures, and short enough for the agent to be shown all of it.
const MAX_OUTPUT = 9000

const input = /** @type {{ stop_hook_active: boolean }} */ (await json(process.stdin))

// It's true once this has already sent the agent back, so a check that keeps failing can't loop forever.
if (!input.stop_hook_active) {
  // On Windows, npm only starts through a shell.
  const check = spawnSync('npm run check:quick 2>&1', {
    cwd: process.env.CLAUDE_PROJECT_DIR,
    shell: true,
    encoding: 'utf8',
  })
  if (check.status !== 0) {
    console.error(
      `npm run check:quick failed. Fix what it found, then run it again yourself: you'll only be stopped once.\n\n` +
        (check.error?.message ?? check.stdout.slice(-MAX_OUTPUT)),
    )
    process.exitCode = BLOCK
  }
}
