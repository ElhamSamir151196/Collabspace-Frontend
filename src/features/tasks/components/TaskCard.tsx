import { CalendarDays, Paperclip } from 'lucide-react'
import type { ComponentProps, Ref } from 'react'
import { Avatar, AvatarGroup, Progress } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Task } from '../types'
import { PriorityBadge } from './PriorityBadge'

export interface TaskCardProps extends Omit<ComponentProps<'article'>, 'onClick'> {
  task: Task
  /** Opens the task details. */
  onOpen?: (task: Task) => void
  /** Show the project name (boards that mix several projects). */
  showProject?: boolean
  /** Card being dragged (drawn faded in place). */
  dragging?: boolean
  /** Copy under the pointer while dragging. */
  overlay?: boolean
  ref?: Ref<HTMLElement>
}

/**
 * A Kanban card (Figma "Tasks"): title + priority, description, progress while in
 * progress, the reviewer while in review, then assignees, files and due date.
 */
export function TaskCard({
  task,
  onOpen,
  showProject,
  dragging,
  overlay,
  className,
  ref,
  ...props
}: TaskCardProps) {
  const status = task.status.value

  return (
    <article
      ref={ref}
      aria-label={task.title}
      className={cn(
        'rounded-lg bg-surface-muted/70 p-3 text-start transition-shadow',
        'hover:shadow-card focus-visible:outline-2 focus-visible:outline-primary',
        dragging && 'opacity-40',
        overlay && 'rotate-1 cursor-grabbing bg-surface shadow-lg',
        className,
      )}
      {...props}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        {/* The title is the button that opens the task, so a click on it is never a drag. */}
        <button
          type="button"
          onClick={() => onOpen?.(task)}
          onPointerDown={(event) => event.stopPropagation()}
          className="text-start text-sm font-semibold hover:text-primary focus-visible:outline-none"
        >
          {task.title}
        </button>
        <PriorityBadge priority={task.priority} />
      </div>

      {showProject && task.project && (
        <p className="mb-1 text-[11px] font-medium text-primary">{task.project.name}</p>
      )}
      {task.description && (
        <p className="mb-2 line-clamp-2 text-xs text-muted">{task.description}</p>
      )}

      {status === 'in_progress' && (
        <div className="mb-2">
          <div className="mb-1 flex justify-between text-[11px] text-muted">
            <span>Progress</span>
            <span>{task.progress}%</span>
          </div>
          <Progress value={task.progress} label={`${task.title} progress`} />
        </div>
      )}

      {status === 'in_review' && task.reviewer && (
        <div className="mb-2 flex items-center gap-1.5 text-[11px]">
          <Avatar name={task.reviewer.name} src={task.reviewer.avatar_url} size="xs" />
          <span className="truncate">{task.reviewer.name}</span>
          <span className="ms-auto text-muted">Reviewer</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        {task.assignees && task.assignees.length > 0 ? (
          <AvatarGroup people={task.assignees} max={3} />
        ) : (
          <span className="text-[11px] text-subtle">Unassigned</span>
        )}
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1" title="Files">
            {task.attachments_count ?? 0}
            <Paperclip className="size-3" aria-label="files" />
          </span>
          {task.due_date && (
            <span
              className={cn(
                'flex items-center gap-1',
                task.is_overdue && 'font-medium text-danger',
              )}
            >
              {formatDate(task.due_date)}
              <CalendarDays className="size-3" aria-label={task.is_overdue ? 'overdue' : 'due'} />
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
