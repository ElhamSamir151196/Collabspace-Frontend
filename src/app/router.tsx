import { createBrowserRouter } from 'react-router'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { StatusPage } from './pages/StatusPage'

/**
 * Route tree. Later phases add:
 * - public auth routes (/login, /register, /forgot-password, /reset-password)
 * - a protected layout (top bar) holding every app page, lazy-loaded per feature
 * - an admin-only branch under /admin
 */
export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <StatusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
