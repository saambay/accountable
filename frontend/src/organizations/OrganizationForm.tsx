import { zodResolver } from '@hookform/resolvers/zod'
import { useId, type ReactElement } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useRecordChanges, useRecords } from '@/api/records'
import type { Organization } from '@/api/types'
import { Field } from '@/components/Field'
import { FormDialog, type RecordFormProps } from '@/components/FormDialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { changedFields } from '@/lib/changes'
import { optionalText, requiredText, website } from '@/lib/fields'

const details = z.object({
  name: requiredText('Name'),
  website,
  industry: optionalText,
  notes: optionalText,
})

export function OrganizationForm({ record, onClose }: RecordFormProps<Organization>): ReactElement {
  const { add, edit } = useRecordChanges('organizations')
  const industries = useIndustries()
  const industryList = useId()
  const form = useForm({
    resolver: zodResolver(details),
    defaultValues: {
      name: record?.name ?? '',
      website: record?.website ?? '',
      industry: record?.industry ?? '',
      notes: record?.notes ?? '',
    },
  })
  const { register } = form
  const { errors } = form.formState

  return (
    <FormDialog
      title={record ? `Edit ${record.name}` : 'Add organization'}
      form={form}
      onSave={(typed) => (record ? edit(record, changedFields<typeof typed>(record, typed)) : add(typed))}
      onClose={onClose}
    >
      <Field label="Name" required wide error={errors.name?.message}>
        {(box) => <Input {...box} {...register('name')} autoComplete="off" />}
      </Field>
      <Field label="Website" error={errors.website?.message}>
        {(box) => <Input {...box} {...register('website')} placeholder="acme.com" autoComplete="off" />}
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        {(box) => (
          <>
            <Input {...box} {...register('industry')} list={industryList} autoComplete="off" />
            <datalist id={industryList}>
              {industries.map((industry) => (
                <option key={industry}>{industry}</option>
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Notes" wide error={errors.notes?.message}>
        {(box) => <Textarea {...box} {...register('notes')} />}
      </Field>
    </FormDialog>
  )
}

/** The industries already in use, so that the same one isn't spelled two ways. */
function useIndustries(): string[] {
  const { data: organizations = [] } = useRecords('organizations')
  const industries = organizations.flatMap(({ industry }) => industry ?? [])
  return [...new Set(industries)].toSorted((a, b) => a.localeCompare(b))
}
