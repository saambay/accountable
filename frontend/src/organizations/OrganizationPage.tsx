import { Plus } from 'lucide-react'
import { useState, type ReactElement } from 'react'
import type { OpenedRecord } from '@/api/records'
import { Fact, Facts } from '@/components/Facts'
import { WebsiteLink } from '@/components/OutsideLink'
import { Panel } from '@/components/Panel'
import { RecordPage } from '@/components/RecordPage'
import { Button } from '@/components/ui/button'
import { ContactForm } from '@/contacts/ContactForm'
import { LinkedContacts } from '@/contacts/LinkedContacts'
import { DealForm } from '@/deals/DealForm'
import { LinkedDeals } from '@/deals/LinkedDeals'
import { formatMoney } from '@/lib/format'
import { organizationDeleteMessage } from './deleteMessage'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage(): ReactElement {
  return (
    <RecordPage
      kind="organizations"
      noun={{ one: 'organization', many: 'organizations' }}
      Form={OrganizationForm}
      deleteMessage={organizationDeleteMessage}
    >
      {(organization) => (
        <>
          <Panel title="Details">
            <Facts>
              <Fact label="Open value">
                <span className="figure text-[28px] leading-tight font-bold">
                  {formatMoney(organization.open_value)}
                </span>
              </Fact>
              <Fact label="Industry">{organization.industry}</Fact>
              <Fact label="Website">{organization.website && <WebsiteLink address={organization.website} />}</Fact>
              <Fact label="Notes">
                {organization.notes && <span className="whitespace-pre-line">{organization.notes}</span>}
              </Fact>
            </Facts>
          </Panel>
          <LinkedRecords organization={organization} />
        </>
      )}
    </RecordPage>
  )
}

function LinkedRecords({ organization }: { organization: OpenedRecord<'organizations'> }): ReactElement {
  const [adding, setAdding] = useState<'contact' | 'deal' | null>(null)
  const close = (): void => setAdding(null)

  const addButton = (what: 'contact' | 'deal'): ReactElement => (
    <Button variant="secondary" onClick={() => setAdding(what)}>
      <Plus aria-hidden="true" />
      Add {what}
    </Button>
  )

  return (
    <div className="space-y-4">
      <LinkedContacts contacts={organization.contacts} action={addButton('contact')} />
      <LinkedDeals deals={organization.deals} action={addButton('deal')} />
      {adding === 'contact' && <ContactForm record={null} organization={organization} onClose={close} />}
      {adding === 'deal' && <DealForm record={null} organization={organization} onClose={close} />}
    </div>
  )
}
