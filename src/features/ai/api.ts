import { api } from '@/lib/api'
import type { AiConversation, AiStatus, AiTurn, AskAiAnswer, AskAiBody } from './types'

export const aiApi = {
  status: () => api.get<AiStatus>('/ai/status'),

  /** `silent`: 503 (AI off / provider down) and 429 are shown inside the widget. */
  ask: (body: AskAiBody) => api.post<AskAiAnswer>('/ai/ask', body, { silent: true }),

  /** My saved chats, latest first. */
  conversations: (page = 1) =>
    api.list<AiConversation>('/ai/conversations', { page, per_page: 30 }),

  /** With every message, oldest first. */
  conversation: (id: number) => api.get<AiConversation>(`/ai/conversations/${id}`),

  /** Creates a chat; with `message` the first answer comes back in `messages` (AI, throttled). */
  startConversation: (message: string) =>
    api.post<AiConversation>('/ai/conversations', { message }),

  send: (id: number, content: string) =>
    api.post<AiTurn>(`/ai/conversations/${id}/messages`, { content }),

  deleteConversation: (id: number) => api.delete(`/ai/conversations/${id}`),
}
