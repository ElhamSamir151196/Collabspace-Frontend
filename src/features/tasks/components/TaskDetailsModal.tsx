import { CalendarClock, CalendarDays, Pencil, Trash2, Users } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  ErrorState,
  Modal,
  Progress,
  Select,
  Skeleton,
} from '@/components/ui'
import { TaskFiles } from '@/features/files/components/TaskFiles'
import { daysFromToday, formatDate, formatDue } from '@/lib/format'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { STATUS_LABELS, useDeleteTask, useMoveTask, useTask, useUpdateTaskProgress } from '../hooks'
import type { Task, TaskStatus } from '../types'
import { PriorityBadge } from './PriorityBadge'
import { TaskFormModal } from './TaskFormModal'

export interface TaskDetailsModalProps {
  /** The task to show; null closes the window. */
  taskId: number | null
  onClose: () => void
}

/** Everything about one task, plus progress, status and (managers) edit / delete. */
export function TaskDetailsModal({ taskId, onClose }: TaskDetailsModalProps) {
  const task = useTask(taskId ?? undefined)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const remove = useDeleteTask()

  const data = task.data

  return (
    <>
      <Modal
        open={taskId !== null && !editing}
        onOpenChange={(open) => !open && onClose()}
        title={data?.title ?? 'Task'}
        size="lg"
        footer={
          data &&
          (data.can?.update || data.can?.delete) && (
            <>
              {data.can.delete && (
                <Button
                  variant="ghost"
                  className="me-auto text-danger"
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 /> Delete
                </Button>
              )}
              {data.can.update && (
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
              )}
            </>
          )
        }
      >
        {task.error ? (
          <ErrorState error={task.error} onRetry={() => void task.refetch()} />
        ) : !data ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <TaskDetails task={data} />
        )}
      </Modal>

      {data?.project && (
        <TaskFormModal
          open={editing}
          onOpenChange={setEditing}
          projectSlug={data.project.slug}
          task={data}
        />
      )}

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete task?"
        description={
          <>
            <strong className="text-foreground">{data?.title}</strong> and its files will be
            deleted. This can&apos;t be undone.
          </>
        }
        confirmLabel="Delete task"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          data &&
          remove.mutate(data, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Task deleted.')
              setDeleting(false)
              onClose()
            },
            onError: () => setDeleting(false),
          })
        }
      />
    </>
  )
}

function TaskDetails({ task }: { task: Task }) {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary" dot>
          {task.status.label}
        </Badge>
        <PriorityBadge priority={task.priority} />
        {task.project && (
          <Link
            to={`/projects/${task.project.slug}`}
            className="text-xs font-medium text-primary hover:underline"
          >
            {task.project.name}
          </Link>
        )}
        {task.team && (
          <Badge
            className="text-secondary"
            style={{ backgroundColor: task.team.color ?? undefined }}
          >
            {task.team.name}
          </Badge>
        )}
      </div>

      {task.description ? (
        <p className="text-sm whitespace-pre-line">{task.description}</p>
      ) : (
        <p className="text-sm text-muted">No description.</p>
      )}

      <dl className="grid gap-4 sm:grid-cols-3">
        <Info icon={<CalendarDays />} label="Start date">
          {task.start_date ? formatDate(task.start_date) : '—'}
        </Info>
        <Info icon={<CalendarClock />} label="Due date">
          {task.due_date ? (
            <span className={cn(task.is_overdue && 'text-danger')}>
              {formatDate(task.due_date)}
              {/* "due today" / "2 days overdue" adds something; "due Dec 20" would repeat the date. */}
              {Math.abs(daysFromToday(task.due_date)) <= 1 || task.is_overdue ? (
                <span className="ms-1 text-xs text-muted">({formatDue(task.due_date)})</span>
              ) : null}
            </span>
          ) : (
            '—'
          )}
        </Info>
        <Info icon={<Users />} label="Reviewer">
          {task.reviewer ? (
            <span className="flex items-center gap-1.5">
              <Avatar name={task.reviewer.name} src={task.reviewer.avatar_url} size="xs" />
              {task.reviewer.name}
            </span>
          ) : (
            '—'
          )}
        </Info>
      </dl>

      <div>
        <h3 className="mb-2 text-xs font-medium text-muted">Assignees</h3>
        {task.assignees && task.assignees.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {task.assignees.map((user) => (
              <li
                key={user.id}
                className="flex items-center gap-1.5 rounded-full bg-surface-muted py-0.5 ps-0.5 pe-2.5 text-xs"
              >
                <Avatar name={user.name} src={user.avatar_url} size="xs" />
                {user.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nobody yet.</p>
        )}
      </div>

      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        {/* New key when the saved value changes, so the slider starts from it again. */}
        <ProgressControl key={`${task.id}-${task.progress}`} task={task} />
        <StatusControl task={task} />
      </div>

      <div className="border-t border-border pt-4">
        <TaskFiles taskId={task.id} taskTitle={task.title} />
      </div>
    </div>
  )
}

function Info({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span aria-hidden className="mt-0.5 text-muted [&_svg]:size-4">
        {icon}
      </span>
      <div>
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className="text-sm font-medium">{children}</dd>
      </div>
    </div>
  )
}

/** Progress slider for assignees, the reviewer and managers; read-only for others. */
function ProgressControl({ task }: { task: Task }) {
  const id = useId()
  const save = useUpdateTaskProgress()
  const [value, setValue] = useState(task.progress)

  const canEdit = (task.can?.update_progress ?? false) && task.status.value !== 'completed'

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-medium text-muted">
          Progress
        </label>
        <span className="text-sm font-semibold">{value}%</span>
      </div>
      {canEdit ? (
        <>
          <input
            id={id}
            type="range"
            min={0}
            max={100}
            step={5}
            value={value}
            onChange={(event) => setValue(Number(event.target.value))}
            className="w-full accent-primary"
          />
          {value !== task.progress && (
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                loading={save.isPending}
                onClick={() =>
                  save.mutate(
                    { id: task.id, progress: value },
                    { onSuccess: ({ message }) => notify.success(message ?? 'Progress saved.') },
                  )
                }
              >
                Save progress
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setValue(task.progress)}>
                Reset
              </Button>
            </div>
          )}
        </>
      ) : (
        <Progress value={task.progress} label="Task progress" />
      )}
    </div>
  )
}

/**
 * "Move to" without drag & drop (keyboard and screen-reader friendly).
 * Completed is offered only to the reviewer and managers, like on the board.
 */
function StatusControl({ task }: { task: Task }) {
  const id = useId()
  const move = useMoveTask()
  const canMove = task.can?.move ?? false
  const canComplete = task.can?.complete ?? false
  const isCompleted = task.status.value === 'completed'

  const options = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
    // Moving into or out of Completed needs the "complete" right.
    disabled:
      status !== task.status.value && (status === 'completed' || isCompleted) && !canComplete,
  }))

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted">
        Move to
      </label>
      <Select
        id={id}
        options={options}
        value={task.status.value}
        disabled={!canMove || move.isPending}
        onChange={(event) => {
          const to = event.target.value as TaskStatus
          move.mutate(
            { task, to, position: null, visualIndex: Number.MAX_SAFE_INTEGER },
            { onSuccess: () => notify.success(`Moved to ${STATUS_LABELS[to]}.`) },
          )
        }}
      />
      {!canMove && <p className="mt-1 text-[11px] text-muted">You can&apos;t move this task.</p>}
      {canMove && !canComplete && (
        <p className="mt-1 text-[11px] text-muted">
          Only the reviewer or a manager can complete it.
        </p>
      )}
    </div>
  )
}
