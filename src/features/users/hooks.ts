import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { RoleName } from '@/features/auth/types'
import { adminUsersApi, usersApi } from './api'

export const userKeys = {
  all: ['users'] as const,
  search: (term: string) => [...userKeys.all, 'search', term] as const,
  byRole: (role: RoleName) => [...userKeys.all, 'role', role] as const,
}

export function useUserSearch(term: string, enabled = true) {
  return useQuery({
    queryKey: userKeys.search(term),
    queryFn: () => usersApi.search(term),
    select: (page) => page.items,
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Active users with a role (admin endpoint; pass `enabled` only for admins). */
export function useUsersByRole(role: RoleName, enabled: boolean) {
  return useQuery({
    queryKey: userKeys.byRole(role),
    queryFn: () => adminUsersApi.byRole(role),
    select: (page) => page.items,
    enabled,
    staleTime: 5 * 60_000,
  })
}
