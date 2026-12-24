import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { createQueryClient } from '@/api/queryClient'
import { App } from '@/app/App'
import { routes } from '@/app/routes'

export type TestRouter = ReturnType<typeof createMemoryRouter>

/** Opens the whole app at an address. */
export function openApp(address: string): TestRouter {
  const router = createMemoryRouter(routes, { initialEntries: [address] })
  render(<App router={router} queryClient={createQueryClient()} />)
  return router
}
