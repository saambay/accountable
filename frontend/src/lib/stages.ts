export const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const
export type Stage = (typeof STAGES)[number]

// These match backend/app/stages.py, which decides. Here they're only for the form's preview.
export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
}

export function isClosed(stage: Stage): boolean {
  return stage === 'Won' || stage === 'Lost'
}
