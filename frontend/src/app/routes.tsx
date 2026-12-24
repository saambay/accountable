import type { RouteObject } from 'react-router'
import { ContactsPage } from '@/contacts/ContactsPage'
import { DashboardPage } from '@/dashboard/DashboardPage'
import { DealsPage } from '@/deals/DealsPage'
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
          { path: '/contacts', Component: ContactsPage },
          { path: '/deals', Component: DealsPage },
          { path: '/pipeline', Component: PipelinePage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]
