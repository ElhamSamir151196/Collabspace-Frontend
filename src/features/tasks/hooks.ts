import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { dashboardKeys } from '@/features/dashboard/hooks'
import { projectKeys } from '@/features/projects/hooks'
import type { Paginated } from '@/types/api'
import { tasksApi } from './api'
import type {
  Board,
  BoardParams,
  Task,
  TaskCreateValues,
  TaskListParams,
  TaskStatus,
  TaskUpdateValues,
} from './types'

export const taskKeys = {
  all: ['tasks'] as const,
  boards: () => [...taskKeys.all, 'board'] as const,
  board: (slug: string, params: BoardParams) => [...taskKeys.boards(), slug, params] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (params: TaskListParams) => [...taskKeys.lists(), params] as const,
  detail: (id: number) => [...taskKeys.all, 'detail', id] as const,
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useBoard(slug: string | undefined, params: BoardParams) {
  return useQuery({
    queryKey: taskKeys.board(slug ?? '', params),
    queryFn: () => tasksApi.board(slug!, params),
    enabled: Boolean(slug),
    placeholderData: keepPreviousData,
  })
}

export function useTasks(params: TaskListParams, enabled = true) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => tasksApi.list(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useTask(id: number | undefined) {
  return useQuery({
    queryKey: taskKeys.detail(id ?? 0),
    queryFn: () => tasksApi.get(id!),
    enabled: id !== undefined,
  })
}

// ---------------------------------------------------------------------------
// Cache helpers
// ---------------------------------------------------------------------------

/** After a task change: tasks, the project (progress, counts) and the dashboard are stale. */
function invalidateAfterTaskChange(client: QueryClient, projectSlug?: string) {
  void client.invalidateQueries({ queryKey: taskKeys.all })
  void client.invalidateQueries({ queryKey: dashboardKeys.all })
  if (projectSlug) void client.invalidateQueries({ queryKey: projectKeys.detail(projectSlug) })
  else void client.invalidateQueries({ queryKey: projectKeys.all })
}

/** Puts an updated task into every cached board / list / detail that shows it. */
function replaceTaskEverywhere(client: QueryClient, task: Task) {
  client.setQueriesData<Board>({ queryKey: taskKeys.boards() }, (board) =>
    board
      ? {
          ...board,
          columns: board.columns.map((column) => ({
            ...column,
            tasks: column.tasks.map((item) => (item.id === task.id ? { ...item, ...task } : item)),
          })),
        }
      : board,
  )
  client.setQueriesData<Paginated<Task>>({ queryKey: taskKeys.lists() }, (page) =>
    page
      ? {
          ...page,
          items: page.items.map((item) => (item.id === task.id ? { ...item, ...task } : item)),
        }
      : page,
  )
  client.setQueryData<Task>(taskKeys.detail(task.id), (current) =>
    current ? { ...current, ...task } : current,
  )
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export interface MoveTaskVariables {
  task: Task
  to: TaskStatus
  /** Index in the whole column of the project (what the API expects); null = at the end. */
  position: number | null
  /** Where the card should appear in the column on screen (filtered boards differ). */
  visualIndex: number
}

/**
 * Drag & drop with an optimistic update: the card moves at once in every cached board
 * and list, and goes back if the API refuses (e.g. 403 when an assignee drops it in Completed).
 */
export function useMoveTask() {
  const client = useQueryClient()

  return useMutation({
    mutationFn: ({ task, to, position }: MoveTaskVariables) =>
      tasksApi.move(task.id, { status: to, position }),

    onMutate: async ({ task, to, visualIndex }) => {
      await client.cancelQueries({ queryKey: taskKeys.all })
      const snapshot: [QueryKey, unknown][] = client.getQueriesData({ queryKey: taskKeys.all })
      const moved: Task = {
        ...task,
        status: { value: to, label: STATUS_LABELS[to] },
        progress: to === 'completed' ? 100 : task.progress,
      }

      client.setQueriesData<Board>({ queryKey: taskKeys.boards() }, (board) => {
        if (!board || board.project.id !== task.project?.id) return board
        const columns = board.columns.map((column) => ({
          ...column,
          tasks: column.tasks.filter((item) => item.id !== task.id),
        }))
        const target = columns.find((column) => column.status.value === to)
        if (target) target.tasks.splice(visualIndex, 0, moved)
        return {
          ...board,
          columns: columns.map((column) => ({ ...column, count: column.tasks.length })),
        }
      })
      client.setQueriesData<Paginated<Task>>({ queryKey: taskKeys.lists() }, (page) =>
        page
          ? { ...page, items: page.items.map((item) => (item.id === task.id ? moved : item)) }
          : page,
      )
      return { snapshot }
    },

    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data)
    },

    onSettled: (_data, _error, { task }) => invalidateAfterTaskChange(client, task.project?.slug),
  })
}

export function useUpdateTaskProgress() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, progress }: { id: number; progress: number }) =>
      tasksApi.progress(id, progress),
    onSuccess: ({ data }) => {
      replaceTaskEverywhere(client, data)
      invalidateAfterTaskChange(client, data.project?.slug)
    },
  })
}

export function useCreateTask(slug: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (values: TaskCreateValues) => tasksApi.create(slug, values),
    onSuccess: () => invalidateAfterTaskChange(client, slug),
  })
}

export function useUpdateTask() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: TaskUpdateValues }) =>
      tasksApi.update(id, values),
    onSuccess: ({ data }) => {
      replaceTaskEverywhere(client, data)
      invalidateAfterTaskChange(client, data.project?.slug)
    },
  })
}

export function useDeleteTask() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (task: Task) => tasksApi.delete(task.id),
    onSuccess: (_result, task) => {
      client.removeQueries({ queryKey: taskKeys.detail(task.id) })
      invalidateAfterTaskChange(client, task.project?.slug)
    },
  })
}

/** Labels of App\Enums\TaskStatus (`pending` is shown as "To-do"). */
export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'To-do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  completed: 'Completed',
}
