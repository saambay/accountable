import { expect, test } from 'vitest'
import { changedFields } from './changes'

test('only the fields that are different are kept', () => {
  const before: { name: string; website: string | null; value: number } = { name: 'Acme', website: null, value: 0 }

  expect(changedFields(before, { name: 'Acme', website: 'acme.com', value: 0 })).toEqual({ website: 'acme.com' })
  expect(changedFields(before, { name: 'Acme', website: null, value: 0 })).toEqual({})
  expect(changedFields<{ industry: string | null }>({ industry: 'Retail' }, { industry: null })).toEqual({
    industry: null,
  })
})
