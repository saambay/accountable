import { Search } from 'lucide-react'
import type { ReactElement } from 'react'
import { Input } from '@/components/ui/input'
import type { Filter, Noun } from './DataTable'

interface TableToolbarProps<Row> {
  noun: Noun
  typed: string
  onSearch: (text: string) => void
  filter?: Filter<Row>
  chosen: string | null
  onFilter: (value: string | null) => void
}

export function TableToolbar<Row>({
  noun,
  typed,
  onSearch,
  filter,
  chosen,
  onFilter,
}: TableToolbarProps<Row>): ReactElement {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <div className="relative w-80 shrink-0">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={`Search ${noun.many}`}
          placeholder={`Search ${noun.many}`}
          value={typed}
          onChange={(event) => onSearch(event.target.value)}
          className="pl-10.5"
        />
      </div>
      {filter && (
        <div role="group" aria-label={filter.label} className="flex gap-1 rounded-2xl bg-background p-1">
          {[null, ...filter.options].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === chosen}
              onClick={() => onFilter(option)}
              className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:bg-card aria-pressed:bg-chosen aria-pressed:font-semibold aria-pressed:text-chosen-foreground"
            >
              {option ?? 'All'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
