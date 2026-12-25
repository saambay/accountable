import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, type ReactElement } from 'react'
import { useController, useForm, useWatch } from 'react-hook-form'
import { useRecordChanges } from '@/api/records'
import type { Contact, Deal } from '@/api/types'
import { useContactChoices, useOrganizationChoices } from '@/components/choices'
import { Field } from '@/components/Field'
import { FormDialog, type LinkedFormProps } from '@/components/FormDialog'
import { RecordPicker } from '@/components/RecordPicker'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { changedFields } from '@/lib/changes'
import { isClosed, STAGES, USUAL_PROBABILITY, type Stage } from '@/lib/stages'
import { dealFields, type DealDetails } from './dealFields'
import { previewStage, usualCloseDate } from './stagePreview'

interface DealFormProps extends LinkedFormProps<Deal> {
  /** Where a new deal starts, when it's added from a column of the pipeline. */
  stage?: Stage
}

export function DealForm({ record, organization: from, stage: startStage = 'New', onClose }: DealFormProps): ReactElement {
  const { add, edit } = useRecordChanges('deals')
  const organizations = useOrganizationChoices()
  const contacts = useContactChoices()
  const start = record ?? previewStage(null, { stage: 'New', close_date: usualCloseDate() }, startStage)
  const form = useForm({
    resolver: zodResolver(dealFields),
    defaultValues: {
      name: record?.name ?? '',
      organization_id: record ? record.organization_id : (from?.id ?? null),
      contact_id: record?.contact_id ?? null,
      stage: start.stage,
      value: record?.value.toLocaleString('en-US') ?? '',
      probability: String(start.probability),
      close_date: start.close_date,
    },
  })
  const { control, register, getValues, setValue } = form
  const { errors } = form.formState
  const { field: organization } = useController({ control, name: 'organization_id' })
  const { field: contact } = useController({ control, name: 'contact_id' })
  const stage = useWatch({ control, name: 'stage' })
  const lastOpenDate = useRef<string | null>(null)

  function chooseStage(chosen: Stage): void {
    const shown = getValues()
    if (!isClosed(shown.stage)) lastOpenDate.current = shown.close_date
    const preview = previewStage(record, shown, chosen, lastOpenDate.current)
    const options = { shouldDirty: true, shouldValidate: form.formState.isSubmitted }
    setValue('stage', preview.stage, options)
    setValue('probability', String(preview.probability), options)
    setValue('close_date', preview.close_date, options)
  }

  function chooseContact(chosen: Contact | null): void {
    contact.onChange(chosen?.id ?? null)
    if (chosen?.organization_id && organization.value === null) organization.onChange(chosen.organization_id)
  }

  return (
    <FormDialog
      title={record ? `Edit ${record.name}` : 'Add deal'}
      form={form}
      onSave={(typed) => (record ? edit(record, dealChanges(record, typed)) : add(typed))}
      onClose={onClose}
    >
      <Field label="Name" required wide error={errors.name?.message}>
        {(box) => <Input {...box} {...register('name')} autoComplete="off" />}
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
      <Field label="Main contact" error={errors.contact_id?.message}>
        {(box) => (
          <RecordPicker
            box={box}
            buttonRef={contact.ref}
            noun={{ one: 'main contact', many: 'contacts' }}
            choices={contacts}
            chosenId={contact.value}
            savedName={record?.contact_name ?? null}
            onChoose={chooseContact}
          />
        )}
      </Field>
      <Field label="Stage" required error={errors.stage?.message}>
        {(box) => (
          <NativeSelect
            {...box}
            {...register('stage')}
            value={stage}
            onChange={(event) => chooseStage(event.target.value as Stage)}
          >
            {STAGES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="Value ($)" required error={errors.value?.message}>
        {(box) => <Input {...box} {...register('value')} inputMode="numeric" autoComplete="off" className="figure" />}
      </Field>
      <Field
        label="Probability (%)"
        required
        error={errors.probability?.message}
        hint={isClosed(stage) ? `Always ${USUAL_PROBABILITY[stage]}% for a ${stage.toLowerCase()} deal.` : undefined}
      >
        {(box) => (
          <Input
            {...box}
            {...register('probability')}
            readOnly={isClosed(stage)}
            inputMode="numeric"
            autoComplete="off"
            className="figure"
          />
        )}
      </Field>
      <Field label="Close date" required error={errors.close_date?.message}>
        {(box) => <Input {...box} {...register('close_date')} type="date" />}
      </Field>
    </FormDialog>
  )
}

/**
 * The fields to save. With a new stage, the probability and date shown go too, even if they're the
 * same as before: without them, the backend would use the stage's usual ones.
 */
function dealChanges(saved: Deal, typed: DealDetails): Partial<DealDetails> {
  const changes = changedFields<DealDetails>(saved, typed)
  if (typed.stage === saved.stage) return changes
  return { ...changes, probability: typed.probability, close_date: typed.close_date }
}
