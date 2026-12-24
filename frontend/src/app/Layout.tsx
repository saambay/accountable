import type { ReactElement } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { Toaster } from 'sonner'
import { Navigation } from './Navigation'

export function Layout(): ReactElement {
  return (
    <div className="grid min-h-screen grid-cols-[128px_1fr]">
      <Navigation />
      <main className="min-w-0 px-7 pt-6.5 pb-8">
        <Outlet />
      </main>
      <ScrollRestoration />
      <Toaster
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'w-(--width) rounded-2xl bg-midnight px-5 py-4 text-sm font-medium text-white shadow-xl [overflow-wrap:anywhere]',
          },
        }}
      />
    </div>
  )
}
