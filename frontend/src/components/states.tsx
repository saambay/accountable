import type { ReactElement, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { messageFor, Problem } from './problem'

const PLACEHOLDER_ROWS = 8

export function Loading({ what }: { what: string }): ReactElement {
  return (
    <div className="space-y-3 rounded-panel bg-card p-5">
      <p role="status" className="sr-only">
        Loading {what}
      </p>
      {Array.from({ length: PLACEHOLDER_ROWS }, (_, row) => (
        <div key={row} className="h-11 animate-pulse rounded-2xl bg-background" />
      ))}
    </div>
  )
}

interface EmptyProps {
  title: string
  text: string
  action: ReactNode
}

export function Empty({ title, text, action }: EmptyProps): ReactElement {
  return (
    <div className="rounded-panel bg-card px-6 py-24 text-center">
      <h2 className="text-2xl font-bold tracking-[-0.03em]">{title}</h2>
      <p className="mx-auto mt-2 mb-6 max-w-md text-base text-muted-foreground">{text}</p>
      {action}
    </div>
  )
}

interface LoadingFailedProps {
  what: string
  error: unknown
  onRetry: () => void
}

export function LoadingFailed({ what, error, onRetry }: LoadingFailedProps): ReactElement {
  return (
    <div className="rounded-panel bg-card px-6 py-24 text-center">
      <div role="alert">
        <h2 className="text-2xl font-bold tracking-[-0.03em]">Your {what} couldn't be loaded</h2>
        <p className="mx-auto mt-2 mb-6 max-w-md text-base text-muted-foreground">{messageFor(error)}</p>
      </div>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}

/** For what's still shown after it couldn't be loaded again. */
export function OutOfDate({ error }: { error: unknown }): ReactElement {
  return (
    <div className="mb-4">
      <Problem message={`This may be out of date. ${messageFor(error)}`} />
    </div>
  )
}
