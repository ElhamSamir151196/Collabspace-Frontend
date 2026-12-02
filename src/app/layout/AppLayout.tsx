import { Outlet } from 'react-router'
import { useSignOut } from '@/features/auth/hooks'
import { useAuthStore } from '@/features/auth/store'
import { useUnreadCount } from '@/features/chat/hooks'
import { RealtimeBridge } from '../RealtimeBridge'
import { TopBar } from './TopBar'
import type { LayoutUser } from './types'

/** Shell for every signed-in page: top bar + page content. */
export function AppLayout() {
  const user = useAuthStore((state) => state.user)
  const signOut = useSignOut()
  const unreadChats = useUnreadCount(Boolean(user))

  const layoutUser: LayoutUser | null = user && {
    name: user.name,
    job_title: user.job_title ?? user.role?.label ?? null,
    avatar_url: user.avatar_url,
    isAdmin: user.role?.value === 'admin',
  }

  // Once the session ends, RequireAuth sends the user to /login.
  const handleSignOut = () => signOut.mutate()

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <RealtimeBridge />
      <TopBar user={layoutUser} unreadChats={unreadChats.data ?? 0} onSignOut={handleSignOut} />
      <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-6 md:px-6">
        <Outlet />
      </main>
    </div>
  )
}
