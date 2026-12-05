import { api } from '@/lib/api'
import type {
  Activity,
  ActivityListParams,
  AdminUserCreateValues,
  AdminUserListParams,
  AdminUserUpdateValues,
  AiSettings,
  AiSettingsValues,
  RoleName,
  User,
} from './types'

export const adminApi = {
  users: (params: AdminUserListParams) => api.list<User>('/admin/users', params),

  createUser: (values: AdminUserCreateValues) => api.post<User>('/admin/users', values),

  updateUser: (id: number, values: AdminUserUpdateValues) =>
    api.put<User>(`/admin/users/${id}`, values),

  /** Refused for my own admin role (422 with a message). */
  changeRole: (id: number, role: RoleName) => api.patch<User>(`/admin/users/${id}/role`, { role }),

  /** Deactivated users can't sign in; refused for my own account. */
  changeStatus: (id: number, isActive: boolean) =>
    api.patch<User>(`/admin/users/${id}/status`, { is_active: isActive }),

  deleteUser: (id: number) => api.delete(`/admin/users/${id}`),

  activity: (params: ActivityListParams) => api.list<Activity>('/admin/activity-log', params),

  aiSettings: () => api.get<AiSettings>('/admin/ai-settings'),

  updateAiSettings: (values: AiSettingsValues) => api.put<AiSettings>('/admin/ai-settings', values),
}
