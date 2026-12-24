import { useState } from 'react'
import { NavigationType, useLocation, useNavigationType, useSearchParams } from 'react-router'

const FIRST_PAGE = 1

// React Router normally draws an address change when it has time. Then a click followed quickly by
// typing would start from the old address, and lose what the click did.
const AT_ONCE = { flushSync: true }

export interface Sort {
  column: string
  down: boolean
}

interface TableAddress {
  /** What's in the search box, which can be a moment ahead of the web address. */
  typed: string
  search: string
  sort: Sort | null
  filter: string | null
  page: number
  setSearch: (text: string) => void
  setSort: (sort: Sort) => void
  setFilter: (value: string | null) => void
  setPage: (page: number) => void
  clear: () => void
}

/** A table's search, sort, filter and page, kept in the web address so they survive a refresh and Back. */
export function useTableAddress(filterName: string): TableAddress {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const [typed, setTyped] = useTyped(search)

  /** Anything that changes which rows there are starts again from the first page. */
  function change(name: string, value: string | null, replace = false): void {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { ...AT_ONCE, replace, preventScrollReset: true })
  }

  return {
    typed,
    search,
    sort: readSort(params.get('sort')),
    filter: params.get(filterName),
    page: readPage(params.get('page')),
    setSearch: (text) => {
      setTyped(text)
      // Replacing means that Back doesn't go through a search letter by letter.
      change('q', text, true)
    },
    setSort: ({ column, down }) => change('sort', `${down ? '-' : ''}${column}`),
    setFilter: (value) => change(filterName, value),
    setPage: (page) => {
      const next = new URLSearchParams(params)
      next.set('page', String(page))
      setParams(next, { ...AT_ONCE, preventScrollReset: true })
    },
    clear: () => setParams({}, { ...AT_ONCE, preventScrollReset: true }),
  }
}

/**
 * React Router updates the address just after each key, too late for a text box to follow it.
 * So the box keeps its own text, and takes the address's only when something other than typing changed it.
 */
function useTyped(search: string): [string, (text: string) => void] {
  const { key } = useLocation()
  const wasTyped = useNavigationType() === NavigationType.Replace
  const [typed, setTyped] = useState(search)
  const [seenKey, setSeenKey] = useState(key)
  if (key !== seenKey) {
    setSeenKey(key)
    if (!wasTyped) setTyped(search)
  }
  return [typed, setTyped]
}

function readSort(text: string | null): Sort | null {
  if (!text) return null
  const down = text.startsWith('-')
  return { column: down ? text.slice(1) : text, down }
}

function readPage(text: string | null): number {
  const page = Number(text)
  return Number.isInteger(page) && page >= FIRST_PAGE ? page : FIRST_PAGE
}
