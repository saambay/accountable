import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline'

const SCRIPT_TIMEOUT_MS = 5000

/**
 * Asks for a typed "yes".
 * @param {string} question
 * @returns {Promise<boolean | null>} null if nobody was there to answer
 */
export function askForYes(question) {
  const lines = createInterface({ input: stdin, output: stdout })
  // Another program may leave its end open and never answer. A person gets as long as they need.
  const timeout = stdin.isTTY ? undefined : setTimeout(() => lines.close(), SCRIPT_TIMEOUT_MS)

  return new Promise((resolve) => {
    // Also when Ctrl+C is pressed. After an answer, this changes nothing.
    lines.once('close', () => {
      clearTimeout(timeout)
      stdin.destroy()
      resolve(null)
    })
    lines.question(question, (answer) => {
      resolve(answer.trim().toLowerCase() === 'yes')
      lines.close()
    })
  })
}
