import type * as React from 'react'
import { cn } from 'cn'
import { boxStyle } from './box'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(boxStyle, 'field-sizing-content max-h-60 min-h-24 py-2.5', className)}
      {...props}
    />
  )
}

export { Textarea }
