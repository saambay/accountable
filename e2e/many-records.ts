import { DatabaseSync } from 'node:sqlite'

export const MANY = 5000

const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']
const PROBABILITIES = [10, 25, 50, 75, 100, 0]
const STATUSES = ['Lead', 'Qualified', 'Customer']
const INDUSTRIES = ['Software', 'Retail', 'Healthcare', 'Legal', 'Construction', 'Logistics']
const TYPES = ['Note', 'Call', 'Email']
const DAY = 24 * 60 * 60 * 1000

/** Replaces what's in a database with this many of each record, spread over every stage and status. */
export function loadManyRecords(database: string, count = MANY): void {
  const file = new DatabaseSync(database)
  file.exec('PRAGMA foreign_keys = ON; BEGIN IMMEDIATE')
  for (const table of ['activities', 'events', 'deals', 'contacts', 'organizations']) file.exec(`DELETE FROM ${table}`)

  const insert = (table: string, columns: string) =>
    file.prepare(`INSERT INTO ${table} (${columns}) VALUES (${columns.replaceAll(/\w+/g, '?')})`)
  const times = 'created_at, updated_at'
  const organization = insert('organizations', `id, name, website, industry, ${times}`)
  const contact = insert('contacts', `id, name, email, phone, job_title, organization_id, status, ${times}`)
  const deal = insert(
    'deals',
    `id, name, organization_id, contact_id, stage, value, probability, close_date, position, ${times}`,
  )
  const event = insert('events', 'kind, deal_id, from_value, to_value, occurred_at')
  const activity = insert('activities', `type, contact_id, deal_id, description, occurred_at, follow_up_date, ${times}`)

  for (let id = 1; id <= count; id++) {
    const now = moment(-(id % 700))
    const stage = id % STAGES.length
    const isClosed = stage > 3
    organization.run(id, `Organization ${id}`, `https://company${id}.example.com`, pick(INDUSTRIES, id), now, now)
    contact.run(
      id,
      `Contact ${id}`,
      `contact${id}@example.com`,
      `+1 555 ${id}`,
      'Buyer',
      id,
      pick(STATUSES, id),
      now,
      now,
    )
    const closeDate = moment(isClosed ? -(id % 700) : (id % 100) - 5).slice(0, 10)
    const value = 1000 + ((id * 137) % 90_000)
    deal.run(id, `Deal ${id}`, id, id, STAGES[stage]!, value, PROBABILITIES[stage]!, closeDate, id, now, now)
    event.run('deal_added', id, null, 'New', now)
    if (stage > 0) event.run('stage_changed', id, 'New', STAGES[stage]!, now)
    const onDeal = id % 2 === 0
    const followUp = moment((id % 60) - 20).slice(0, 10)
    activity.run(
      pick(TYPES, id),
      onDeal ? null : id,
      onDeal ? id : null,
      `Talked about order ${id}`,
      now,
      followUp,
      now,
      now,
    )
  }
  file.exec('COMMIT')
  file.close()
}

function pick(options: string[], place: number): string {
  return options[place % options.length]!
}

/** A time this many days from now, as the app saves it. */
function moment(days: number): string {
  return new Date(Date.now() + days * DAY - 60_000).toISOString().replace('T', ' ').replace('Z', '000')
}
