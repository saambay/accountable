import type { ReactElement } from 'react'
import { Bar, BarChart, LabelList, Tooltip, usePlotArea, XAxis, YAxis } from 'recharts'
import type { Month } from '@/api/types'
import { plural } from '@/lib/format'
import { CHART_TEXT, ChartTable, FAINT_LINE, INK, Readout, withNames, type ChartMonth } from './chartParts'

const TITLE = 'Deals won per month'
// The least room a month needs for its name. With less, it gets its first letter.
const NAME_WIDTH = 27
// So that numbers of three digits don't run into each other.
const SMALL_TEXT = 9

export function DealsWonChart({ months }: { months: Month[] }): ReactElement {
  const named = withNames(months)
  const hasLongNumbers = months.some(({ deals_won }) => deals_won > 99)

  return (
    <>
      <BarChart
        responsive
        data={named}
        title={TITLE}
        className="mt-1.5 -mb-1.5 h-[226px] w-full"
        margin={{ top: 26, right: 0, bottom: 0, left: 0 }}
        barCategoryGap="19%"
      >
        <XAxis dataKey="name" interval={0} tick={<MonthTick />} tickLine={false} axisLine={{ stroke: FAINT_LINE }} />
        <YAxis hide domain={[0, 'dataMax']} />
        <Tooltip
          cursor={{ fill: INK, fillOpacity: 0.08, stroke: 'none' }}
          isAnimationActive={false}
          content={({ active, payload }) => {
            const month = payload[0]?.payload as ChartMonth | undefined
            return active && month ? <Readout month={month} text={`${month.deals_won} won`} /> : null
          }}
        />
        <Bar dataKey="deals_won" fill={INK} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
          <LabelList
            dataKey="deals_won"
            position="top"
            offset={6}
            {...CHART_TEXT}
            fontWeight={600}
            {...(hasLongNumbers && { fontSize: SMALL_TEXT })}
          />
        </Bar>
      </BarChart>
      <ChartTable title={TITLE} months={named} show={({ deals_won }) => plural(deals_won, 'deal')} />
    </>
  )
}

/** Recharts fills in the place and the month. */
function MonthTick({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }): ReactElement {
  const plot = usePlotArea()
  const hasRoom = plot !== undefined && plot.width / 12 >= NAME_WIDTH
  return (
    <text x={x} y={y} dy={10} textAnchor="middle" style={CHART_TEXT}>
      {payload?.value.slice(0, hasRoom ? 3 : 1)}
    </text>
  )
}
