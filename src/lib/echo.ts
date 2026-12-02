import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { tokenStorage } from '@/lib/api/token'
import { env } from '@/lib/env'

/**
 * One WebSocket connection to Laravel Reverb (Pusher protocol) for the signed-in user.
 * Created after sign-in, closed on sign-out, so the token in the auth headers is always
 * the current one. Private / presence channels are authorized by
 * POST /api/broadcasting/auth with the same Bearer token as the API.
 */
let echo: Echo<'reverb'> | null = null

/** True when the VITE_REVERB_* variables are set (real-time is optional in development). */
export const realtimeEnabled = Boolean(env.VITE_REVERB_APP_KEY && env.VITE_REVERB_HOST)

export function connectEcho(): Echo<'reverb'> | null {
  if (echo) return echo
  const token = tokenStorage.getAccessToken()
  if (!realtimeEnabled || !token) return null

  const secure = env.VITE_REVERB_SCHEME === 'https'
  echo = new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: env.VITE_REVERB_APP_KEY,
    wsHost: env.VITE_REVERB_HOST,
    wsPort: env.VITE_REVERB_PORT ?? 80,
    wssPort: env.VITE_REVERB_PORT ?? 443,
    forceTLS: secure,
    enabledTransports: secure ? ['wss'] : ['ws', 'wss'],
    authEndpoint:
      env.VITE_BROADCAST_AUTH_URL ?? `${new URL(env.VITE_API_URL).origin}/api/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } },
  })
  return echo
}

export function getEcho(): Echo<'reverb'> | null {
  return echo
}

export function disconnectEcho(): void {
  echo?.disconnect()
  echo = null
}

/**
 * The connection id, sent as `X-Socket-ID` so the API's broadcast(...)->toOthers()
 * does not echo the user's own messages back to this tab.
 */
export function currentSocketId(): string | undefined {
  return echo?.socketId() ?? undefined
}
