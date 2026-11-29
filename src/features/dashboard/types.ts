import type { IsoDate } from '@/types/api'
import type { Attachment, Meeting, Task } from '@/types/models'

/** One task column card: tasks in that column now, all tasks, % change vs last month. */
export interface ColumnStat {
  count: number
  total: number
  /** % change from last month; null when last month had nothing to compare with. */
  trend: number | null
}

/** Completion rate now / at the end of last month, `change` in points. */
export interface RateStat {
  value: number
  previous: number
  change: number
}

export interface TaskStats {
  pending: ColumnStat
  in_progress: ColumnStat
  in_review: ColumnStat
  completed: ColumnStat
  completion_rate: RateStat
}

/** "Project overview" chart point; the current year stops at this month. */
export interface MonthlyPoint {
  /** "2026-03" */
  month: string
  created: number
  completed: number
}

export interface ActiveProject {
  id: number
  slug: string
  name: string
  tasks_total: number
  tasks_completed: number
  progress: number
  deadline: IsoDate
}

export interface DashboardTeam {
  id: number
  name: string
  color: string | null
  members_count: number
  active_projects_count: number
}

/** GET /dashboard (ShowDashboardController). */
export interface Dashboard {
  task_stats: TaskStats
  project_overview: MonthlyPoint[]
  active_projects: ActiveProject[]
  my_tasks: Task[]
  teams: DashboardTeam[]
  recent_files: Attachment[]
  upcoming_meetings: Meeting[]
}

export interface DashboardParams {
  project_id?: number
  year?: number
}
