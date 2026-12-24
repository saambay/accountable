import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { routes } from './app/routes'
import './theme.css'

const container = document.getElementById('root')
if (!container) throw new Error('index.html has no element with the id "root"')

const router = createBrowserRouter(routes)

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
