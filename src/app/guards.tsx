import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { ErrorState, PageLoader } from '@/components/ui'
import { restoreSession, safeRedirect } from '@/features/auth/session'
import { useAuthStore } from '@/features/auth/store'
import type { PermissionName } from '@/features/auth/types'
import type { ApiError } from '@/lib/api'
import { toApiError } from '@/lib/api/errors'
import { ForbiddenPage } from './pages/ForbiddenPage'

/**
 * Root of the route tree: restores the session from the stored token before any page
 * renders, so guards never flash the login page for a signed-in user.
 */
export function SessionGate() {
  const status = useAuthStore((state) => state.status)
  const [error, setError] = useState<ApiError | null>(null)

  const restore = () => {
    setError(null)
    restoreSession().catch((reason: unknown) => setError(toApiError(reason)))
  }

  useEffect(() => {
    if (useAuthStore.getState().status === 'loading') {
      restoreSession().catch((reason: unknown) => setError(toApiError(reason)))
    }
  }, [])

  if (status === 'loading') {
    return error ? (
      <main className="flex min-h-dvh items-center justify-center p-6">
        <ErrorState error={error} onRetry={restore} />
      </main>
    ) : (
      <main className="flex min-h-dvh items-center justify-center">
        <PageLoader label="Loading your workspace" />
      </main>
    )
  }

  return <Outlet />
}

/** Pages for signed-in users; guests go to /login and come back here afterwards. */
export function RequireAuth() {
  const status = useAuthStore((state) => state.status)
  const signedOut = useAuthStore((state) => state.signedOut)
  const location = useLocation()

  if (status !== 'authenticated') {
    if (signedOut) return <Navigate to="/login" replace />
    const redirect = encodeURIComponent(location.pathname + location.search + location.hash)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }
  return <Outlet />
}

/** Sign in / sign up / forgot password: a signed-in user is sent on to the app. */
export function GuestOnly() {
  const status = useAuthStore((state) => state.status)
  const [params] = useSearchParams()

  if (status === 'authenticated') {
    return <Navigate to={safeRedirect(params.get('redirect'))} replace />
  }
  return <Outlet />
}

/** Pages that need a permission (admin pages); others see a 403 page, not a redirect. */
export function RequirePermission({ permission }: { permission: PermissionName }) {
  const allowed = useAuthStore((state) => state.permissions.includes(permission))
  return allowed ? <Outlet /> : <ForbiddenPage />
}
