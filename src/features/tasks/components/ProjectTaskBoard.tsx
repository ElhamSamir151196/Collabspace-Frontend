import { ListChecks } from 'lucide-react'
import { Card, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { STATUS_LABELS, useBoard, useTasks } from '../hooks'
import type { BoardColumn, BoardParams, Task, TaskStatus } from '../types'
import { KanbanBoard } from './KanbanBoard'

export interface ProjectTaskBoardProps {
  /** One project's board; omit to show tasks from every project. */
  projectSlug?: string
  filters: BoardParams
  onOpenTask: (task: Task) => void
  onAddTask?: (status: TaskStatus) => void
}

/** Loads the right data for the board and handles loading / error / empty states. */
export function ProjectTaskBoard({
  projectSlug,
  filters,
  onOpenTask,
  onAddTask,
}: ProjectTaskBoardProps) {
  return projectSlug ? (
    <SingleProjectBoard
      slug={projectSlug}
      filters={filters}
      onOpenTask={onOpenTask}
      onAddTask={onAddTask}
    />
  ) : (
    <AllProjectsBoard filters={filters} onOpenTask={onOpenTask} />
  )
}

function SingleProjectBoard({
  slug,
  filters,
  onOpenTask,
  onAddTask,
}: {
  slug: string
  filters: BoardParams
  onOpenTask: (task: Task) => void
  onAddTask?: (status: TaskStatus) => void
}) {
  const board = useBoard(slug, filters)

  if (board.error && !board.data) {
    return (
      <Card>
        <ErrorState error={board.error} onRetry={() => void board.refetch()} />
      </Card>
    )
  }
  if (!board.data) return <BoardSkeleton />

  return (
    <div aria-busy={board.isFetching}>
      <KanbanBoard columns={board.data.columns} onOpenTask={onOpenTask} onAddTask={onAddTask} />
    </div>
  )
}

const LIST_LIMIT = 100

/**
 * Every project at once (GET /tasks), grouped by status. Positions are per project, so
 * cards here only move between columns (they go to the end of the column in their project).
 */
function AllProjectsBoard({
  filters,
  onOpenTask,
}: {
  filters: BoardParams
  onOpenTask: (task: Task) => void
}) {
  const tasks = useTasks({ ...filters, sort: 'position', per_page: LIST_LIMIT })

  if (tasks.error && !tasks.data) {
    return (
      <Card>
        <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} />
      </Card>
    )
  }
  if (!tasks.data) return <BoardSkeleton />

  if (tasks.data.items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<ListChecks />}
          title="No tasks here"
          description={
            filters.mine
              ? 'Tasks assigned to you will show up here. Try "All Tasks" to see everything.'
              : 'Tasks from your projects will show up here.'
          }
        />
      </Card>
    )
  }

  const columns: BoardColumn[] = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((status) => {
    const columnTasks = tasks.data.items.filter((task) => task.status.value === status)
    return {
      status: { value: status, label: STATUS_LABELS[status] },
      count: columnTasks.length,
      tasks: columnTasks,
    }
  })
  const total = tasks.data.pagination.total ?? tasks.data.items.length

  return (
    <div aria-busy={tasks.isFetching}>
      {total > LIST_LIMIT && (
        <p className="mb-3 text-xs text-muted">
          Showing the first {LIST_LIMIT} of {total} tasks. Pick a project or a filter to narrow them
          down.
        </p>
      )}
      <KanbanBoard columns={columns} onOpenTask={onOpenTask} reorderable={false} showProject />
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div className="grid min-w-[60rem] grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </Card>
        ))}
      </div>
    </div>
  )
}
