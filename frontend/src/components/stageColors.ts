import type { Stage } from '@/lib/stages'

/** Each stage's color. Text on it has a contrast of at least 4.5. */
export const STAGE_COLORS: Record<Stage, string> = {
  New: 'bg-sea-green text-midnight',
  Qualified: 'bg-marigold text-midnight',
  Proposal: 'bg-coral text-midnight',
  Negotiation: 'bg-cerulean-dark text-white',
  Won: 'bg-won text-won-foreground',
  Lost: 'bg-lost text-lost-foreground',
}

/** The same, for a block with no text on it, which doesn't need the darker blue. */
export const STAGE_BLOCK_COLORS: Record<Stage, string> = { ...STAGE_COLORS, Negotiation: 'bg-cerulean' }
