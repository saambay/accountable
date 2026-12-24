import type { ReactElement } from 'react'
import { formatWebsite } from '@/lib/format'

const style = 'text-cerulean-dark hover:underline'

/** Opens an organization's website in a new tab. */
export function WebsiteLink({ address, className = '' }: { address: string; className?: string }): ReactElement {
  return (
    <a href={address} title={address} target="_blank" rel="noreferrer" className={`${style} ${className}`}>
      {formatWebsite(address)}
    </a>
  )
}

/** Starts an email in the computer's own email program. */
export function EmailLink({ email, className = '' }: { email: string; className?: string }): ReactElement {
  return (
    <a href={`mailto:${email}`} title={email} className={`${style} ${className}`}>
      {email}
    </a>
  )
}
