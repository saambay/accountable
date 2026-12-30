import { useState, type ReactElement } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { messageFor, Problem } from './problem'
import { useReturnFocus } from './returnFocus'

interface DeleteDialogProps {
  name: string
  /** What will happen to the records linked to this one. */
  message: string
  onDelete: () => Promise<void>
  onClose: () => void
  /** What to do instead of closing once it's deleted, such as leaving its page. */
  onDeleted?: () => void
}

export function DeleteDialog({
  name,
  message,
  onDelete,
  onClose,
  onDeleted = onClose,
}: DeleteDialogProps): ReactElement {
  const [isDeleting, setIsDeleting] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const returnFocus = useReturnFocus()

  async function confirm(): Promise<void> {
    setIsDeleting(true)
    setProblem(null)
    try {
      await onDelete()
    } catch (error) {
      setProblem(messageFor(error))
      setIsDeleting(false)
      return
    }
    onDeleted()
  }

  return (
    <AlertDialog open onOpenChange={() => !isDeleting && onClose()}>
      <AlertDialogContent onCloseAutoFocus={returnFocus}>
        <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
        <AlertDialogDescription>{message} This can't be undone.</AlertDialogDescription>
        {problem && (
          <div className="mt-5">
            <Problem message={problem} />
          </div>
        )}
        <div className="mt-7 flex justify-end gap-2.5">
          <AlertDialogCancel asChild>
            <Button variant="secondary" disabled={isDeleting}>
              Cancel
            </Button>
          </AlertDialogCancel>
          <Button variant="destructive" disabled={isDeleting} onClick={() => void confirm()}>
            {isDeleting ? 'Deleting' : 'Delete'}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
