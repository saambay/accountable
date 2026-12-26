import { useLayoutEffect, useRef, type ReactElement } from 'react'
import { Button } from '@/components/ui/button'

interface TablePagesProps {
  summary: string
  page: number
  pageCount: number
  onPage: (page: number) => void
}

export function TablePages({ summary, page, pageCount, onPage }: TablePagesProps): ReactElement {
  const bar = useRef<HTMLDivElement>(null)
  const topBefore = useRef<number | null>(null)

  // Pages differ in height. Without this, a second click on Next could land on a row's Edit or Delete.
  useLayoutEffect(() => {
    if (topBefore.current === null || !bar.current) return
    window.scrollBy(0, bar.current.getBoundingClientRect().top - topBefore.current)
    topBefore.current = null
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- must run once the new page is drawn
  }, [page])

  /** The first and last pages don't turn off a button, because one that's off can't keep the focus. */
  function turnTo(next: number): void {
    if (next < 1 || next > pageCount) return
    topBefore.current = bar.current?.getBoundingClientRect().top ?? null
    onPage(next)
  }

  return (
    <div ref={bar} className="mt-4 flex h-10 items-center justify-between px-3.5">
      <p role="status" className="text-[13px] text-muted-foreground">
        {summary}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            aria-label="Previous page"
            aria-disabled={page === 1}
            onClick={() => turnTo(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            aria-label="Next page"
            aria-disabled={page === pageCount}
            onClick={() => turnTo(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
