import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { RouteErrorPage } from './pages/RouteErrorPage'

/** Developer-only pages; left out of production builds. */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'dev/ui',
        lazy: async () => ({ Component: (await import('./pages/dev/UiKitPage')).UiKitPage }),
      },
      {
        path: 'dev/status',
        lazy: async () => ({ Component: (await import('./pages/StatusPage')).StatusPage }),
      },
    ]
  : []

/**
 * Route tree. Later phases add the public auth routes (/login, /register ...),
 * the auth / role guards around the layout, and lazy-load each feature's pages.
 */
export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <PlaceholderPage title="Dashboard" phase={3} /> },
          { path: 'projects/*', element: <PlaceholderPage title="Projects" phase={4} /> },
          { path: 'tasks', element: <PlaceholderPage title="Tasks" phase={5} /> },
          { path: 'profile/*', element: <PlaceholderPage title="Profile" phase={6} /> },
          { path: 'chats/*', element: <PlaceholderPage title="Chats" phase={7} /> },
          { path: 'notifications', element: <PlaceholderPage title="Notifications" phase={8} /> },
          { path: 'search', element: <PlaceholderPage title="Search" phase={8} /> },
          { path: 'meetings/*', element: <PlaceholderPage title="Meetings" phase={9} /> },
          { path: 'reports', element: <PlaceholderPage title="Reports" phase={10} /> },
          { path: 'ai/*', element: <PlaceholderPage title="AI Assistant" phase={11} /> },
          { path: 'admin/*', element: <PlaceholderPage title="Admin" phase={11} /> },
          ...devRoutes,
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
