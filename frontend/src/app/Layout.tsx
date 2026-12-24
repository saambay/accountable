import type { ReactElement } from 'react'
import { Outlet } from 'react-router'
import { Navigation } from './Navigation'

export function Layout(): ReactElement {
  return (
    <div className="grid min-h-screen grid-cols-[128px_1fr]">
      <Navigation />
      <main className="min-w-0 px-7 pt-6.5 pb-8">
        <Outlet />
      </main>
    </div>
  )
}
