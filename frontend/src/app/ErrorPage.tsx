import type { ReactElement } from 'react'
import { PageHeader } from '@/components/PageHeader'

export function ErrorPage(): ReactElement {
  return (
    <>
      <PageHeader title="Something went wrong" />
      <p className="mb-4 text-base">This page couldn't be shown. If it keeps happening, restart Accountable.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-2xl bg-primary px-5.5 py-3 text-[15px] font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </>
  )
}
