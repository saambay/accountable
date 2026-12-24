import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { toast } from 'sonner'
import { request } from './client'
import type { Contact, Deal, Organization } from './types'

interface Records {
  organizations: Organization
  contacts: Contact
  deals: Deal
}

export type Kind = keyof Records

interface RecordChanges<K extends Kind> {
  add: (details: object) => Promise<void>
  edit: (record: Records[K], changes: object) => Promise<void>
  remove: (record: Records[K]) => Promise<void>
}

export function useRecords<K extends Kind>(kind: K): UseQueryResult<Records[K][]> {
  return useQuery({ queryKey: [kind], queryFn: () => request<Records[K][]>('GET', `/${kind}`) })
}

/** Each one finishes when the change is saved and every list on the screen shows it. */
export function useRecordChanges<K extends Kind>(kind: K): RecordChanges<K> {
  const queryClient = useQueryClient()

  /** Records are linked, so one change can show in any list. */
  async function change(...[method, path, body]: Parameters<typeof request>): Promise<Records[K]> {
    try {
      const saved = await request<Records[K]>(method, path, body)
      await queryClient.invalidateQueries()
      return saved
    } catch (error) {
      // The record may have gone, so the lists behind the message are brought up to date.
      void queryClient.invalidateQueries()
      throw error
    }
  }

  return {
    add: async (details) => {
      const added = await change('POST', `/${kind}`, details)
      toast(`Added ${added.name}.`)
    },
    edit: async (record, changes) => {
      if (Object.keys(changes).length === 0) return
      const saved = await change('PATCH', `/${kind}/${record.id}`, changes)
      toast(`Saved ${saved.name}.`)
    },
    remove: async (record) => {
      await change('DELETE', `/${kind}/${record.id}`)
      toast(`Deleted ${record.name}.`)
    },
  }
}
