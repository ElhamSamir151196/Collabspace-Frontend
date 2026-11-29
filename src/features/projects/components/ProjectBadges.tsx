import { Badge } from '@/components/ui'
import type { BadgeTone } from '@/components/ui'
import type { EnumValue } from '@/types/api'
import type { Priority, ProjectStatus } from '@/types/models'
import { cn } from '@/lib/utils'

const STATUS_TONES: Record<ProjectStatus, BadgeTone> = {
  pending: 'neutral',
  in_progress: 'primary',
  on_hold: 'warning',
  completed: 'success',
  cancelled: 'danger',
}

export function ProjectStatusBadge({ status }: { status: EnumValue<ProjectStatus> }) {
  return (
    <Badge tone={STATUS_TONES[status.value]} dot>
      {status.label}
    </Badge>
  )
}

const PRIORITY_TEXT: Record<Priority, string> = {
  low: 'text-success',
  medium: 'text-warning',
  high: 'text-danger',
  critical: 'text-priority-critical font-semibold',
}

/** Priority as colored text, like the "Priority" column in the Figma table. */
export function PriorityText({ priority }: { priority: EnumValue<Priority> }) {
  return (
    <span className={cn('text-xs font-medium', PRIORITY_TEXT[priority.value])}>
      {priority.label}
    </span>
  )
}
