import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../..', import.meta.url))
export const frontend = path.join(root, 'frontend')
export const nodeModules = path.join(root, 'node_modules')
export const vite = path.join(nodeModules, 'vite', 'bin', 'vite.js')
export const venv = path.join(root, '.venv')

// Calling Python directly, not through `uv run`, never needs the internet.
export const python =
  process.platform === 'win32' ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python')
