import { z } from 'zod'
import { today } from '@/lib/days'
import { requiredText } from '@/lib/fields'
import { formatMoney } from '@/lib/format'
import { isClosed, STAGES } from '@/lib/stages'

const LARGEST_VALUE = 999_999_999_999
const DOLLARS = /^\$?\s*(\d+|\d{1,3}(,\d{3})+)$/ // 12500, 12,500 or $12,500
const PROBABILITY = 'Enter a whole number from 0 to 100.'

export const dealFields = z
  .object({
    name: requiredText('Name'),
    organization_id: z.number().nullable(),
    contact_id: z.number().nullable(),
    stage: z.enum(STAGES),
    value: requiredText('Value')
      .regex(DOLLARS, 'Enter whole dollars, such as 12,500.')
      .transform((text) => Number(text.replace(/\D/g, '')))
      .refine((value) => value <= LARGEST_VALUE, `Value can't be more than ${formatMoney(LARGEST_VALUE)}.`),
    probability: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, PROBABILITY)
      .transform(Number)
      .refine((probability) => probability <= 100, PROBABILITY),
    close_date: requiredText('Close date'),
  })
  .superRefine(({ stage, close_date }, context) => {
    if (!isClosed(stage) || close_date <= today()) return
    const message = `The close date of a ${stage.toLowerCase()} deal can't be in the future.`
    context.addIssue({ code: 'custom', path: ['close_date'], message })
  })

export type TypedDeal = z.input<typeof dealFields>
export type DealDetails = z.output<typeof dealFields>
