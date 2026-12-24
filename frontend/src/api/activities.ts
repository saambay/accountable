import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useChange } from './change'
import { request } from './client'
import type { Activity, TimelineEntry } from './types'

/** The contact or deal that a timeline belongs to. */
export interface Owner {
  kind: 'contacts' | 'deals'
  id: number
}

interface ActivityChanges {
  log: (owner: Owner, details: Pick<Activity, 'type'>) => Promise<void>
  edit: (activity: Activity, changes: object) => Promise<void>
  setDone: (activity: Activity, done: boolean) => Promise<void>
  remove: (activity: Activity) => Promise<void>
}

export function useTimeline({ kind, id }: Owner): UseQueryResult<TimelineEntry[]> {
  return useQuery({
    queryKey: [kind, id, 'timeline'],
    queryFn: () => request<TimelineEntry[]>('GET', `/${kind}/${id}/timeline`),
  })
}

export function useActivityChanges(): ActivityChanges {
  const change = useChange()
  return {
    log: async ({ kind, id }, details) => {
      const link = kind === 'contacts' ? { contact_id: id } : { deal_id: id }
      await change('POST', '/activities', { ...link, ...details })
      toast(`Logged the ${details.type.toLowerCase()}.`)
    },
    edit: async ({ id }, changes) => {
      if (Object.keys(changes).length === 0) return
      const saved = await change<Activity>('PATCH', `/activities/${id}`, changes)
      toast(`Saved the ${saved.type.toLowerCase()}.`)
    },
    setDone: ({ id }, done) => change('PATCH', `/activities/${id}`, { done }),
    remove: async ({ id, type }) => {
      await change('DELETE', `/activities/${id}`)
      toast(`Deleted the ${type.toLowerCase()}.`)
    },
  }
}
