import type { ReactElement, ReactNode } from 'react'
import type { Noun } from './DataTable'

interface LinkedListProps<Row> {
  noun: Noun
  rows: Row[]
  children: (row: Row) => ReactNode
}

/** The records linked to the one whose page is open. */
export function LinkedList<Row extends { id: number }>({ noun, rows, children }: LinkedListProps<Row>): ReactElement {
  if (rows.length === 0) return <p className="pb-1 text-muted-foreground">No {noun.many} yet.</p>
  return (
    <ul className="-mx-3 [overflow-wrap:anywhere]">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-center justify-between gap-4 rounded-2xl px-3 py-2.5 hover:bg-background/70"
        >
          {children(row)}
        </li>
      ))}
    </ul>
  )
}
