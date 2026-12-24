import type * as React from 'react'
import { cn } from 'cn'
import { Command as CommandPrimitive } from 'cmdk'
import { boxStyle } from './box'

const Command = CommandPrimitive

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return <CommandPrimitive.Input data-slot="command-input" className={cn(boxStyle, 'h-10', className)} {...props} />
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn('mt-2 max-h-64 scroll-py-1 overflow-y-auto', className)}
      {...props}
    />
  )
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 select-none [overflow-wrap:anywhere] data-[selected=true]:bg-background',
        className,
      )}
      {...props}
    />
  )
}

export { Command, CommandInput, CommandItem, CommandList }
