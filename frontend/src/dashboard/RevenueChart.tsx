import type { ReactElement } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts'
import type { Month } from '@/api/types'
import { formatAxisMoney, formatMoney } from '@/lib/format'
import {
  CHART_TEXT,
  ChartTable,
  FAINT_LINE,
  highestPlace,
  INK,
  Readout,
  withNames,
  type ChartMonth,
} from './chartParts'

const TITLE = 'Revenue won per month'
// The top of the scale when nothing has been won, so that it doesn't run from $0 to $0.
const EMPTY_SCALE = 1000
const DOT = { r: 5, fill: INK, stroke: 'var(--color-sea-green)', strokeWidth: 2 }
// Recharts would leave out a dot that rounding puts a hair outside the chart.
const ALWAYS_SHOWN = { ifOverflow: 'visible' } as const

export function RevenueChart({ months }: { months: Month[] }): ReactElement {
  const named = withNames(months)
  const place = highestPlace(months.map(({ revenue }) => revenue))
  const highest = named[place]
  const latest = named.at(-1)
  const hasRevenue = highest !== undefined && highest.revenue > 0

  return (
    <>
      <AreaChart
        responsive
        data={named}
        title={TITLE}
        className="mt-1.5 -mb-1.5 h-[226px] w-full"
        margin={{ top: 26, right: 20, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={FAINT_LINE} />
        <XAxis
          dataKey="name"
          tickFormatter={(name: string) => name.slice(0, 3)}
          interval={0}
          tick={CHART_TEXT}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          width="auto"
          domain={[0, hasRevenue ? 'auto' : EMPTY_SCALE]}
          allowDecimals={false}
          tickFormatter={formatAxisMoney}
          tick={CHART_TEXT}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ stroke: INK, strokeOpacity: 0.4 }}
          isAnimationActive={false}
          content={({ active, payload }) => {
            const month = payload[0]?.payload as ChartMonth | undefined
            return active && month ? <Readout month={month} text={formatMoney(month.revenue)} /> : null
          }}
        />
        <Area
          dataKey="revenue"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={INK}
          fillOpacity={0.1}
          activeDot={DOT}
          isAnimationActive={false}
        />
        {latest && <ReferenceDot x={latest.name} y={latest.revenue} {...DOT} {...ALWAYS_SHOWN} />}
        {hasRevenue && (
          <ReferenceDot
            x={highest.name}
            y={highest.revenue}
            {...DOT}
            {...ALWAYS_SHOWN}
            label={<HighestLabel text={formatMoney(highest.revenue)} anchor={anchorAt(place, months.length)} />}
          />
        )}
      </AreaChart>
      <ChartTable title={TITLE} months={named} show={({ revenue }) => formatMoney(revenue)} />
    </>
  )
}

type Anchor = 'start' | 'middle' | 'end'

/** Keeps a label over the first month clear of the scale, and one over the last inside the chart. */
function anchorAt(place: number, count: number): Anchor {
  if (place === 0) return 'start'
  return place === count - 1 ? 'end' : 'middle'
}

interface HighestLabelProps {
  text: string
  anchor: Anchor
  /** The box around the dot, which Recharts fills in. */
  viewBox?: { x: number; y: number; width: number }
}

function HighestLabel({ text, anchor, viewBox }: HighestLabelProps): ReactElement | null {
  if (!viewBox) return null
  return (
    <text
      x={viewBox.x + viewBox.width / 2}
      y={viewBox.y - 8}
      textAnchor={anchor}
      style={{ ...CHART_TEXT, fontSize: 12, fontWeight: 600 }}
    >
      {text}
    </text>
  )
}
