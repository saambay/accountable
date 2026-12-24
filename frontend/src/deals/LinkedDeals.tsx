import type { ReactElement, ReactNode } from 'react'
import type { Deal } from '@/api/types'
import { LateBadge, StageBadge } from '@/components/badges'
import { LinkedList } from '@/components/LinkedList'
import { Panel } from '@/components/Panel'
import { RecordLink } from '@/components/RecordLink'
import { formatDay, formatMoney } from '@/lib/format'

export function LinkedDeals({ deals, action }: { deals: Deal[]; action?: ReactNode }): ReactElement {
  return (
    <Panel title="Deals" action={action}>
      <LinkedList noun={{ one: 'deal', many: 'deals' }} rows={deals}>
        {({ id, name, close_date, is_late, stage, value }) => (
          <>
            <div className="min-w-0">
              <RecordLink kind="deals" id={id} name={name} isMain />
              <div className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                {formatDay(close_date)}
                {is_late && <LateBadge />}
              </div>
            </div>
            <div className="shrink-0 space-y-1 text-right">
              <div className="figure font-semibold">{formatMoney(value)}</div>
              <StageBadge stage={stage} />
            </div>
          </>
        )}
      </LinkedList>
    </Panel>
  )
}
