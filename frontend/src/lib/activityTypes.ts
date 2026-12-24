export const ACTIVITY_TYPES = ['Note', 'Call', 'Email'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]
