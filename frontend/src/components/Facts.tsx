import type { ReactElement, ReactNode } from 'react'

/** A record's fields, each a Fact. */
export function Facts({ children }: { children: ReactNode }): ReactElement {
  return <dl className="space-y-4 pb-1 [overflow-wrap:anywhere]">{children}</dl>
}

interface FactProps {
  label: string
  /** Shown as None if there's nothing here. */
  children: ReactNode
}

export function Fact({ label, children }: FactProps): ReactElement {
  return (
    <div>
      <dt className="mb-0.5 text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[15px]">{children ?? <span className="text-muted-foreground">None</span>}</dd>
    </div>
  )
}
