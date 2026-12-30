import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, test } from 'vitest'
import { formatMoney } from '@/lib/format'
import { DataTable, type Column, type Filter } from './DataTable'

interface Fruit {
  id: number
  name: string
  color: string | null
  size: 'Small' | 'Medium' | 'Large'
  price: number
}

const SIZES = ['Small', 'Medium', 'Large'] as const

const COLUMNS: Column<Fruit>[] = [
  { id: 'name', heading: 'Name', value: (fruit) => fruit.name, width: '25%' },
  { id: 'color', heading: 'Color', value: (fruit) => fruit.color, width: '25%' },
  {
    id: 'size',
    heading: 'Size',
    value: (fruit) => SIZES.indexOf(fruit.size),
    text: (fruit) => fruit.size,
    width: '25%',
  },
  {
    id: 'price',
    heading: 'Price',
    value: (fruit) => fruit.price,
    text: (fruit) => formatMoney(fruit.price),
    width: '25%',
  },
]

const BY_SIZE: Filter<Fruit> = { id: 'size', label: 'Size', options: SIZES, value: (fruit) => fruit.size }

const FRUIT: Fruit[] = [
  { id: 1, name: 'apple', color: 'Red', size: 'Medium', price: 9000 },
  { id: 2, name: 'Banana', color: null, size: 'Medium', price: 12500 },
  { id: 3, name: 'Cherry', color: 'Red', size: 'Small', price: 800 },
  { id: 4, name: 'Melon', color: 'green', size: 'Large', price: 100000 },
]

function manyFruit(count: number): Fruit[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Fruit ${index + 1}`,
    color: null,
    size: 'Small',
    price: index,
  }))
}

type Router = ReturnType<typeof createMemoryRouter>

function openTable({ address = '/fruit', rows = FRUIT }: { address?: string; rows?: Fruit[] } = {}): Router {
  const table = (
    <>
      <Link to="/fruit">All fruit</Link>
      <DataTable
        noun={{ one: 'fruit', many: 'fruit' }}
        rows={rows}
        columns={COLUMNS}
        filter={BY_SIZE}
        actions={(fruit) => <button type="button">Edit {fruit.name}</button>}
      />
    </>
  )
  const router = createMemoryRouter(
    [
      { path: '/fruit', element: table },
      { path: '/elsewhere', element: <p>Elsewhere</p> },
    ],
    { initialEntries: [address] },
  )
  render(<RouterProvider router={router} />)
  return router
}

/** The names in the table, from the top. */
function names(): (string | null | undefined)[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
}

function heading(name: string): HTMLElement {
  return screen.getByRole('columnheader', { name: new RegExp(`^${name}`) })
}

async function sortBy(name: string): Promise<void> {
  await userEvent.click(within(heading(name)).getByRole('button'))
}

function searchBox(): HTMLElement {
  return screen.getByRole('searchbox', { name: 'Search fruit' })
}

test.each([
  ['BAN', ['Banana']],
  ['$12,500', ['Banana']],
  ['12,', ['Banana']],
  ['GREEN', ['Melon']],
  ['medium', ['apple', 'Banana']],
  ['  cherry ', ['Cherry']],
])('searching for %s finds what is shown in any column', async (text, found) => {
  openTable()

  await userEvent.type(searchBox(), text)

  expect(names()).toEqual(found)
})

test('a search that finds nothing says so, and can be cleared', async () => {
  const router = openTable({ address: '/fruit?q=pear&size=Large' })

  expect(screen.getByText('No fruit match your search.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show all fruit' }))

  expect(names()).toHaveLength(4)
  expect(searchBox()).toHaveValue('')
  expect(router.state.location.search).toBe('')
})

test('a heading sorts up, then down, and says which', async () => {
  openTable()
  expect(heading('Price')).not.toHaveAttribute('aria-sort')

  await sortBy('Price')
  expect(names()).toEqual(['Cherry', 'apple', 'Banana', 'Melon'])
  expect(heading('Price')).toHaveAttribute('aria-sort', 'ascending')

  await sortBy('Price')
  expect(names()).toEqual(['Melon', 'Banana', 'apple', 'Cherry'])
  expect(heading('Price')).toHaveAttribute('aria-sort', 'descending')

  await sortBy('Price')
  expect(heading('Price')).toHaveAttribute('aria-sort', 'ascending')

  await sortBy('Name')
  expect(names()).toEqual(['apple', 'Banana', 'Cherry', 'Melon'])
  expect(heading('Price')).not.toHaveAttribute('aria-sort')
})

test('stages and the like sort in their natural order', async () => {
  openTable()

  await sortBy('Size')
  expect(names()).toEqual(['Cherry', 'apple', 'Banana', 'Melon'])
})

test('empty values go last both ways', async () => {
  openTable()

  await sortBy('Color')
  expect(names()).toEqual(['Melon', 'apple', 'Cherry', 'Banana'])
  await sortBy('Color')
  expect(names()).toEqual(['apple', 'Cherry', 'Melon', 'Banana'])
})

test('the filter shows one kind, and all of them again', async () => {
  openTable()
  const filter = screen.getByRole('group', { name: 'Size' })
  expect(within(filter).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')

  await userEvent.click(within(filter).getByRole('button', { name: 'Medium' }))
  expect(names()).toEqual(['apple', 'Banana'])
  expect(within(filter).getByRole('button', { name: 'Medium' })).toHaveAttribute('aria-pressed', 'true')

  await userEvent.click(within(filter).getByRole('button', { name: 'All' }))
  expect(names()).toHaveLength(4)
})

test('there are 25 rows to a page', async () => {
  openTable({ rows: manyFruit(60) })
  expect(names()).toHaveLength(25)
  expect(screen.getByText('1 to 25 of 60 fruit')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute('aria-disabled', 'true')

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

  expect(names()).toEqual(
    manyFruit(60)
      .slice(50)
      .map((fruit) => fruit.name),
  )
  expect(screen.getByText('51 to 60 of 60 fruit')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true')
})

test('one page needs no page buttons', () => {
  openTable({ rows: manyFruit(25) })

  expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument()
  expect(screen.getByText('25 fruit')).toBeInTheDocument()
})

test.each(['99', '0', '-2', '1.5', 'two', ''])('a page number that does not exist (%s) shows one that does', (page) => {
  openTable({ rows: manyFruit(30), address: `/fruit?page=${page}` })

  expect(names()).toHaveLength(page === '99' ? 5 : 25)
})

test('the search, sort, filter and page are kept in the web address', async () => {
  const router = openTable({ rows: manyFruit(60) })
  const address = () => Object.fromEntries(new URLSearchParams(router.state.location.search))

  await userEvent.click(screen.getByRole('button', { name: 'Small' }))
  await sortBy('Price')
  await sortBy('Price')
  await userEvent.type(searchBox(), 'fruit')
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))

  expect(address()).toEqual({ q: 'fruit', size: 'Small', sort: '-price', page: '2' })
})

test('and are read back from it', () => {
  openTable({ rows: [...manyFruit(60), ...FRUIT], address: '/fruit?q=fruit&size=Small&sort=-price&page=2' })

  expect(searchBox()).toHaveValue('fruit')
  expect(heading('Price')).toHaveAttribute('aria-sort', 'descending')
  expect(screen.getByRole('button', { name: 'Small' })).toHaveAttribute('aria-pressed', 'true')
  expect(names()[0]).toBe('Fruit 35')
})

test('an address with a sort or filter that does not exist shows everything', () => {
  openTable({ address: '/fruit?sort=weight&size=Huge' })

  expect(names()).toEqual(['apple', 'Banana', 'Cherry', 'Melon'])
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
})

test('searching, sorting and filtering go back to the first page', async () => {
  const router = openTable({ rows: manyFruit(60), address: '/fruit?page=2' })
  await userEvent.type(searchBox(), 'f')
  expect(router.state.location.search).toBe('?q=f')

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  await sortBy('Name')
  expect(router.state.location.search).toBe('?q=f&sort=name')

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
  await userEvent.click(screen.getByRole('button', { name: 'Small' }))
  expect(router.state.location.search).toBe('?q=f&sort=name&size=Small')
})

test('Back undoes a filter in one step, and leaves the page rather than untyping a search', async () => {
  const router = openTable({ address: '/elsewhere' })
  await router.navigate('/fruit')
  await userEvent.type(await screen.findByRole('searchbox'), 'a')
  await userEvent.click(screen.getByRole('button', { name: 'Medium' }))
  await userEvent.type(searchBox(), 'pp')
  expect(names()).toEqual(['apple'])

  await router.navigate(-1)
  // Going back is drawn when React has time, so the page can still show the filter for a moment.
  await waitFor(() => expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true'))
  expect(searchBox()).toHaveValue('a')

  await router.navigate(-1)
  expect(await screen.findByText('Elsewhere')).toBeInTheDocument()
})

test('a link to the same table without a search clears the search box', async () => {
  openTable({ address: '/fruit?q=apple' })

  await userEvent.click(screen.getByRole('link', { name: 'All fruit' }))

  expect(searchBox()).toHaveValue('')
  expect(names()).toHaveLength(4)
})

test('each row has its own actions', () => {
  openTable()

  const row = screen.getByRole('row', { name: /Cherry/ })
  expect(within(row).getByRole('button', { name: 'Edit Cherry' })).toBeInTheDocument()
})
