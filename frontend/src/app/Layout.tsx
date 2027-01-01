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
            toast:
              'flex w-(--width) items-center justify-between gap-4 rounded-2xl bg-chosen px-5 py-4 text-sm font-medium text-chosen-foreground shadow-xl [overflow-wrap:anywhere]',
            actionButton:
              '-my-1 shrink-0 rounded-lg bg-sea-green px-3 py-1.5 font-semibold text-midnight hover:bg-sea-green/80 focus-visible:outline-chosen-ring',
          },
        }}
      />
    </div>
  )
}
