import { api } from '@/lib/api'
import type { SearchHistoryItem, SearchParams, SearchResults } from './types'

export const searchApi = {
  /** Grouped results, each section limited to what the user may see. */
  search: ({ q, types, limit, save }: SearchParams) =>
    api.get<SearchResults>('/search', { q, types, limit, save }),

  /** "Recent Searches" (last 10). */
  history: () => api.get<SearchHistoryItem[]>('/search/history'),

  removeHistory: (id: number) => api.delete(`/search/history/${id}`),

  clearHistory: () => api.delete('/search/history'),
}
