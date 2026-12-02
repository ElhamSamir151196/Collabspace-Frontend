import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Card, ErrorState, Progress, Skeleton } from '@/components/ui'
import { TaskDetailsModal } from '@/features/tasks/components/TaskDetailsModal'
import { useTasks } from '@/features/tasks/hooks'
import type { Task } from '@/features/tasks/types'
import { cn } from '@/lib/utils'
import { useProfileContext } from '../context'

/**
 * Tasks tab (Figma "Profile / tasks"): the user's open tasks with their progress,
 * and the done ones. Only tasks the viewer may see are listed.
 */
export function ProfileTasksPage() {
  const { user, isMe } = useProfileContext()
  const tasks = useTasks(
    isMe
      ? { mine: true, sort: 'due_date', per_page: 100 }
      : { assignee_id: user.id, sort: 'due_date', per_page: 100 },
  )
  const [openTaskId, setOpenTaskId] = useState<number | null>(null)

  if (tasks.error && !tasks.data) {
    return (
      <Card>
        <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} />
      </Card>
    )
  }
  if (!tasks.data) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    )
  }

  const open = tasks.data.items.filter((task) => task.status.value !== 'completed')
  const done = tasks.data.items.filter((task) => task.status.value === 'completed')

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <TaskColumn title="To do" tasks={open} onOpen={setOpenTaskId} />
        <TaskColumn title="Done" tasks={done} onOpen={setOpenTaskId} done />
      </div>
      <TaskDetailsModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
    </>
  )
}

function TaskColumn({
  title,
  tasks,
  onOpen,
  done = false,
}: {
  title: string
  tasks: Task[]
  onOpen: (id: number) => void
  done?: boolean
}) {
  return (
    <Card className="overflow-hidden p-0">
      <header
        className={cn(
          'flex items-center justify-between px-4 py-3',
          done ? 'bg-column-completed text-success' : 'bg-surface-muted',
        )}
      >
        <h2 className="font-semibold">{title}</h2>
        <span className="text-sm text-muted">{tasks.length}</span>
      </header>
      {tasks.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted">
          {done ? 'Nothing completed yet.' : 'No open tasks.'}
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th scope="col" className="px-4 pt-3 pb-1 text-start font-medium">
                Name
              </th>
              <th scope="col" className="px-4 pt-3 pb-1 text-end font-medium">
                {done ? 'Done' : 'Progress'}
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id}>
                <td className="px-4 py-2" colSpan={done ? 1 : 2}>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpen(task.id)}
                      className="truncate text-start text-xs font-medium hover:text-primary"
                    >
                      {task.title}
                    </button>
                    {!done && <span className="text-[11px] text-muted">{task.progress}%</span>}
                  </div>
                  {task.project && <p className="text-[11px] text-muted">{task.project.name}</p>}
                  <Progress
                    value={done ? 100 : task.progress}
                    tone={done ? 'success' : 'primary'}
                    className="mt-1.5"
                    label={`${task.title} progress`}
                  />
                </td>
                {done && (
                  <td className="px-4 py-2 text-end align-middle">
                    <CheckCircle2 className="ms-auto size-4 text-success" aria-label="Completed" />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}
