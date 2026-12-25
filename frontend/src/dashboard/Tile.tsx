import { useId, type ReactElement, type ReactNode } from 'react'

interface TileProps {
  title: string
  /** Its width and color. */
  className: string
  children: ReactNode
}

/** One block of the dashboard. */
export function Tile({ title, className, children }: TileProps): ReactElement {
  return (
    <div className={`flex min-w-0 flex-col rounded-panel px-6.5 py-6 ${className}`}>
      <Titled title={title}>{children}</Titled>
    </div>
  )
}

/** Something with a heading, for a tile that has more than one. */
export function Titled({ title, children }: Omit<TileProps, 'className'>): ReactElement {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 grow flex-col">
      <h2 id={headingId} className="text-[17px] leading-snug font-semibold tracking-[-0.01em]">
        {title}
      </h2>
      {children}
    </section>
  )
}
