import type { TeamMember } from '@/features/teams/types'
import type { EnumValue, IsoDate, IsoDateTime } from '@/types/api'
import type { Priority, ProjectStatus, UserSummary } from '@/types/models'

/** Task counts per column, on the project details only. */
export interface ProjectTaskStats {
  pending: number
  in_progress: number
  in_review: number
  completed: number
  total: number
}

/** `{ id, name, color, members_count }` of a team assigned to the project. */
export interface ProjectTeamRef {
  id: number
  name: string
  color: string | null
  members_count: number
}

/** ProjectResource. Optional fields depend on what the endpoint loads. */
export interface Project {
  id: number
  /** Generated from the name; never changes. Used in every project URL. */
  slug: string
  name: string
  description: string | null
  /** Free text, e.g. "SaaS". */
  type: string | null
  status: EnumValue<ProjectStatus>
  priority: EnumValue<Priority>
  start_date: IsoDate
  deadline: IsoDate
  is_overdue: boolean
  /** % of tasks completed. */
  progress?: number
  tasks_count?: number
  task_stats?: ProjectTaskStats
  completed_at: IsoDateTime | null
  manager?: UserSummary | null
  teams?: ProjectTeamRef[]
  guests?: UserSummary[]
  teams_count?: number
  guests_count?: number
  created_by?: UserSummary | null
  can: {
    update: boolean
    delete: boolean
    /** Assign / remove teams and guests. */
    manage_members: boolean
  }
  created_at: IsoDateTime | null
  updated_at: IsoDateTime | null
}

/** A row of the projects list (same resource, list fields). */
export type ProjectListItem = Project

/** GET /projects/{slug}/teams: TeamResource with its members. */
export interface ProjectTeam {
  id: number
  name: string
  description: string | null
  color: string | null
  members_count: number
  leader: TeamMember | null
  members: TeamMember[]
}

/** GET /projects/{slug}/ai-insights (cached 60 minutes on the backend). */
export interface ProjectInsights {
  summary: string
  health: 'on_track' | 'at_risk' | 'off_track'
  highlights: string[]
  risks: string[]
  recommendations: string[]
  provider: string
  model: string
  generated_at: IsoDateTime
}

export interface ProjectListParams {
  page?: number
  per_page?: number
  search?: string
  status?: ProjectStatus
  priority?: Priority
  manager_id?: number
  team_id?: number
  deadline_from?: IsoDate
  deadline_to?: IsoDate
  overdue?: boolean
  sort?:
    | 'name'
    | '-name'
    | 'created_at'
    | '-created_at'
    | 'start_date'
    | '-start_date'
    | 'deadline'
    | '-deadline'
}

/** Create: JSON, or multipart when files are attached. */
export interface ProjectFormValues {
  name: string
  description: string | null
  type: string | null
  priority: Priority
  status?: ProjectStatus
  start_date: IsoDate
  deadline: IsoDate
  manager_id?: number
  team_ids?: number[]
  guest_ids?: number[]
  files?: File[]
}

export type ProjectUpdateValues = Partial<
  Omit<ProjectFormValues, 'team_ids' | 'guest_ids' | 'files'>
>
