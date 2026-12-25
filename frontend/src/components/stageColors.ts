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
