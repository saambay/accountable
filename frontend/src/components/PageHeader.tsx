import { useEffect, type ReactElement, type ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** The page's main button, if it has one. */
  action?: ReactNode
}

export function PageHeader({ title, action }: PageHeaderProps): ReactElement {
  useEffect(() => {
    document.title = `${title} - Accountable`
  }, [title])

  return (
    <header className="mb-5 flex min-h-12 items-center justify-between gap-6">
      {/* Takes the focus when what had it is gone, such as the button of a row that was deleted. */}
      <h1
        tabIndex={-1}
        className="min-w-0 text-[40px] leading-none font-bold tracking-[-0.04em] outline-none [overflow-wrap:anywhere]"
      >
        {title}
      </h1>
      {action}
    </header>
  )
}
