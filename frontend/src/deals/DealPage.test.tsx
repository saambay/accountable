import { screen, within, type BoundFunctions, type queries } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Deal } from '@/api/types'
import { openApp } from '@/test/app'
import { fakeBackend } from '@/test/backend'
import { aDeal } from '@/test/records'

async function openDeal(details: Partial<Deal> = {}): Promise<BoundFunctions<typeof queries>> {
  fakeBackend({ 'GET /deals/1': aDeal(details), 'GET /deals/1/timeline': [] })
  openApp('/deals/1')
  return within(await screen.findByRole('region', { name: 'Details' }))
}

test('it shows the details, and links to the organization and main contact', async () => {
  const details = await openDeal()

  expect(screen.getByRole('heading', { level: 1, name: 'Shop refit' })).toBeInTheDocument()
  for (const text of ['Proposal', '$12,500', '60%', 'Aug 1, 2026']) expect(details.getByText(text)).toBeInTheDocument()
  expect(details.getByRole('link', { name: 'Northwind Traders' })).toHaveAttribute('href', '/organizations/1')
  expect(details.getByRole('link', { name: 'Sam Lee' })).toHaveAttribute('href', '/contacts/1')
  expect(details.queryByText('Late')).not.toBeInTheDocument()
})

test('a late one says so', async () => {
  const details = await openDeal({ is_late: true })

  expect(details.getByText('Late')).toBeInTheDocument()
})

test.each([
  ['Proposal', 'Expected to close'],
  ['Won', 'Closed'],
  ['Lost', 'Closed'],
] as const)('the date of a deal at %s is called "%s"', async (stage, label) => {
  const details = await openDeal({ stage })

  expect(details.getByText(label)).toBeInTheDocument()
})

test('its names in the table open their pages', async () => {
  fakeBackend({ 'GET /deals': [aDeal()] })
  openApp('/deals')

  expect(await screen.findByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
  expect(screen.getByRole('link', { name: 'Northwind Traders' })).toHaveAttribute('href', '/organizations/1')
  expect(screen.getByRole('link', { name: 'Sam Lee' })).toHaveAttribute('href', '/contacts/1')
})
