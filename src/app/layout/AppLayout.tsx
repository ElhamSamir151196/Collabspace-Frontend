import { Outlet } from 'react-router'
import { TopBar } from './TopBar'

/**
 * Shell for every signed-in page: top bar + page content.
 * Phase 2 passes the real user from the auth store and wires "Sign out".
 */
export function AppLayout() {
  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <TopBar user={null} />
      <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-6 md:px-6">
        <Outlet />
      </main>
    </div>
  )
}
