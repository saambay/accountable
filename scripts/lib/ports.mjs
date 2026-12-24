import { connect } from 'node:net'

/**
 * @param {number} port
 * @param {string} host
 * @returns {Promise<boolean>}
 */
function answers(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

/**
 * @param {number} port
 * @returns {Promise<boolean>} whether a program on this computer is using the port
 */
export async function portInUse(port) {
  const answered = await Promise.all([answers(port, '127.0.0.1'), answers(port, '::1')])
  return answered.includes(true)
}

/**
 * @param {number[]} ports
 * @returns {Promise<string | null>} what's wrong, in plain English
 */
export async function portProblem(ports) {
  for (const port of ports) {
    if (await portInUse(port)) {
      return `Port ${port} is already in use. Accountable may be running in another window. If it isn't, close the program that uses the port, then try again.`
    }
  }
  return null
}
