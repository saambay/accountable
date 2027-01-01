import type { ReactElement } from 'react'
import { Link } from 'react-router'
import type { Kind } from '@/api/records'

interface RecordLinkProps {
  kind: Kind
  /** Null, like the name, when nothing is linked. */
  id: number | null
  name: string | null
  /** The record that a row is about, rather than one it's linked to. */
  isMain?: boolean
}

/** A record's name, which opens its page. */
export function RecordLink({ kind, id, name, isMain }: RecordLinkProps): ReactElement | null {
  if (id === null) return null
  return (
    <Link to={`/${kind}/${id}`} className={`hover:underline ${isMain ? 'font-semibold' : 'text-cerulean-text'}`}>
      {name}
    </Link>
  )
}
