/** The fields of `after` that are different from `before`. */
export function changedFields<Fields extends object>(before: Fields, after: Fields): Partial<Fields> {
  const isChanged = ([field, value]: [string, unknown]) => value !== before[field as keyof Fields]
  return Object.fromEntries(Object.entries(after).filter(isChanged)) as Partial<Fields>
}
