import type { IsoDateTime } from '@/types/api'

/** The sections GET /search answers with (one SearchProvider each on the backend). */
export type SearchSection =
  'projects' | 'tasks' | 'meetings' | 'files' | 'messages' | 'teams' | 'people'

/** One hit: `meta` carries what is needed to open it. */
export type SearchResult =
  | { type: 'project'; id: number; title: string; subtitle: string | null; meta: { slug: string } }
  | {
      type: 'task'
      id: number
      title: string
      subtitle: string | null
      meta: { project_slug: string; status: string }
    }
  | {
      type: 'meeting'
      id: number
      title: string
      subtitle: string | null
      meta: { start_at: IsoDateTime; state: string }
    }
  | {
      type: 'file'
      id: number
      title: string
      subtitle: string | null
      meta: { file_type: string; project_slug: string | null }
    }
  | {
      type: 'message'
      id: number
      title: string
      subtitle: string | null
      meta: { conversation_id: number; parent_id: number | null }
    }
  | {
      type: 'team'
      id: number
      title: string
      subtitle: string | null
      meta: { color: string | null }
    }
  | {
      type: 'user'
      id: number
      title: string
      subtitle: string | null
      meta: { avatar_url: string | null }
    }

export type SearchResults = Partial<Record<SearchSection, SearchResult[]>>

export interface SearchParams {
  q: string
  types?: SearchSection[]
  /** Results per section (max 20). */
  limit?: number
  /** false while typing: don't add the query to "Recent Searches". */
  save?: boolean
}

export interface SearchHistoryItem {
  id: number
  query: string
  searched_at: IsoDateTime | null
}
