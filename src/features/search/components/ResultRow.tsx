import {
  CalendarDays,
  FileText,
  FolderKanban,
  ListChecks,
  MessageSquare,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { SearchResult } from '../types'

const ICONS: Record<Exclude<SearchResult['type'], 'user'>, LucideIcon> = {
  project: FolderKanban,
  task: ListChecks,
  meeting: CalendarDays,
  file: FileText,
  message: MessageSquare,
  team: Users,
}

/** Icon (or photo for people), title and subtitle of a search result. */
export function ResultRow({ result, className }: { result: SearchResult; className?: string }) {
  const Icon = result.type === 'user' ? null : ICONS[result.type]
  return (
    <span className={cn('flex min-w-0 items-center gap-3', className)}>
      {result.type === 'user' ? (
        <Avatar name={result.title} src={result.meta.avatar_url} size="sm" />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted"
          style={
            result.type === 'team' && result.meta.color
              ? { backgroundColor: result.meta.color }
              : undefined
          }
        >
          {Icon && <Icon className="size-4" />}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{result.title}</span>
        {result.subtitle && (
          <span className="block truncate text-xs text-muted">{result.subtitle}</span>
        )}
      </span>
    </span>
  )
}
