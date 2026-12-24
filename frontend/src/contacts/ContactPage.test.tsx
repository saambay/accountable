import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { openApp } from '@/test/app'
import { fakeBackend } from '@/test/backend'
import { aContact, aDeal } from '@/test/records'

const PAGE = { ...aContact(), deals: [aDeal()] }

function openContact(page: object = PAGE): void {
  fakeBackend({ 'GET /contacts/1': page, 'GET /contacts/1/timeline': [], 'GET /contacts': [PAGE] })
  openApp('/contacts/1')
}

test('it shows the details, and links to the organization and deals', async () => {
  openContact()

  expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeInTheDocument()
  const details = within(screen.getByRole('region', { name: 'Details' }))
  for (const text of ['Lead', 'Buyer', '555 0100']) expect(details.getByText(text)).toBeInTheDocument()
  expect(details.getByRole('link', { name: 'Northwind Traders' })).toHaveAttribute('href', '/organizations/1')
  expect(details.getByRole('link', { name: 'sam@example.com' })).toHaveAttribute('href', 'mailto:sam@example.com')
  const deals = within(screen.getByRole('region', { name: 'Deals' }))
  expect(deals.getByRole('link', { name: 'Shop refit' })).toHaveAttribute('href', '/deals/1')
})

test('what is not known is shown as none', async () => {
  openContact({ ...PAGE, email: null, phone: null, job_title: null, organization_id: null, organization_name: null })

  const details = within(await screen.findByRole('region', { name: 'Details' }))
  expect(details.getAllByText('None')).toHaveLength(4)
})

test('its name in the table opens it', async () => {
  fakeBackend({ 'GET /contacts': [PAGE], 'GET /contacts/1': PAGE, 'GET /contacts/1/timeline': [] })
  const router = openApp('/contacts')

  expect(await screen.findByRole('link', { name: 'Northwind Traders' })).toHaveAttribute('href', '/organizations/1')
  await userEvent.click(screen.getByRole('link', { name: 'Sam Lee' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Sam Lee' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/contacts/1')
})
