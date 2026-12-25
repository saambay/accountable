import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { request } from './client'
import type { Dashboard } from './types'

/** Every change anywhere in the app asks for this again: see `useChange` and `useBoard`. */
export function useDashboard(): UseQueryResult<Dashboard> {
  return useQuery({ queryKey: ['dashboard'], queryFn: () => request<Dashboard>('GET', '/dashboard') })
}
