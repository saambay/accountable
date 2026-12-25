import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend } from '@/test/backend'
import { aDashboard } from '@/test/records'
import { ErrorPage } from './ErrorPage'

beforeEach(() => {
  fakeBackend({
    'GET /dashboard': aDashboard(),
    'GET /organizations': [],
    'GET /contacts': [],
    'GET /deals': [],
    'GET /pipeline': [],
  })
})

function currentSections(): (string | null)[] {
  const navigation = screen.getByRole('navigation', { name: 'Sections' })
  return within(navigation)
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)
}

test.each([
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/contacts', 'Contacts'],
  ['/deals', 'Deals'],
  ['/pipeline', 'Pipeline'],
])('%s opens %s and marks only that section as current', (address, section) => {
  openApp(address)

  expect(screen.getByRole('heading', { level: 1, name: section })).toBeInTheDocument()
  expect(currentSections()).toEqual([section])
})

test('an unknown address says so and leads back to the dashboard', async () => {
  openApp('/no-such-page')
  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  expect(currentSections()).toEqual([])

  await userEvent.click(screen.getByRole('link', { name: 'Go to the dashboard' }))

  expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
})

test('a page that breaks offers Try again and hides the technical details', () => {
  // React and React Router both log the error that this test causes on purpose.
  vi.spyOn(console, 'error').mockImplementation(() => {})
  function BrokenPage(): never {
    throw new Error('Cannot read properties of undefined')
  }
  const router = createMemoryRouter([{ path: '/', Component: BrokenPage, ErrorBoundary: ErrorPage }])

  render(<RouterProvider router={router} />)

  expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  expect(screen.queryByText(/Cannot read properties/)).not.toBeInTheDocument()
})
