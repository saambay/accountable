import { z } from 'zod'

// These catch slips while someone is typing. The backend checks everything again, and decides.

export function requiredText(label: string) {
  return z.string().trim().min(1, `${label} is required.`)
}

/** A box left blank means there's nothing to save. */
function blankToNull(text: string): string | null {
  return text || null
}

export const optionalText = z.string().trim().transform(blankToNull)

export const website = z
  .string()
  .trim()
  .refine((text) => !text || isWebsite(text), 'Enter a web address, such as acme.com.')
  .transform(blankToNull)

export const email = z
  .string()
  .trim()
  .refine(
    (text) => !text || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text),
    'Enter an email address, such as sam@example.com.',
  )
  .transform(blankToNull)

function isWebsite(text: string): boolean {
  const address = /^https?:\/\//i.test(text) ? text : `https://${text}`
  if (/\s/.test(address) || !URL.canParse(address)) return false
  const { hostname, username } = new URL(address)
  return hostname.includes('.') && !username
}
