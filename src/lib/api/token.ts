/**
 * Storage for the Sanctum bearer token returned by /auth/login, /auth/register and /auth/google.
 * Kept in localStorage so the session survives a reload; `/auth/me` restores the user on startup.
 */
const STORAGE_KEY = 'collabspace.token'

export interface StoredToken {
  access_token: string
  /** ISO date-time, or null when the token never expires. */
  expires_at: string | null
}

function isStoredToken(value: unknown): value is StoredToken {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as StoredToken).access_token === 'string' &&
    ((value as StoredToken).expires_at === null ||
      typeof (value as StoredToken).expires_at === 'string')
  )
}

function isExpired(token: StoredToken): boolean {
  return token.expires_at !== null && new Date(token.expires_at).getTime() <= Date.now()
}

export const tokenStorage = {
  get(): StoredToken | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      if (!isStoredToken(parsed) || isExpired(parsed)) {
        localStorage.removeItem(STORAGE_KEY)
        return null
      }
      return parsed
    } catch {
      return null
    }
  },

  getAccessToken(): string | null {
    return this.get()?.access_token ?? null
  },

  set(token: StoredToken): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(token))
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY)
  },
}
