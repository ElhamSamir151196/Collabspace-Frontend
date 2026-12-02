import type { EnumValue, IsoDate, ListParams } from '@/types/api'
import type { Priority, ProjectRef, Task, TaskStatus } from '@/types/models'

export type { Task, TaskStatus }

/** One Kanban column of GET /projects/{slug}/board. */
export interface BoardColumn {
  status: EnumValue<TaskStatus>
  count: number
  /** Sorted by position. */
  tasks: Task[]
}

/** GET /projects/{slug}/board — always the 4 columns, in order. */
export interface Board {
  project: ProjectRef
  columns: BoardColumn[]
}

/** Filters of the board (same names as GET /tasks). */
export interface BoardParams {
  search?: string
  mine?: boolean
  team_id?: number
  priority?: Priority
}

export interface TaskListParams extends ListParams {
  project_id?: number
  team_id?: number
  status?: TaskStatus
  priority?: Priority
  mine?: boolean
  assignee_id?: number
  reviewer_id?: number
  due_from?: IsoDate
  due_to?: IsoDate
  overdue?: boolean
  sort?:
    | 'position'
    | '-position'
    | 'due_date'
    | '-due_date'
    | 'created_at'
    | '-created_at'
    | 'title'
    | '-title'
    | 'progress'
    | '-progress'
}

/** POST /projects/{slug}/tasks (multipart when files are attached). */
export interface TaskCreateValues {
  title: string
  description?: string | null
  /** Must be a team assigned to the project. */
  team_id: number
  status?: TaskStatus
  priority?: Priority
  start_date?: IsoDate | null
  due_date?: IsoDate | null
  /** Must be a project member. */
  reviewer_id?: number | null
  assignee_ids?: number[]
  files?: File[]
}

/** PATCH /tasks/{id} */
export type TaskUpdateValues = Partial<Omit<TaskCreateValues, 'files'>>

/** PATCH /tasks/{id}/move — `position` is the index in the whole column; null = at the end. */
export interface TaskMoveValues {
  status: TaskStatus
  position: number | null
}
