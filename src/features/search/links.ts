import type { SearchResult, SearchSection } from './types'

export const SECTION_LABELS: Record<SearchSection, string> = {
  projects: 'Projects',
  tasks: 'Tasks',
  meetings: 'Meetings',
  files: 'Files',
  messages: 'Messages',
  teams: 'Teams',
  people: 'People',
}

/** The order sections are shown in. */
export const SECTION_ORDER: SearchSection[] = [
  'projects',
  'tasks',
  'meetings',
  'people',
  'files',
  'messages',
  'teams',
]

/** Where a result opens; null when it has no page (teams). */
export function resultLink(result: SearchResult): string | null {
  switch (result.type) {
    case 'project':
      return `/projects/${result.meta.slug}`
    case 'task':
      return `/projects/${result.meta.project_slug}/tasks?task=${result.id}`
    case 'meeting':
      return `/meetings/${result.id}`
    case 'file':
      return result.meta.project_slug
        ? `/projects/${result.meta.project_slug}/files?search=${encodeURIComponent(result.title)}`
        : null
    case 'message':
      return `/chats/${result.meta.conversation_id}`
    case 'user':
      return `/users/${result.id}`
    default:
      return null
  }
}
