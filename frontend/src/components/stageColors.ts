import type { Stage } from '@/lib/stages'

/** Each stage's color. Text on it has a contrast of at least 4.5. */
export const STAGE_COLORS: Record<Stage, string> = {
  New: 'bg-sea-green',
  Qualified: 'bg-marigold',
  Proposal: 'bg-coral',
  Negotiation: 'bg-cerulean-dark text-white',
  Won: 'bg-midnight text-white',
  Lost: 'bg-sea-mist',
}

/** The same, for a block with no text on it, which doesn't need the darker blue. */
export const STAGE_BLOCK_COLORS: Record<Stage, string> = { ...STAGE_COLORS, Negotiation: 'bg-cerulean' }
