import type * as React from 'react'
import { cn } from 'cn'
import { ChevronDownIcon } from 'lucide-react'
import { boxStyle } from './box'

function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <div data-slot="native-select-wrapper" className={cn('relative', className)}>
      <select data-slot="native-select" className={cn(boxStyle, 'h-11 appearance-none pr-9')} {...props} />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

export { NativeSelect }
