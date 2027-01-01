import type { ReactElement } from 'react'
import type { Dashboard } from '@/api/types'
import { formatMoney, plural } from '@/lib/format'
import { DealsWonChart } from './DealsWonChart'
import { FittedFigure } from './FittedFigure'
import { RevenueChart } from './RevenueChart'
import { Tile, Titled } from './Tile'

interface KeyFigureProps {
  dashboard: Dashboard
}

export function RevenueWon({ dashboard }: KeyFigureProps): ReactElement {
  return (
    <Tile title="Revenue won this month" className="col-span-6 bg-sea-green text-midnight">
      <FittedFigure text={formatMoney(dashboard.revenue_this_month)} size={50} />
      <RevenueChart months={dashboard.months} />
    </Tile>
  )
}

export function DealsWon({ dashboard }: KeyFigureProps): ReactElement {
  return (
    <Tile title="Deals won this month" className="col-span-3 bg-marigold text-midnight">
      <FittedFigure text={dashboard.deals_won_this_month.toLocaleString('en-US')} size={50} />
      <DealsWonChart months={dashboard.months} />
    </Tile>
  )
}

export function OpenPipeline({ dashboard }: KeyFigureProps): ReactElement {
  return (
    <div className="col-span-3 flex min-w-0 flex-col justify-between gap-6 rounded-panel bg-coral px-6.5 py-6 text-midnight">
      <div>
        <Titled title="Open pipeline">
          <FittedFigure text={formatMoney(dashboard.open_value)} size={34} />
          <p>
            {plural(dashboard.open_deals, 'deal')}, {dashboard.late_deals.toLocaleString('en-US')} late
          </p>
        </Titled>
      </div>
      <div>
        <Titled title="Expected revenue">
          <FittedFigure text={formatMoney(dashboard.expected_revenue)} size={34} />
          <p>Each deal's value times its probability</p>
        </Titled>
      </div>
    </div>
  )
}
