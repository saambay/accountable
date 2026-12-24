import type * as React from 'react'
import { cn } from 'cn'
import { boxStyle } from './box'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(boxStyle, 'h-11', className)} {...props} />
}

export { Input }
