import type { EnumValue, IsoDate } from '@/types/api'
import type { Priority, ProjectStatus } from '@/types/models'

/**
 * The fields of ProjectResource used so far (project filters).
 * Completed with the rest of the resource in Phase 4 (Projects).
 */
export interface ProjectListItem {
  id: number
  slug: string
  name: string
  status: EnumValue<ProjectStatus>
  priority: EnumValue<Priority>
  deadline: IsoDate | null
  progress: number
}
