import type { Deal } from '@/api/types'

export function totalValue(deals: Pick<Deal, 'value'>[]): number {
  return deals.reduce((total, { value }) => total + value, 0)
}

/**
 * Each value times its probability, added up and then rounded to the nearest dollar.
 * Whole numbers all the way, with halves rounded up, to match backend/app/stages.py.
 */
export function expectedRevenue(deals: Pick<Deal, 'value' | 'probability'>[]): number {
  const hundredths = deals.reduce((total, { value, probability }) => total + value * probability, 0)
  return Math.floor((hundredths + 50) / 100)
}
