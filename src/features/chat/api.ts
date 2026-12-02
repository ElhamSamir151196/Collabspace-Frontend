import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type { Conversation, ConversationType, Message, SendMessageValues } from './types'

export const chatApi = {
  /** Chats, the most recently active first. */
  conversations: (
    params: { type?: ConversationType; project_id?: number; per_page?: number } = {},
  ) => api.list<Conversation>('/conversations', params),

  conversation: (id: number) => api.get<Conversation>(`/conversations/${id}`),

  /** The navigation badge: unread messages in all my chats. */
  unreadCount: () => api.get<{ unread_count: number }>('/conversations/unread-count'),

  /** Opens (or returns the existing) 1:1 chat with someone. */
  startDirect: (userId: number) =>
    api.post<Conversation>('/conversations/direct', { user_id: userId }),

  /** Top-level messages, newest first, cursor paginated (`cursor` = meta.pagination.next_cursor). */
  messages: (conversationId: number, cursor?: string | null, perPage = 30) =>
    api.list<Message>(`/conversations/${conversationId}/messages`, {
      cursor: cursor ?? undefined,
      per_page: perPage,
    }),

  /** Multipart only when files are attached. */
  send: (conversationId: number, { files, ...values }: SendMessageValues) =>
    files && files.length > 0
      ? api.post<Message>(
          `/conversations/${conversationId}/messages`,
          toFormData({ ...values, files }),
          { silent: true },
        )
      : api.post<Message>(`/conversations/${conversationId}/messages`, values, { silent: true }),

  update: (messageId: number, values: { body: string; mention_ids?: number[] }) =>
    api.patch<Message>(`/messages/${messageId}`, values),

  delete: (messageId: number) => api.delete(`/messages/${messageId}`),

  /** Thread replies, oldest first. */
  replies: (messageId: number, cursor?: string | null) =>
    api.list<Message>(`/messages/${messageId}/replies`, {
      cursor: cursor ?? undefined,
      per_page: 50,
    }),

  /** Read receipt up to `messageId` (the latest when omitted). */
  markRead: (conversationId: number, messageId?: number) =>
    api.post<null>(
      `/conversations/${conversationId}/read`,
      { message_id: messageId },
      { silent: true },
    ),
}
