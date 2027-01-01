import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'

export function NotFoundPage(): ReactElement {
  return (
    <>
      <PageHeader title="Page not found" />
      <p className="mb-4 text-base">There's nothing at this address.</p>
      <Link to="/" className="text-base font-semibold text-cerulean-text hover:underline">
        Go to the dashboard
      </Link>
    </>
  )
}
