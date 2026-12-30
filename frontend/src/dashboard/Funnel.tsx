import type { ReactElement } from 'react'
import type { FunnelStep } from '@/api/types'
import { STAGE_BLOCK_COLORS } from '@/components/stageColors'
import { formatMoney } from '@/lib/format'
import { Tile } from './Tile'

// The highest block, as a share of the space. The rest is for the labels above it.
const HIGHEST = 76

/** Descending blocks, each as high as the value that reached its stage. */
export function Funnel({ steps }: { steps: FunnelStep[] }): ReactElement {
  const all = steps[0]?.value ?? 0

  return (
    <Tile title="Sales funnel" className="col-span-5 bg-card">
      <p className="text-[13px] text-muted-foreground">
        The value that reached each stage, and the share that carried on
      </p>
      <ol className="mt-3.5 grid max-h-[640px] min-h-[340px] grow grid-cols-5 gap-1.5">
        {steps.map(({ stage, value, share }) => (
          <li key={stage} className="@container flex min-w-0 flex-col justify-end">
            <span className="text-xs font-semibold @min-[85px]:text-[13px]">{stage}</span>
            <span className="figure text-xs font-semibold [overflow-wrap:anywhere] @min-[85px]:text-sm">
              {formatMoney(value)}
            </span>
            <span className="mb-1.5 text-[11.5px] text-muted-foreground">
              {share === null ? 'All deals' : `${share}%`}
              {/* Said above the funnel too, for when there's no room for it here. */}
              {share !== null && <span className="sr-only @min-[85px]:not-sr-only"> carried on</span>}
            </span>
            <span
              aria-hidden="true"
              style={{ height: `${all && (value / all) * HIGHEST}%` }}
              className={`block shrink-0 rounded-t-[14px] ${STAGE_BLOCK_COLORS[stage]}`}
            />
          </li>
        ))}
      </ol>
    </Tile>
  )
}
