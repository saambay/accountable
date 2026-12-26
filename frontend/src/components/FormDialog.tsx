import { useState, type ReactElement, type ReactNode } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { useBeforeUnload, useBlocker } from 'react-router'
import { ApiError } from '@/api/client'
import type { Organization } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { DiscardDialog } from './DiscardDialog'
import { messageFor, Problem } from './problem'
import { useReturnFocus } from './returnFocus'

// The longest a double click usually takes.
const DOUBLE_CLICK_MS = 500

/** What every record's form takes: the record to edit, or null to add one. */
export interface RecordFormProps<Saved> {
  record: Saved | null
  onClose: () => void
}

/** For a record that can belong to an organization. */
export interface LinkedFormProps<Saved> extends RecordFormProps<Saved> {
  /** Filled in on a new record, when it's added from an organization's page. */
  organization?: Pick<Organization, 'id' | 'name'>
}

interface FormDialogProps<Typed extends FieldValues, Details> {
  title: string
  form: UseFormReturn<Typed, unknown, Details>
  onSave: (details: Details) => Promise<void>
  onClose: () => void
  children: ReactNode
}

/** A form in a dialog, which closes once it's saved and asks before losing unsaved changes. */
export function FormDialog<Typed extends FieldValues, Details>({
  title,
  form,
  onSave,
  onClose,
  children,
}: FormDialogProps<Typed, Details>): ReactElement {
  const { isDirty, isSubmitting } = form.formState
  const [problem, setProblem] = useState<string | null>(null)
  const returnFocus = useReturnFocus()
  const [openedAt] = useState(() => performance.now())
  const { isAsking, close, keep, discard } = useUnsavedChanges(isDirty, onClose)

  const save = form.handleSubmit(async (details) => {
    setProblem(null)
    try {
      await onSave(details)
    } catch (error) {
      setProblem(showByFields(form, error) ? null : messageFor(error))
      return
    }
    onClose()
  })

  /** The second click of a double click on Add or Edit lands outside the form, and shouldn't close it. */
  function ignoreDoubleClick(event: Event): void {
    if (performance.now() - openedAt < DOUBLE_CLICK_MS) event.preventDefault()
  }

  return (
    <Dialog open onOpenChange={() => !isSubmitting && close()}>
      <DialogContent
        aria-describedby={undefined}
        onPointerDownOutside={ignoreDoubleClick}
        onCloseAutoFocus={returnFocus}
      >
        <DialogTitle>{title}</DialogTitle>
        <form noValidate onSubmit={(event) => void save(event)} className="mt-6">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4.5">{children}</div>
          {problem && (
            <div className="mt-5">
              <Problem message={problem} />
            </div>
          )}
          <div className="mt-7 flex justify-end gap-2.5">
            <Button variant="secondary" disabled={isSubmitting} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving' : 'Save'}
            </Button>
          </div>
        </form>
        {isAsking && <DiscardDialog onKeep={keep} onDiscard={discard} />}
      </DialogContent>
    </Dialog>
  )
}

interface UnsavedChanges {
  isAsking: boolean
  close: () => void
  keep: () => void
  discard: () => void
}

/** Asks before unsaved changes are lost: by closing the form, going Back or closing the tab. */
function useUnsavedChanges(isDirty: boolean, onClose: () => void): UnsavedChanges {
  const [isClosing, setIsClosing] = useState(false)
  const leaving = useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useBeforeUnload((event) => {
    if (isDirty) event.preventDefault()
  })
  return {
    isAsking: isClosing || leaving.state === 'blocked',
    close: () => (isDirty ? setIsClosing(true) : onClose()),
    keep: () => {
      setIsClosing(false)
      leaving.reset?.()
    },
    discard: () => {
      onClose()
      leaving.proceed?.()
    },
  }
}

/** Shows the backend's errors by their fields. False if there's one the form has no field for. */
function showByFields<Typed extends FieldValues, Details>(
  form: UseFormReturn<Typed, unknown, Details>,
  error: unknown,
): boolean {
  if (!(error instanceof ApiError)) return false
  const messages = Object.entries(error.fields)
  if (messages.length === 0 || messages.some(([field]) => !(field in form.getValues()))) return false
  messages.forEach(([field, message], index) => {
    form.setError(field as Path<Typed>, { message }, { shouldFocus: index === 0 })
  })
  return true
}
