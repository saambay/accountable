import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { request } from './client'

type Change = <Saved>(
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: object,
  /** Picks out what mustn't be asked for again, because this change deletes it. */
  isGone?: (key: QueryKey) => boolean,
) => Promise<Saved>

/** Saves a change. It finishes once everything on the screen shows it. */
export function useChange(): Change {
  const queryClient = useQueryClient()

  return async (method, path, body, isGone) => {
    try {
      const saved = await request<never>(method, path, body)
      // Records are linked, so one change can show anywhere.
      await queryClient.invalidateQueries({ predicate: ({ queryKey }) => !isGone?.(queryKey) })
      return saved
    } catch (error) {
      // The record may have gone, so what's behind the message is brought up to date.
      void queryClient.invalidateQueries()
      throw error
    }
  }
}
