import { ListChecks } from 'lucide-react'
import { Link } from 'react-router'
import { Card, CardHeader, EmptyState, Progress } from '@/components/ui'
import { PriorityBadge } from '@/features/tasks/components/PriorityBadge'
import { formatDue } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Task } from '@/types/models'
import { ViewAllLink } from './ViewAllLink'

/** "Tasks": my open tasks, the ones due first on top. */
export function MyTasksCard({ tasks }: { tasks: Task[] }) {
  return (
    <Card>
      <CardHeader title="Tasks" action={<ViewAllLink to="/tasks" label="tasks" />} />
      {tasks.length === 0 ? (
        <EmptyState
          icon={<ListChecks />}
          title="No open tasks"
          description="Tasks assigned to you will show up here."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {tasks.map((task) => (
            <li key={task.id}>
              <Link
                to={task.project ? `/projects/${task.project.slug}/tasks` : '/tasks'}
                className="block rounded-lg border border-border p-3 transition-colors hover:bg-surface-muted/60"
              >
                <div className="mb-1 flex items-start justify-between gap-2">
                  <span className="text-sm font-medium">{task.title}</span>
                  <PriorityBadge priority={task.priority} />
                </div>
                <div className="mb-2 flex items-center justify-between text-[11px]">
                  <span className={cn(task.is_overdue ? 'font-medium text-danger' : 'text-muted')}>
                    {task.due_date ? formatDue(task.due_date) : 'No due date'}
                  </span>
                  <span className="text-muted">{task.progress}%</span>
                </div>
                <Progress value={task.progress} label={`${task.title} progress`} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
