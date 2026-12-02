import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type {
  Board,
  BoardParams,
  Task,
  TaskCreateValues,
  TaskListParams,
  TaskMoveValues,
  TaskUpdateValues,
} from './types'

export const tasksApi = {
  /** Every task the user can see, across projects. */
  list: (params: TaskListParams = {}) => api.list<Task>('/tasks', params),

  board: (slug: string, params: BoardParams = {}) =>
    api.get<Board>(`/projects/${slug}/board`, params),

  get: (id: number) => api.get<Task>(`/tasks/${id}`),

  /** Project manager / admin only. Multipart only when files are attached. */
  create: (slug: string, { files, ...values }: TaskCreateValues) =>
    files && files.length > 0
      ? api.post<Task>(`/projects/${slug}/tasks`, toFormData({ ...values, files }))
      : api.post<Task>(`/projects/${slug}/tasks`, values),

  update: (id: number, values: TaskUpdateValues) => api.patch<Task>(`/tasks/${id}`, values),

  delete: (id: number) => api.delete(`/tasks/${id}`),

  /** Drag & drop. Only the reviewer or a manager can move a card into / out of Completed. */
  move: (id: number, values: TaskMoveValues) => api.patch<Task>(`/tasks/${id}/move`, values),

  progress: (id: number, progress: number) =>
    api.patch<Task>(`/tasks/${id}/progress`, { progress }),
}
