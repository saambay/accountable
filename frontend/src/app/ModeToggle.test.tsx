import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { openApp } from '@/test/app'

const page = document.documentElement

// The toggle is on every page, so these use one that needs nothing from the backend.
const ANY_PAGE = '/no-such-page'

afterEach(() => {
  page.classList.remove('dark')
  localStorage.clear()
})

test('it offers dark mode, then light mode, and saves each choice', async () => {
  openApp(ANY_PAGE)

  await userEvent.click(screen.getByRole('button', { name: 'Dark mode' }))
  expect(page).toHaveClass('dark')
  expect(localStorage.getItem('accountable-mode')).toBe('dark')

  await userEvent.click(screen.getByRole('button', { name: 'Light mode' }))
  expect(page).not.toHaveClass('dark')
  expect(localStorage.getItem('accountable-mode')).toBe('light')
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeInTheDocument()
})

test('it offers light mode when the page opens already dark', () => {
  page.classList.add('dark')
  openApp(ANY_PAGE)

  expect(screen.getByRole('button', { name: 'Light mode' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Dark mode' })).not.toBeInTheDocument()
})

test("it's apart from the sections", () => {
  openApp(ANY_PAGE)

  const sections = within(screen.getByRole('navigation', { name: 'Sections' }))
  expect(sections.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeInTheDocument()
})

test("it still switches when the browser won't save the choice", async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  openApp(ANY_PAGE)

  await userEvent.click(screen.getByRole('button', { name: 'Dark mode' }))

  expect(page).toHaveClass('dark')
  expect(screen.getByRole('button', { name: 'Light mode' })).toBeInTheDocument()
  expect(warn).toHaveBeenCalledOnce()
})
