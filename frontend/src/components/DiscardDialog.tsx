import type { ReactElement } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useReturnFocus } from './returnFocus'

interface DiscardDialogProps {
  onKeep: () => void
  onDiscard: () => void
}

export function DiscardDialog({ onKeep, onDiscard }: DiscardDialogProps): ReactElement {
  const returnFocus = useReturnFocus()
  return (
    <AlertDialog open onOpenChange={onKeep}>
      <AlertDialogContent onCloseAutoFocus={returnFocus}>
        <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
        <AlertDialogDescription>What you've changed in this form hasn't been saved.</AlertDialogDescription>
        <div className="mt-7 flex justify-end gap-2.5">
          <AlertDialogCancel asChild>
            <Button variant="secondary">Keep editing</Button>
          </AlertDialogCancel>
          <Button variant="destructive" onClick={onDiscard}>
            Discard
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
