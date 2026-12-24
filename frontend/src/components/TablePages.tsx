import type { ReactElement } from 'react'
import { Button } from '@/components/ui/button'

interface TablePagesProps {
  summary: string
  page: number
  pageCount: number
  onPage: (page: number) => void
}

export function TablePages({ summary, page, pageCount, onPage }: TablePagesProps): ReactElement {
  return (
    <div className="mt-4 flex h-10 items-center justify-between px-3.5">
      <p role="status" className="text-[13px] text-muted-foreground">
        {summary}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="secondary" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <Button variant="secondary" aria-label="Next page" disabled={page === pageCount} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
