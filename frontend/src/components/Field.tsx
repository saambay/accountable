import { useId, type ReactElement, type ReactNode } from 'react'
import { Label } from '@/components/ui/label'

/** What links a box to its label and its error, for screen readers. */
export interface BoxProps {
  id: string
  'aria-required'?: true
  'aria-invalid'?: true
  'aria-describedby'?: string
}

interface FieldProps {
  label: string
  error?: string
  hint?: string
  required?: boolean
  wide?: boolean
  children: (box: BoxProps) => ReactNode
}

export function Field({ label, error, hint, required, wide, children }: FieldProps): ReactElement {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? 'col-span-2' : ''}`}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-raspberry-text">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        'aria-required': required || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={`text-[13px] ${error ? 'font-medium text-raspberry-text' : 'text-muted-foreground'}`}
        >
          {note}
        </p>
      )}
    </div>
  )
}
