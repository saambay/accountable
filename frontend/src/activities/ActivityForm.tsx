import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactElement } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useActivityChanges, type Owner } from '@/api/activities'
import type { Activity } from '@/api/types'
import { Field } from '@/components/Field'
import { FormDialog, type RecordFormProps } from '@/components/FormDialog'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { ACTIVITY_TYPES } from '@/lib/activityTypes'
import { changedFields } from '@/lib/changes'
import { fromTimeBox, toTimeBox } from '@/lib/days'
import { optionalText, requiredText } from '@/lib/fields'

const fields = z.object({
  type: z.enum(ACTIVITY_TYPES),
  occurred_at: requiredText('When it happened').refine(
    (typed) => !typed || new Date(typed) <= new Date(),
    "An activity can't be in the future. Use a follow-up date instead.",
  ),
  description: requiredText('Description'),
  follow_up_date: optionalText,
})

interface ActivityFormProps extends RecordFormProps<Activity> {
  /** What a new activity is logged on. */
  owner: Owner
}

export function ActivityForm({ record, owner, onClose }: ActivityFormProps): ReactElement {
  const { log, edit } = useActivityChanges()
  const [startTime] = useState(() => toTimeBox(record?.occurred_at ?? new Date()))
  const form = useForm({
    resolver: zodResolver(fields),
    defaultValues: {
      type: record?.type ?? 'Note',
      occurred_at: startTime,
      description: record?.description ?? '',
      follow_up_date: record?.follow_up_date ?? '',
    },
  })
  const { register } = form
  const { errors } = form.formState

  async function save({ occurred_at, ...details }: z.output<typeof fields>): Promise<void> {
    // The box has no seconds, so a time that wasn't changed is left out: sending it would lose them,
    // and could put this entry below others from the same minute.
    const time = occurred_at === startTime ? {} : { occurred_at: fromTimeBox(occurred_at) }
    if (record) await edit(record, { ...changedFields<typeof details>(record, details), ...time })
    else await log(owner, { ...details, ...time })
  }

  return (
    <FormDialog title={record ? 'Edit activity' : 'Log activity'} form={form} onSave={save} onClose={onClose}>
      <Field label="Type" required error={errors.type?.message}>
        {(box) => (
          <NativeSelect {...box} {...register('type')}>
            {ACTIVITY_TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="When it happened" required error={errors.occurred_at?.message}>
        {(box) => <Input {...box} {...register('occurred_at')} type="datetime-local" />}
      </Field>
      <Field label="Description" required wide error={errors.description?.message}>
        {(box) => <Textarea {...box} {...register('description')} />}
      </Field>
      <Field
        label="Follow-up date"
        error={errors.follow_up_date?.message}
        hint="Shows as something to do until you mark it done."
      >
        {(box) => <Input {...box} {...register('follow_up_date')} type="date" />}
      </Field>
    </FormDialog>
  )
}
