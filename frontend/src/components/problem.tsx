import type { ReactElement } from 'react'
import { ApiError } from '@/api/client'

/** Any error in words for the person using the app. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return error.message
  console.error(error)
  return 'Something went wrong. Please try again.'
}

export function Problem({ message }: { message: string }): ReactElement {
  return (
    <p role="alert" className="rounded-xl bg-destructive px-4 py-3 font-medium text-white">
      {message}
    </p>
  )
}
