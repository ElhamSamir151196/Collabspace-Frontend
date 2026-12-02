import { tokenStorage } from '@/lib/api'
import { disconnectEcho } from '@/lib/echo'
import { toApiError } from '@/lib/api/errors'
import { queryClient } from '@/lib/query-client'
import { authApi } from './api'
import { useAuthStore } from './store'
import type { AuthSession } from './types'

/**
 * Session lifecycle, outside React so the API client, the router and the hooks share it.
 * Every start / end clears the query cache, so one user never sees another user's data.
 */

/** Saves the token from login / register / google and marks the user as signed in. */
export function startSession(session: AuthSession): void {
  if (session.token) {
    tokenStorage.set({
      access_token: session.token.access_token,
      expires_at: session.token.expires_at,
    })
  }
  queryClient.clear()
  useAuthStore.getState().setSession(session)
}

/** Forgets the session locally (token, cached data, user). */
export function endSession(options?: { signedOut?: boolean }): void {
  disconnectEcho()
  tokenStorage.clear()
  queryClient.clear()
  useAuthStore.getState().setGuest(options)
}

/** Signs out on the server (this device only), then locally even if the server call fails. */
export async function signOut(): Promise<void> {
  try {
    await authApi.logout()
  } finally {
    endSession({ signedOut: true })
  }
}

let restoring: Promise<void> | null = null

/**
 * App start: turns a stored token back into a signed-in user with /auth/me.
 * - no token / expired token → guest
 * - 401 (revoked) or 403 (deactivated) → session ended
 * - offline / 5xx → rejects and keeps the token, so "Try again" can restore it
 * Runs once even if called twice (React StrictMode mounts effects twice in development).
 */
export function restoreSession(): Promise<void> {
  restoring ??= (async () => {
    if (!tokenStorage.get()) {
      useAuthStore.getState().setGuest()
      return
    }
    try {
      useAuthStore.getState().setSession(await authApi.me())
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 401 || apiError.status === 403) {
        endSession()
        return
      }
      throw apiError
    }
  })().finally(() => {
    restoring = null
  })
  return restoring
}

/**
 * Only same-app paths are accepted as `?redirect=` targets,
 * so a crafted link can't send the user to another site after signing in.
 */
export function safeRedirect(target: string | null | undefined, fallback = '/'): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return fallback
  }
  return target
}

/** Name for the token on the backend ("Chrome on Windows"), shown in sessions / audit logs. */
export function deviceName(): string {
  const agent = navigator.userAgent
  const browser = /Edg\//.test(agent)
    ? 'Edge'
    : /OPR\//.test(agent)
      ? 'Opera'
      : /Chrome\//.test(agent)
        ? 'Chrome'
        : /Firefox\//.test(agent)
          ? 'Firefox'
          : /Safari\//.test(agent)
            ? 'Safari'
            : 'Browser'
  const os = /Windows/.test(agent)
    ? 'Windows'
    : /Android/.test(agent)
      ? 'Android'
      : /iPhone|iPad/.test(agent)
        ? 'iOS'
        : /Mac OS/.test(agent)
          ? 'macOS'
          : /Linux/.test(agent)
            ? 'Linux'
            : 'Unknown OS'
  return `${browser} on ${os}`
}
