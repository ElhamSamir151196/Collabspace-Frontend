import { api } from '@/lib/api'
import type { RoleName, User } from '@/features/auth/types'
import type { UserSummary } from '@/types/models'

export const usersApi = {
  /** Directory of active users (small cards), for people pickers. */
  search: (search: string, perPage = 8) =>
    api.list<UserSummary>('/users', { search: search || undefined, per_page: perPage }),
}

/** Admin directory filtered by role (admin only), e.g. project managers for the "Manager" field. */
export const adminUsersApi = {
  byRole: (role: RoleName) =>
    api.list<User>('/admin/users', { role, is_active: true, per_page: 100 }),
}
