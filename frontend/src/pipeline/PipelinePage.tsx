import { Plus } from 'lucide-react'
import { useState, type ReactElement } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Empty, Loading, LoadingFailed, OutOfDate } from '@/components/states'
import { Button } from '@/components/ui/button'
import { DealForm } from '@/deals/DealForm'
import type { Stage } from '@/lib/stages'
import { OpenTotals } from './OpenTotals'
import { PipelineBoard } from './PipelineBoard'
import { useBoard } from './useBoard'

export function PipelinePage(): ReactElement {
  const { board, error, retry, move } = useBoard()
  const [adding, setAdding] = useState<Stage | null>(null)
  const isEmpty = board?.every(({ deals }) => deals.length === 0)

  const addButton = (
    <Button size="lg" onClick={() => setAdding('New')}>
      <Plus aria-hidden="true" />
      Add deal
    </Button>
  )

  function content(): ReactElement {
    if (!board)
      return error ? <LoadingFailed what="pipeline" error={error} onRetry={retry} /> : <Loading what="pipeline" />
    if (isEmpty) {
      const text = "Add a sale you're working on, then drag it from stage to stage as it moves along."
      return <Empty title="No deals in the pipeline" text={text} action={addButton} />
    }
    return (
      <>
        <OpenTotals board={board} />
        <PipelineBoard board={board} onMove={move} onAdd={setAdding} />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Pipeline" action={board && !isEmpty && addButton} />
      {board && error && <OutOfDate error={error} />}
      {content()}
      {adding && <DealForm record={null} stage={adding} onClose={() => setAdding(null)} />}
    </>
  )
}
