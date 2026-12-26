import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useMemo, type ReactElement, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/format'
import { useTableAddress, type Sort } from './tableAddress'
import { TablePages } from './TablePages'
import { TableToolbar } from './TableToolbar'

const ROWS_PER_PAGE = 25

export interface Noun {
  one: string
  many: string
}

export interface Column<Row> {
  id: string
  heading: string
  /** What the column sorts by. Empty values go last. */
  value: (row: Row) => string | number | null
  /** What the column shows, which is also what a search looks in. The value, if this is left out. */
  text?: (row: Row) => string
  /** How the text is shown, if it's more than plain text. */
  cell?: (row: Row) => ReactNode
  align?: 'right'
  width: string
}

/** Shows one kind of row at a time. Its id is also that of the column it filters. */
export interface Filter<Row> {
  id: string
  label: string
  options: readonly string[]
  value: (row: Row) => string
}

interface DataTableProps<Row> {
  noun: Noun
  rows: Row[]
  columns: Column<Row>[]
  filter?: Filter<Row>
  actions: (row: Row) => ReactNode
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const inEnglish = new Intl.Collator('en', { sensitivity: 'base', numeric: true })

export function DataTable<Row extends { id: number }>({
  noun,
  rows,
  columns,
  filter,
  actions,
}: DataTableProps<Row>): ReactElement {
  const address = useTableAddress(filter?.id ?? '')
  const chosen = filter?.options.find((option) => option === address.filter) ?? null
  const sort = columns.some((column) => column.id === address.sort?.column) ? address.sort : null

  const found = useFoundRows({ rows, columns, filter, chosen, sort, search: address.search })
  const pageCount = Math.max(1, Math.ceil(found.length / ROWS_PER_PAGE))
  // After a delete or a search, the page in the address may no longer exist.
  const page = Math.min(address.page, pageCount)
  const first = (page - 1) * ROWS_PER_PAGE
  const shown = found.slice(first, first + ROWS_PER_PAGE)

  return (
    <section aria-label={noun.many} className="rounded-panel bg-card p-5">
      <TableToolbar
        noun={noun}
        typed={address.typed}
        onSearch={address.setSearch}
        filter={filter}
        chosen={chosen}
        onFilter={address.setFilter}
      />
      {found.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-base">No {noun.many} match your search.</p>
          <Button variant="secondary" onClick={address.clear}>
            Show all {noun.many}
          </Button>
        </div>
      ) : (
        <table className="w-full table-fixed border-separate border-spacing-0">
          <thead>
            <tr>
              {columns.map((column) => (
                <Heading key={column.id} column={column} sort={sort} onSort={address.setSort} />
              ))}
              <th scope="col" className="w-22 rounded-r-2xl bg-background">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} className="group">
                {columns.map((column) => (
                  <td key={column.id} className={cellStyle(column)}>
                    {column.cell?.(row) ?? shownText(column, row)}
                  </td>
                ))}
                <td className="rounded-r-2xl text-right whitespace-nowrap group-hover:bg-background/70">
                  {actions(row)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <TablePages
        summary={summary(found.length, first, shown.length, noun)}
        page={page}
        pageCount={pageCount}
        onPage={address.setPage}
      />
    </section>
  )
}

interface HeadingProps<Row> {
  column: Column<Row>
  sort: Sort | null
  onSort: (sort: Sort) => void
}

function Heading<Row>({ column, sort, onSort }: HeadingProps<Row>): ReactElement {
  const isSorted = sort?.column === column.id
  const down = isSorted && sort.down
  const Arrow = isSorted ? (down ? ArrowDown : ArrowUp) : ChevronsUpDown
  return (
    <th
      scope="col"
      aria-sort={isSorted ? (down ? 'descending' : 'ascending') : undefined}
      style={{ width: column.width }}
      className="bg-background p-1 first:rounded-l-2xl"
    >
      <button
        type="button"
        onClick={() => onSort({ column: column.id, down: isSorted && !down })}
        className={`flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold whitespace-nowrap hover:bg-card ${
          column.align === 'right' ? 'flex-row-reverse' : ''
        } ${isSorted ? 'text-foreground' : 'text-muted-foreground'}`}
      >
        {column.heading}
        <Arrow aria-hidden="true" className="size-3.5 shrink-0" />
      </button>
    </th>
  )
}

interface Wanted<Row> extends Pick<DataTableProps<Row>, 'rows' | 'columns' | 'filter'> {
  search: string
  chosen: string | null
  sort: Sort | null
}

/** The rows that match the search and filter, in order. */
function useFoundRows<Row extends { id: number }>({ rows, columns, filter, search, chosen, sort }: Wanted<Row>): Row[] {
  const definitions = useMemo(() => columns.map((column) => define(column, filter)), [columns, filter])
  const byId = useMemo(() => new Map(columns.map((column) => [column.id, column])), [columns])
  const table = useTable<typeof features, Row>({
    features,
    columns: definitions,
    data: rows,
    state: {
      globalFilter: search.trim().toLowerCase(),
      columnFilters: filter && chosen ? [{ id: filter.id, value: chosen }] : [],
      sorting: sort ? [{ id: sort.column, desc: sort.down }] : [],
    },
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, columnId, text: string) => {
      const column = byId.get(columnId)
      return column !== undefined && shownText(column, row.original).toLowerCase().includes(text)
    },
  })
  return table.getRowModel().rows.map((row) => row.original)
}

function define<Row extends { id: number }>(
  column: Column<Row>,
  filter: Filter<Row> | undefined,
): ColumnDef<typeof features, Row> {
  return {
    id: column.id,
    accessorFn: (row) => column.value(row) ?? undefined,
    sortUndefined: 'last',
    sortFn: (a, b, id) => compare(a.getValue(id), b.getValue(id)),
    filterFn: (row, _id, chosen) => filter?.value(row.original) === chosen,
  }
}

function compare(a: string | number, b: string | number): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : inEnglish.compare(String(a), String(b))
}

function shownText<Row>(column: Column<Row>, row: Row): string {
  return column.text ? column.text(row) : String(column.value(row) ?? '')
}

function cellStyle({ align }: Column<never>): string {
  const side = align === 'right' ? 'text-right' : ''
  return `px-3.5 py-3 align-middle [overflow-wrap:anywhere] first:rounded-l-2xl group-hover:bg-background/70 ${side}`
}

function summary(found: number, first: number, shown: number, noun: Noun): string {
  const all = plural(found, noun.one, noun.many)
  return found > ROWS_PER_PAGE ? `${first + 1} to ${first + shown} of ${all}` : all
}
