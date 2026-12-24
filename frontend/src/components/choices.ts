import { useMemo } from 'react'
import { useRecords } from '@/api/records'
import type { Contact } from '@/api/types'
import type { Choice, Choices } from './RecordPicker'

export function useOrganizationChoices(): Choices {
  const { data, error } = useRecords('organizations')
  const choices = useMemo(() => data?.map(({ id, name, industry }) => ({ id, name, detail: industry })), [data])
  return { data: choices, error }
}

export function useContactChoices(): Choices<Contact & Choice> {
  const { data, error } = useRecords('contacts')
  const choices = useMemo(() => data?.map((contact) => ({ ...contact, detail: contact.organization_name })), [data])
  return { data: choices, error }
}
