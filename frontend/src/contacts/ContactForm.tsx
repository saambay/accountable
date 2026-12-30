import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useController, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useRecordChanges } from '@/api/records'
import type { Contact, Organization } from '@/api/types'
import { useOrganizationChoices } from '@/components/choices'
import { Field } from '@/components/Field'
import { FormDialog, type LinkedFormProps } from '@/components/FormDialog'
import { RecordPicker } from '@/components/RecordPicker'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { changedFields } from '@/lib/changes'
import { email, optionalText, requiredText } from '@/lib/fields'
import { STATUSES } from '@/lib/statuses'

const details = z.object({
  name: requiredText('Name'),
  email,
  phone: optionalText,
  job_title: optionalText,
  organization_id: z.number().nullable(),
  status: z.enum(STATUSES),
})

/** What the form shows when it opens. */
function startingDetails(record: Contact | null, from?: Pick<Organization, 'id'>): z.input<typeof details> {
  if (!record) {
    return { name: '', email: '', phone: '', job_title: '', organization_id: from?.id ?? null, status: 'Lead' }
  }
  return {
    name: record.name,
    email: record.email ?? '',
    phone: record.phone ?? '',
    job_title: record.job_title ?? '',
    organization_id: record.organization_id,
    status: record.status,
  }
}

export function ContactForm({ record, organization: from, onClose }: LinkedFormProps<Contact>): ReactElement {
  const { add, edit } = useRecordChanges('contacts')
  const organizations = useOrganizationChoices()
  const form = useForm({
    resolver: zodResolver(details),
    defaultValues: startingDetails(record, from),
  })
  const { register } = form
  const { errors } = form.formState
  const { field: organization } = useController({ control: form.control, name: 'organization_id' })

  return (
    <FormDialog
      title={record ? `Edit ${record.name}` : 'Add contact'}
      form={form}
      onSave={(typed) => (record ? edit(record, changedFields<typeof typed>(record, typed)) : add(typed))}
      onClose={onClose}
    >
      <Field label="Name" required error={errors.name?.message}>
        {(box) => <Input {...box} {...register('name')} autoComplete="off" />}
      </Field>
      <Field label="Status" required error={errors.status?.message}>
        {(box) => (
          <NativeSelect {...box} {...register('status')}>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="Organization" error={errors.organization_id?.message}>
        {(box) => (
          <RecordPicker
            box={box}
            buttonRef={organization.ref}
            noun={{ one: 'organization', many: 'organizations' }}
            choices={organizations}
            chosenId={organization.value}
            savedName={record ? record.organization_name : (from?.name ?? null)}
            onChoose={(choice) => organization.onChange(choice?.id ?? null)}
          />
        )}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(box) => <Input {...box} {...register('job_title')} autoComplete="off" />}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(box) => <Input {...box} {...register('email')} inputMode="email" autoComplete="off" />}
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        {(box) => <Input {...box} {...register('phone')} inputMode="tel" autoComplete="off" />}
      </Field>
    </FormDialog>
  )
}
