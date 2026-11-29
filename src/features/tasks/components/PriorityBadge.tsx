import { Badge } from '@/components/ui'
import type { BadgeTone } from '@/components/ui'
import type { EnumValue } from '@/types/api'
import type { Priority } from '@/types/models'

const TONES: Record<Priority, BadgeTone> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  critical: 'critical',
}

/** "High" / "Medium" / "Low" / "Critical" badge (task cards, project details). */
export function PriorityBadge({ priority }: { priority: EnumValue<Priority> }) {
  return <Badge tone={TONES[priority.value]}>{priority.label}</Badge>
}
