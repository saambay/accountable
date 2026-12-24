import type { RouteObject } from 'react-router'
import { ContactPage } from '@/contacts/ContactPage'
import { ContactsPage } from '@/contacts/ContactsPage'
import { DashboardPage } from '@/dashboard/DashboardPage'
import { DealPage } from '@/deals/DealPage'
import { DealsPage } from '@/deals/DealsPage'
import { OrganizationPage } from '@/organizations/OrganizationPage'
import { OrganizationsPage } from '@/organizations/OrganizationsPage'
import { PipelinePage } from '@/pipeline/PipelinePage'
import { ErrorPage } from './ErrorPage'
import { Layout } from './Layout'
import { NotFoundPage } from './NotFoundPage'

export const routes: RouteObject[] = [
  {
    Component: Layout,
    children: [
      {
        // Inside the layout, so the navigation bar still works when a page breaks.
        ErrorBoundary: ErrorPage,
        children: [
          { path: '/', Component: DashboardPage },
          { path: '/organizations', Component: OrganizationsPage },
          { path: '/organizations/:id', Component: OrganizationPage },
          { path: '/contacts', Component: ContactsPage },
          { path: '/contacts/:id', Component: ContactPage },
          { path: '/deals', Component: DealsPage },
          { path: '/deals/:id', Component: DealPage },
          { path: '/pipeline', Component: PipelinePage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]
