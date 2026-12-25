import { Plus } from 'lucide-react'
import { useState, type ReactElement } from 'react'
import { useDashboard } from '@/api/dashboard'
import { PageHeader } from '@/components/PageHeader'
import { Empty, Loading, LoadingFailed, OutOfDate } from '@/components/states'
import { Button } from '@/components/ui/button'
import { DealForm } from '@/deals/DealForm'
import { formatWeekday } from '@/lib/format'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { DealsWon, OpenPipeline, RevenueWon } from './KeyFigures'
import { RecentActivity } from './RecentActivity'

export function DashboardPage(): ReactElement {
  const { data: dashboard, dataUpdatedAt, error, refetch } = useDashboard()
  const [isAdding, setIsAdding] = useState(false)

  function content(): ReactElement {
    if (!dashboard) {
      if (!error) return <Loading what="dashboard" />
      return <LoadingFailed what="dashboard" error={error} onRetry={() => void refetch()} />
    }
    if (dashboard.recent_activity.length === 0) {
      return (
        <Empty
          title="Nothing to show yet"
          text="Add a sale you're working on, and your figures, follow-ups and latest activity will show here."
          action={
            <Button size="lg" onClick={() => setIsAdding(true)}>
              <Plus aria-hidden="true" />
              Add deal
            </Button>
          }
        />
      )
    }
    return (
      <div className="grid grid-cols-12 gap-4">
        <RevenueWon dashboard={dashboard} />
        <DealsWon dashboard={dashboard} />
        <OpenPipeline dashboard={dashboard} />
        <Funnel steps={dashboard.funnel} />
        <FollowUps tasks={dashboard.follow_ups} />
        <RecentActivity entries={dashboard.recent_activity} />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        // The day the figures are for, so it's right in a tab that's left open overnight.
        action={dashboard && <p className="self-end text-muted-foreground">{formatWeekday(new Date(dataUpdatedAt))}</p>}
      />
      {dashboard && error && <OutOfDate error={error} />}
      {content()}
      {isAdding && <DealForm record={null} onClose={() => setIsAdding(false)} />}
    </>
  )
}
