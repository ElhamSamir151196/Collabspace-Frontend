import type { User } from '@/features/auth/types'
import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type { PasswordChangeValues, ProfileUpdateValues, UserReport } from './types'

export const profileApi = {
  /** My full profile. */
  me: () => api.get<User>('/profile'),

  /** Another active user's profile. */
  user: (id: number) => api.get<User>(`/users/${id}`),

  update: (values: ProfileUpdateValues) => api.put<User>('/profile', values),

  /** jpg / png / webp, up to 2 MB. */
  uploadAvatar: (file: File) => api.post<User>('/profile/avatar', toFormData({ avatar: file })),

  removeAvatar: () => api.delete<User>('/profile/avatar'),

  /** Signs out every other device. */
  changePassword: (values: PasswordChangeValues) => api.put<null>('/profile/password', values),

  /**
   * Tasks, files, meetings and productivity (this month and the 5 before).
   * Allowed for yourself, admins, and managers of the user's projects; others get 403,
   * which the profile simply hides (`silent`).
   */
  report: (id: number) => api.get<UserReport>(`/reports/users/${id}`, undefined, { silent: true }),
}
