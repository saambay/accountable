import type { ReactElement } from 'react'
import { Timeline } from '@/activities/Timeline'
import { StatusBadge } from '@/components/badges'
import { Fact, Facts } from '@/components/Facts'
import { EmailLink } from '@/components/OutsideLink'
import { Panel } from '@/components/Panel'
import { RecordLink } from '@/components/RecordLink'
import { RecordPage } from '@/components/RecordPage'
import { LinkedDeals } from '@/deals/LinkedDeals'
import { ContactForm } from './ContactForm'
import { contactDeleteMessage } from './deleteMessage'

export function ContactPage(): ReactElement {
  return (
    <RecordPage
      kind="contacts"
      noun={{ one: 'contact', many: 'contacts' }}
      Form={ContactForm}
      deleteMessage={contactDeleteMessage}
    >
      {({ id, status, job_title, organization_id, organization_name, email, phone, deals }) => (
        <>
          <div className="space-y-4">
            <Panel title="Details">
              <Facts>
                <Fact label="Status">
                  <StatusBadge status={status} />
                </Fact>
                <Fact label="Organization">
                  {organization_id && <RecordLink kind="organizations" id={organization_id} name={organization_name} />}
                </Fact>
                <Fact label="Job title">{job_title}</Fact>
                <Fact label="Email">{email && <EmailLink email={email} />}</Fact>
                <Fact label="Phone">{phone}</Fact>
              </Facts>
            </Panel>
            <LinkedDeals deals={deals} />
          </div>
          <Timeline owner={{ kind: 'contacts', id }} />
        </>
      )}
    </RecordPage>
  )
}
