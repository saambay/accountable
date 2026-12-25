import type { ReactElement } from 'react'
import type { Month } from '@/api/types'
import { formatMonth } from '@/lib/format'

export const INK = 'var(--color-midnight)'
/** For text in a chart. */
export const CHART_TEXT = { fill: INK, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '-0.03em' }
/** The lines behind the data: Midnight, faint. */
export const FAINT_LINE = 'rgb(7 59 76 / 0.16)'

export interface ChartMonth extends Month {
  /** Such as Jun 2026. The one that isn't over says so. */
  name: string
}

export function withNames(months: Month[]): ChartMonth[] {
  return months.map((month, index) => ({
    ...month,
    name: `${formatMonth(month.month)}${index === months.length - 1 ? ' so far' : ''}`,
  }))
}

/** The place of the highest figure, or the latest of them if some are equal. */
export function highestPlace(figures: number[]): number {
  return figures.lastIndexOf(Math.max(...figures))
}

/** What shows by the pointer, or by the month that the arrow keys are on. */
export function Readout({ month, text }: { month: ChartMonth; text: string }): ReactElement {
  return (
    <div className="rounded-lg bg-midnight px-2.5 py-1.5 text-xs whitespace-nowrap text-white">
      {month.name} <span className="figure font-semibold">{text}</span>
    </div>
  )
}

interface ChartTableProps {
  title: string
  months: ChartMonth[]
  show: (month: Month) => string
}

/** A chart's figures for a screen reader. */
export function ChartTable({ title, months, show }: ChartTableProps): ReactElement {
  return (
    <div className="sr-only">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Won</th>
          </tr>
        </thead>
        <tbody>
          {months.map((month) => (
            <tr key={month.month}>
              <th scope="row">{month.name}</th>
              <td>{show(month)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
