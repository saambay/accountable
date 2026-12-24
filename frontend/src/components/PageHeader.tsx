import { useEffect, type ReactElement } from 'react'

interface PageHeaderProps {
  title: string
}

export function PageHeader({ title }: PageHeaderProps): ReactElement {
  useEffect(() => {
    document.title = `${title} - Accountable`
  }, [title])

  return (
    <header className="mb-5">
      <h1 className="text-[40px] leading-none font-bold tracking-[-0.04em]">{title}</h1>
    </header>
  )
}
