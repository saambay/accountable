import { useId, type ReactElement, type ReactNode } from 'react'

interface PanelProps {
  title: string
  action?: ReactNode
  children: ReactNode
}

/** One titled part of a page. */
export function Panel({ title, action, children }: PanelProps): ReactElement {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="min-w-0 rounded-panel bg-card px-6.5 py-5.5">
      <div className="mb-3 flex min-h-10 items-center justify-between gap-4">
        <h2 id={headingId} className="text-[17px] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
