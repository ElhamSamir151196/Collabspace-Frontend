import type { EnumValue, IsoDate, IsoDateTime } from '@/types/api'
import type { Priority, ProjectRef, ProjectStatus, TaskStatus, UserSummary } from '@/types/models'

/**
 * Filters of every report (ReportFiltersRequest). Without from / to the API uses the
 * last 6 months. Project managers only see their own projects (403 for others).
 */
export interface ReportFilters {
  project_id?: number
  from?: IsoDate
  to?: IsoDate
}

/** A rate (0–100) with the same rate for the previous period of the same length. */
export interface RateChange {
  value: number
  previous: number
  change: number
}

/** "2026-03" */
export type Month = string

/** Per month: tasks completed, on time / late (only tasks with a due date count), on-time %. */
export interface OnTimePoint {
  month: Month
  completed: number
  on_time: number
  late: number
  on_time_rate: number
}

/** GET /reports/overview — the Figma "Reports" page. */
export interface ReportOverview {
  task_completion_rate: RateChange
  project_completion_rate: RateChange
  team_activity_rate: RateChange
  task_time_vs_deadline: OnTimePoint[]
  /** % of the tasks created so far that were completed, at the end of each month. */
  projects_progress: { month: Month; progress: number }[]
  worker_activity: { month: Month; completed_tasks: number; active_members: number }[]
}

export interface ReportPeriodMeta {
  period: { from: IsoDate; to: IsoDate }
}

/** GET /reports/projects */
export interface ProjectsReport {
  summary: {
    total: number
    active: number
    pending: number
    on_hold: number
    completed: number
    cancelled: number
    delayed: number
    completion_rate: number
  }
  projects: {
    id: number
    slug: string
    name: string
    status: EnumValue<ProjectStatus>
    priority: EnumValue<Priority>
    deadline: IsoDate
    is_overdue: boolean
    progress: number
    tasks_total: number
    tasks_completed: number
    tasks_overdue: number
    manager: UserSummary | null
  }[]
}

/** GET /reports/tasks */
export interface TasksReport {
  summary: {
    total: number
    completed: number
    pending: number
    overdue: number
    completion_rate: number
    completed_in_period: number
    on_time_rate: number
    average_days_to_complete: number | null
  }
  by_status: { status: EnumValue<TaskStatus>; count: number }[]
  by_priority: { priority: Priority; count: number }[]
  completed_per_month: OnTimePoint[]
}

/** GET /reports/teams — one row per team. */
export interface TeamReportRow {
  id: number
  name: string
  color: string | null
  members_count: number
  active_projects: number
  assigned: number
  completed: number
  open: number
  overdue: number
  completion_rate: number
  open_tasks_per_member: number
}

/** App\Enums\ReportType */
export type ReportType = 'overview' | 'project' | 'task' | 'team' | 'user'

/** POST /reports/exports — a PDF of one report. `user_id` for the "user" type. */
export interface ReportExportValues extends ReportFilters {
  type: ReportType
  note?: string | null
  user_id?: number
}

/** ReportExportResource — `download_url` is signed (no token needed) and expires (30 min). */
export interface ReportExport {
  id: number
  type: EnumValue<ReportType>
  file_name: string
  size: number
  note: string | null
  period: { from: IsoDate; to: IsoDate }
  project?: ProjectRef | null
  subject?: UserSummary | null
  download_url: string
  created_at: IsoDateTime | null
}
