import { api } from '@/lib/api'
import type { AiStatus, AskAiAnswer, AskAiBody } from './types'

export const aiApi = {
  status: () => api.get<AiStatus>('/ai/status'),

  /** `silent`: 503 (AI off / provider down) and 429 are shown inside the widget. */
  ask: (body: AskAiBody) => api.post<AskAiAnswer>('/ai/ask', body, { silent: true }),
}
