import { create } from 'zustand'
import type { AuthSession, PermissionName, User } from './types'

/** `loading` = checking a stored token with /auth/me at app start. */
export type AuthStatus = 'loading' | 'authenticated' | 'guest'

interface AuthState {
  status: AuthStatus
  user: User | null
  permissions: PermissionName[]
  /** True after the user chose "Sign out" (no "come back to this page" link on /login). */
  signedOut: boolean
  setSession: (session: Pick<AuthSession, 'user' | 'permissions'>) => void
  setUser: (user: User) => void
  setGuest: (options?: { signedOut?: boolean }) => void
}

/**
 * The signed-in user and their permissions: the one piece of server data kept outside
 * TanStack Query, because routing, guards and the layout all need it synchronously.
 */
export const useAuthStore = create<AuthState>()((set) => ({
  status: 'loading',
  user: null,
  permissions: [],
  signedOut: false,
  setSession: ({ user, permissions }) =>
    set({ status: 'authenticated', user, permissions, signedOut: false }),
  setUser: (user) => set({ user }),
  setGuest: ({ signedOut = false } = {}) =>
    set({ status: 'guest', user: null, permissions: [], signedOut }),
}))
