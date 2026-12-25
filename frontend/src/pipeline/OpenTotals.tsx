import type { ReactElement } from 'react'
import { STAGE_COLORS } from '@/components/stageColors'
import { formatMoney } from '@/lib/format'
import { expectedRevenue, totalValue } from '@/lib/revenue'
import { openColumns, openShares, type Board } from './board'

/** The totals of every open deal, and each stage's share of the value. */
export function OpenTotals({ board }: { board: Board }): ReactElement {
  const deals = openColumns(board).flatMap((column) => column.deals)
  return (
    <section aria-label="Open deals" className="rounded-panel bg-card px-6.5 py-5.5">
      <div className="flex flex-wrap gap-x-10 gap-y-3">
        <Total label="Open pipeline" dollars={totalValue(deals)} />
        <Total label="Expected revenue" dollars={expectedRevenue(deals)} />
      </div>
      <ul aria-label="Share of the open value" className="mt-3.5 flex gap-[3px]">
        {openShares(board).map(({ stage, value, percent }) => (
          <li
            key={stage}
            style={{ flexGrow: value }}
            // Wide enough for its name, however small its share is.
            className={`h-16 min-w-28 basis-0 rounded-xl px-3.5 py-[11px] text-[13px] leading-snug ${STAGE_COLORS[stage]}`}
          >
            <span className="block">{stage}</span>
            <span className="figure block text-base leading-snug font-bold">{percent}%</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Total({ label, dollars }: { label: string; dollars: number }): ReactElement {
  return (
    <div>
      <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{label}</h2>
      <div className="figure text-[30px] leading-tight font-bold">{formatMoney(dollars)}</div>
    </div>
  )
}
