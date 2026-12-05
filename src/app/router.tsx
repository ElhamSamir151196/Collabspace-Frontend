import { createBrowserRouter } from 'react-router'
import type { RouteObject } from 'react-router'
import { GuestOnly, RequireAuth, RequirePermission, SessionGate } from './guards'
import { AppLayout } from './layout/AppLayout'
import { NotFoundPage } from './pages/NotFoundPage'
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

// Auth pages are loaded on demand: signed-in users rarely need them.
const authPages = {
  layout: async () => ({
    Component: (await import('@/features/auth/components/AuthLayout')).AuthLayout,
  }),
  login: async () => ({
    Component: (await import('@/features/auth/pages/LoginPage')).LoginPage,
  }),
  register: async () => ({
    Component: (await import('@/features/auth/pages/RegisterPage')).RegisterPage,
  }),
  forgotPassword: async () => ({
    Component: (await import('@/features/auth/pages/ForgotPasswordPage')).ForgotPasswordPage,
  }),
  resetPassword: async () => ({
    Component: (await import('@/features/auth/pages/ResetPasswordPage')).ResetPasswordPage,
  }),
}

const projectPages = {
  list: async () => ({
    Component: (await import('@/features/projects/pages/ProjectsPage')).ProjectsPage,
  }),
  layout: async () => ({
    Component: (await import('@/features/projects/pages/ProjectLayout')).ProjectLayout,
  }),
  overview: async () => ({
    Component: (await import('@/features/projects/pages/ProjectOverviewPage')).ProjectOverviewPage,
  }),
  teams: async () => ({
    Component: (await import('@/features/projects/pages/ProjectTeamsPage')).ProjectTeamsPage,
  }),
  tasks: async () => ({
    Component: (await import('@/features/projects/pages/ProjectTasksPage')).ProjectTasksPage,
  }),
  files: async () => ({
    Component: (await import('@/features/projects/pages/ProjectFilesPage')).ProjectFilesPage,
  }),
  members: async () => ({
    Component: (await import('@/features/projects/pages/ProjectMembersPage')).ProjectMembersPage,
  }),
}

const profilePages = {
  layout: async () => ({
    Component: (await import('@/features/profile/pages/ProfileLayout')).ProfileLayout,
  }),
  overview: async () => ({
    Component: (await import('@/features/profile/pages/ProfileOverviewPage')).ProfileOverviewPage,
  }),
  tasks: async () => ({
    Component: (await import('@/features/profile/pages/ProfileTasksPage')).ProfileTasksPage,
  }),
  files: async () => ({
    Component: (await import('@/features/profile/pages/ProfileFilesPage')).ProfileFilesPage,
  }),
  settings: async () => ({
    Component: (await import('@/features/profile/pages/ProfileSettingsPage')).ProfileSettingsPage,
  }),
}

/**
 * Route tree:
 * SessionGate (restores the session first)
 * ├── auth pages (guests only; reset-password works either way)
 * ├── app pages (signed in) inside the top-bar layout; admin pages also need a permission
 * └── 404
 * Later phases swap the placeholders for lazy-loaded feature pages.
 */
export const router = createBrowserRouter([
  {
    element: <SessionGate />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        lazy: authPages.layout,
        children: [
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', lazy: authPages.login },
              { path: 'register', lazy: authPages.register },
              { path: 'forgot-password', lazy: authPages.forgotPassword },
            ],
          },
          { path: 'reset-password', lazy: authPages.resetPassword },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('@/features/dashboard/pages/DashboardPage'))
                    .DashboardPage,
                }),
              },
              {
                path: 'projects',
                children: [
                  { index: true, lazy: projectPages.list },
                  {
                    path: ':slug',
                    lazy: projectPages.layout,
                    children: [
                      { index: true, lazy: projectPages.overview },
                      { path: 'tasks', lazy: projectPages.tasks },
                      { path: 'teams', lazy: projectPages.teams },
                      { path: 'files', lazy: projectPages.files },
                      { path: 'members', lazy: projectPages.members },
                    ],
                  },
                ],
              },
              {
                path: 'tasks',
                lazy: async () => ({
                  Component: (await import('@/features/tasks/pages/TasksPage')).TasksPage,
                }),
              },
              {
                path: 'profile',
                lazy: profilePages.layout,
                children: [
                  { index: true, lazy: profilePages.overview },
                  { path: 'tasks', lazy: profilePages.tasks },
                  { path: 'files', lazy: profilePages.files },
                  { path: 'settings', lazy: profilePages.settings },
                ],
              },
              {
                path: 'users/:id',
                lazy: profilePages.layout,
                children: [
                  { index: true, lazy: profilePages.overview },
                  { path: 'tasks', lazy: profilePages.tasks },
                ],
              },
              {
                path: 'chats',
                lazy: async () => ({
                  Component: (await import('@/features/chat/pages/ChatsLayout')).ChatsLayout,
                }),
                children: [
                  {
                    path: ':id',
                    lazy: async () => ({
                      Component: (await import('@/features/chat/pages/ConversationPage'))
                        .ConversationPage,
                    }),
                  },
                ],
              },
              {
                path: 'notifications',
                lazy: async () => ({
                  Component: (await import('@/features/notifications/pages/NotificationsPage'))
                    .NotificationsPage,
                }),
              },
              {
                path: 'search',
                lazy: async () => ({
                  Component: (await import('@/features/search/pages/SearchPage')).SearchPage,
                }),
              },
              {
                path: 'meetings',
                lazy: async () => ({
                  Component: (await import('@/features/meetings/pages/MeetingsPage')).MeetingsPage,
                }),
              },
              {
                path: 'meetings/:id',
                lazy: async () => ({
                  Component: (await import('@/features/meetings/pages/MeetingDetailsPage'))
                    .MeetingDetailsPage,
                }),
              },
              {
                path: 'reports',
                lazy: async () => ({
                  Component: (await import('@/features/reports/pages/ReportsPage')).ReportsPage,
                }),
              },
              {
                path: 'ai',
                lazy: async () => ({
                  Component: (await import('@/features/ai/pages/AiLayout')).AiLayout,
                }),
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/ai/pages/AiChatPages')).AiNewChatPage,
                    }),
                  },
                  {
                    path: ':id',
                    lazy: async () => ({
                      Component: (await import('@/features/ai/pages/AiChatPages')).AiChatPage,
                    }),
                  },
                ],
              },
              {
                path: 'admin',
                children: [
                  {
                    element: <RequirePermission permission="users.manage" />,
                    children: [
                      {
                        path: 'users',
                        lazy: async () => ({
                          Component: (await import('@/features/admin/pages/AdminUsersPage'))
                            .AdminUsersPage,
                        }),
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission="teams.manage" />,
                    children: [
                      {
                        path: 'teams',
                        lazy: async () => ({
                          Component: (await import('@/features/teams/pages/TeamsAdminPage'))
                            .TeamsAdminPage,
                        }),
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission="activity-log.view" />,
                    children: [
                      {
                        path: 'activity-log',
                        lazy: async () => ({
                          Component: (await import('@/features/admin/pages/ActivityLogPage'))
                            .ActivityLogPage,
                        }),
                      },
                    ],
                  },
                  {
                    element: <RequirePermission permission="ai.configure" />,
                    children: [
                      {
                        path: 'ai-settings',
                        lazy: async () => ({
                          Component: (await import('@/features/admin/pages/AiSettingsPage'))
                            .AiSettingsPage,
                        }),
                      },
                    ],
                  },
                ],
              },
              ...devRoutes,
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
