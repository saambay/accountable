export const STATUSES = ['Lead', 'Qualified', 'Customer'] as const
export type Status = (typeof STATUSES)[number]
