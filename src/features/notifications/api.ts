import { api } from '@/lib/api'
import type { AppNotification, NotificationListParams } from './types'

export const notificationsApi = {
  /** Newest first; `meta.unread_count` comes with every page. */
  list: (params: NotificationListParams = {}) =>
    api.list<AppNotification>('/notifications', params),

  /** The bell badge. */
  unreadCount: () => api.get<{ unread_count: number }>('/notifications/unread-count'),

  markRead: (id: string) => api.patch<AppNotification>(`/notifications/${id}/read`),

  markAllRead: () => api.patch<null>('/notifications/read-all'),

  delete: (id: string) => api.delete(`/notifications/${id}`),
}
