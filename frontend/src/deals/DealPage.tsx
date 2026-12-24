import type { ReactElement } from 'react'
import { Timeline } from '@/activities/Timeline'
import { LateBadge, StageBadge } from '@/components/badges'
import { Fact, Facts } from '@/components/Facts'
import { Panel } from '@/components/Panel'
import { RecordLink } from '@/components/RecordLink'
import { RecordPage } from '@/components/RecordPage'
import { formatDay, formatMoney } from '@/lib/format'
import { isClosed } from '@/lib/stages'
import { DealForm } from './DealForm'
import { dealDeleteMessage } from './deleteMessage'

export function DealPage(): ReactElement {
  return (
    <RecordPage kind="deals" noun={{ one: 'deal', many: 'deals' }} Form={DealForm} deleteMessage={dealDeleteMessage}>
      {(deal) => (
        <>
          <Panel title="Details">
            <Facts>
              <Fact label="Value">
                <span className="figure text-[28px] leading-tight font-bold">{formatMoney(deal.value)}</span>
              </Fact>
              <Fact label="Stage">
                <StageBadge stage={deal.stage} />
              </Fact>
              <Fact label="Probability of close">
                <span className="figure">{deal.probability}%</span>
              </Fact>
              <Fact label={isClosed(deal.stage) ? 'Closed' : 'Expected to close'}>
                <span className="flex items-center gap-2">
                  <span>{formatDay(deal.close_date)}</span>
                  {deal.is_late && <LateBadge />}
                </span>
              </Fact>
              <Fact label="Organization">
                {deal.organization_id && (
                  <RecordLink kind="organizations" id={deal.organization_id} name={deal.organization_name} />
                )}
              </Fact>
              <Fact label="Main contact">
                {deal.contact_id && <RecordLink kind="contacts" id={deal.contact_id} name={deal.contact_name} />}
              </Fact>
            </Facts>
          </Panel>
          <Timeline owner={{ kind: 'deals', id: deal.id }} />
        </>
      )}
    </RecordPage>
  )
}
