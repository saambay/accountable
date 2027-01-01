import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from 'vitest'

type Tokens = Record<string, string>

const css = readFileSync(path.join(import.meta.dirname, 'theme.css'), 'utf8')
const light = tokensIn('@theme')
const darkOnly = tokensIn('.dark')
const MODES = { light, dark: { ...light, ...darkOnly } }

const LEAST_CONTRAST = 4.6
const TEXT = [
  'foreground',
  'muted-foreground',
  'sea-green-text',
  'marigold-text',
  'coral-text',
  'cerulean-text',
  'raspberry-text',
]

/** The color tokens that one block of theme.css sets. */
function tokensIn(block: string): Tokens {
  const text = new RegExp(`^${block.replace('.', '\\.')} \\{(.*?)^\\}`, 'ms').exec(css)?.[1] ?? ''
  const found = text.matchAll(/--color-([\w-]+):\s*([^;]+);/g)
  return Object.fromEntries([...found].map(([, name = '', value = '']) => [name, value]))
}

/** A token's color, such as #073b4c, wherever it's set. */
function colorOf(tokens: Tokens, name: string): string {
  const value = tokens[name] ?? `no token called ${name}`
  const other = /^var\(--color-([\w-]+)\)$/.exec(value)?.[1]
  return other ? colorOf(tokens, other) : value
}

function brightness(color: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const share = Number.parseInt(color.slice(start, start + 2), 16) / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(tokens: Tokens, one: string, other: string): number {
  const [darker = 0, lighter = 0] = [one, other]
    .map((name) => brightness(colorOf(tokens, name)))
    .toSorted((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}

// The table under Look in docs/spec.md: token, light mode, dark mode.
test.each([
  ['background', '#f0f4f5', '#04232e'],
  ['card', '#ffffff', '#000000'],
  ['foreground', '#073b4c', '#cdd8db'],
  ['muted-foreground', '#4c6670', '#8fa6ae'],
  ['sea-green', '#06d6a0', '#06d6a0'],
  ['marigold', '#ffc145', '#ffc145'],
  ['coral', '#f78c6b', '#f78c6b'],
  ['cerulean', '#118ab2', '#118ab2'],
  ['won', '#073b4c', '#cdd8db'],
  ['won-foreground', '#ffffff', '#073b4c'],
  ['lost', '#cdd8db', '#073b4c'],
  ['lost-foreground', '#073b4c', '#cdd8db'],
  ['chosen', '#073b4c', '#cdd8db'],
  ['chosen-foreground', '#ffffff', '#073b4c'],
  ['raspberry-dark', '#c43a5b', '#c43a5b'],
  ['cerulean-dark', '#0f7799', '#0f7799'],
  ['sea-green-text', '#037c5d', '#5ce5c0'],
  ['marigold-text', '#8a6825', '#ffd27a'],
  ['coral-text', '#a15b46', '#faae97'],
  ['cerulean-text', '#0f7799', '#5db9d8'],
  ['raspberry-text', '#c43a5b', '#f58aa3'],
])('%s is %s in light mode and %s in dark mode', (token, inLight, inDark) => {
  expect(colorOf(MODES.light, token)).toBe(inLight)
  expect(colorOf(MODES.dark, token)).toBe(inDark)
})

test.each([
  { mode: 'light', surfaces: ['background', 'card'] },
  { mode: 'dark', surfaces: ['background', 'card', 'midnight'] },
] as const)('text stands out on every surface in $mode mode', ({ mode, surfaces }) => {
  for (const surface of surfaces) {
    for (const text of TEXT) {
      expect(contrast(MODES[mode], text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(LEAST_CONTRAST)
    }
  }
})

test.each(['light', 'dark'] as const)('text stands out on solid colors in %s mode', (mode) => {
  const pairs = [
    ['chosen-foreground', 'chosen'],
    ['won-foreground', 'won'],
    ['lost-foreground', 'lost'],
    ['midnight', 'sea-green'],
    ['midnight', 'marigold'],
    ['midnight', 'coral'],
  ] as const
  for (const [text, surface] of pairs) {
    expect(contrast(MODES[mode], text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(LEAST_CONTRAST)
  }
})

// What the accessibility guideline (WCAG AA) asks of anything that isn't text.
test.each(['light', 'dark'] as const)('the focus outline stands out on a message in %s mode', (mode) => {
  expect(contrast(MODES[mode], 'chosen-ring', 'chosen')).toBeGreaterThanOrEqual(3)
})

test('dark mode only changes tokens that the theme has', () => {
  expect(Object.keys(darkOnly)).not.toEqual([])
  expect(Object.keys(darkOnly).filter((name) => !(name in light))).toEqual([])
})
