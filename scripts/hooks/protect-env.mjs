// The coding agent runs this before it edits a file or runs a shell command. Exit code 2 blocks it.
import { json } from 'node:stream/consumers'

const BLOCK = 2
// The whole name, so not .env.example or process.env. A Mac and Windows ignore the case of a file's name.
const NAMES_ENV_FILE = /(?<![\w)\]])\.env(?![\w-]|\.\w)/i

const input = /** @type {{ tool_input: { file_path?: string, command?: string } }} */ (await json(process.stdin))
const { file_path: file, command } = input.tool_input

if (NAMES_ENV_FILE.test(file ?? command ?? '')) {
  console.error(
    "Blocked: .env holds the user's own keys, so you can't change it. Ask the user to do it themselves. " +
      "A shell command is blocked if it names .env at all, because this can't tell what the command would do to it.",
  )
  process.exitCode = BLOCK
}
