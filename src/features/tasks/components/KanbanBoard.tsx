import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type {
  Announcements,
  DragEndEvent,
  DragStartEvent,
  KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { STATUS_LABELS, useMoveTask } from '../hooks'
import type { BoardColumn, Task, TaskStatus } from '../types'
import { TaskCard } from './TaskCard'

const COLUMN_HEADER: Record<TaskStatus, string> = {
  pending: 'bg-column-pending',
  in_progress: 'bg-column-in-progress',
  in_review: 'bg-column-in-review',
  completed: 'bg-column-completed',
}

const COLUMN_DOT: Record<TaskStatus, string> = {
  pending: 'bg-subtle',
  in_progress: 'bg-primary',
  in_review: 'bg-[#c026d3]',
  completed: 'bg-success',
}

const COLUMN_ORDER: TaskStatus[] = ['pending', 'in_progress', 'in_review', 'completed']

/**
 * Keyboard moves for a board with several columns (dnd-kit's built-in getter only knows
 * one list): ← / → jump to the top of the previous / next column, ↑ / ↓ move inside
 * the column. Columns are droppables named after their status, and each column's
 * SortableContext has the same id, so a card's column is its sortable `containerId`.
 */
const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { context } = args
  if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') {
    return sortableKeyboardCoordinates(event, args)
  }

  const overId = context.over?.id ?? context.active?.id
  if (overId === undefined) return undefined
  const current =
    typeof overId === 'string'
      ? overId
      : (context.droppableContainers.get(overId)?.data.current?.sortable?.containerId as
          string | undefined)
  const index = COLUMN_ORDER.indexOf(current as TaskStatus)
  if (index === -1) return undefined

  const next = COLUMN_ORDER[index + (event.code === 'ArrowRight' ? 1 : -1)]
  const rect = next ? context.droppableRects.get(next) : undefined
  if (!rect) return undefined

  event.preventDefault()
  // A little inside the column's top-left corner: lands above its first card.
  return { x: rect.left + 8, y: rect.top + 8 }
}

export interface KanbanBoardProps {
  columns: BoardColumn[]
  onOpenTask: (task: Task) => void
  /** "Add Task +" in each column (project managers on a single-project board). */
  onAddTask?: (status: TaskStatus) => void
  /**
   * Cards can be reordered inside a column (single-project board). Boards that mix
   * projects only move cards between columns: positions are per project.
   */
  reorderable?: boolean
  showProject?: boolean
}

/** Four status columns with drag & drop (mouse, touch and keyboard). */
export function KanbanBoard({
  columns,
  onOpenTask,
  onAddTask,
  reorderable = true,
  showProject = false,
}: KanbanBoardProps) {
  const move = useMoveTask()
  const [activeTask, setActiveTask] = useState<Task | null>(null)

  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so clicks stay clicks.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: boardKeyboardCoordinates }),
  )

  const findTask = (id: string | number) =>
    columns.flatMap((column) => column.tasks).find((task) => task.id === Number(id))
  const columnOf = (task: Task) =>
    columns.find((column) => column.status.value === task.status.value)

  const onDragStart = ({ active }: DragStartEvent) => setActiveTask(findTask(active.id) ?? null)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null)
    const task = findTask(active.id)
    if (!task || !over) return

    const source = columnOf(task)
    const overTask = typeof over.id === 'number' ? findTask(over.id) : undefined
    const target = overTask
      ? columnOf(overTask)
      : columns.find((column) => column.status.value === over.id)
    if (!source || !target) return

    const sameColumn = source.status.value === target.status.value
    if (sameColumn && (!reorderable || !overTask || overTask.id === task.id)) return

    // Only the reviewer or a manager completes / reopens a task (the API would answer 403).
    const touchesCompleted =
      target.status.value === 'completed' || source.status.value === 'completed'
    if (!sameColumn && touchesCompleted && !task.can?.complete) {
      notify.warning('Only the reviewer or the project manager can complete or reopen this task.')
      return
    }

    // `position` is the index in the whole column (the board may be filtered), so it comes
    // from the card dropped on; `visualIndex` is where the card goes on this board.
    let position: number | null = null
    let visualIndex = target.tasks.filter((item) => item.id !== task.id).length
    if (overTask && reorderable) {
      position = overTask.position
      visualIndex = target.tasks.findIndex((item) => item.id === overTask.id)
    }

    move.mutate({ task, to: target.status.value, position, visualIndex })
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up task ${findTask(active.id)?.title ?? ''}.`,
    onDragOver: ({ over }) => (over ? `Over ${describeTarget(over.id)}.` : 'Not over a column.'),
    onDragEnd: ({ over }) =>
      over ? `Dropped on ${describeTarget(over.id)}.` : 'Dropped outside the board, nothing moved.',
    onDragCancel: () => 'Moving cancelled.',
  }
  const describeTarget = (id: string | number) => {
    const overTask = typeof id === 'number' ? findTask(id) : undefined
    if (overTask) return `task ${overTask.title} in ${overTask.status.label}`
    return `the ${STATUS_LABELS[id as TaskStatus] ?? ''} column`
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveTask(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'To move a task, press space or enter to pick it up, use the arrow keys to move it, ' +
            'then press space or enter to drop it, or escape to cancel.',
        },
      }}
    >
      {/* Horizontal scroll on small screens; four equal columns on wide ones. */}
      <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        <div className="grid min-w-[60rem] grid-cols-4 items-start gap-4">
          {columns.map((column) => (
            <KanbanColumn
              key={column.status.value}
              column={column}
              onOpenTask={onOpenTask}
              onAddTask={onAddTask}
              showProject={showProject}
            />
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} showProject={showProject} overlay />}
      </DragOverlay>
    </DndContext>
  )
}

function KanbanColumn({
  column,
  onOpenTask,
  onAddTask,
  showProject,
}: {
  column: BoardColumn
  onOpenTask: (task: Task) => void
  onAddTask?: (status: TaskStatus) => void
  showProject: boolean
}) {
  const status = column.status.value
  // The whole column is a drop target, so empty columns accept cards too.
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <section
      aria-label={`${column.status.label} (${column.count})`}
      className={cn(
        'flex flex-col overflow-hidden rounded-card border border-border/60 bg-surface shadow-card',
        isOver && 'ring-2 ring-primary/30',
      )}
    >
      <header className={cn('flex items-center justify-between px-4 py-3', COLUMN_HEADER[status])}>
        <h2 className="flex items-center gap-1.5 text-xs font-semibold">
          <span aria-hidden className={cn('size-1.5 rounded-full', COLUMN_DOT[status])} />
          {status === 'completed' ? 'Completed Tasks' : column.status.label}
        </h2>
        <span className="rounded-full bg-surface/70 px-2 text-[11px] text-muted">
          {column.count}
        </span>
      </header>

      <div ref={setNodeRef} className="flex min-h-40 flex-1 flex-col gap-3 p-3">
        {onAddTask && (
          <Button variant="dashed" size="sm" fullWidth onClick={() => onAddTask(status)}>
            Add Task <Plus />
          </Button>
        )}
        <SortableContext
          id={status}
          items={column.tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onOpen={onOpenTask}
              showProject={showProject}
            />
          ))}
        </SortableContext>
        {column.tasks.length === 0 && (
          <p className="py-6 text-center text-xs text-subtle">No tasks</p>
        )}
      </div>
    </section>
  )
}

function SortableTaskCard({
  task,
  onOpen,
  showProject,
}: {
  task: Task
  onOpen: (task: Task) => void
  showProject: boolean
}) {
  // Cards the user may not move (task.can.move = false) stay put.
  const canMove = task.can?.move ?? false
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !canMove,
  })

  return (
    <TaskCard
      ref={setNodeRef}
      task={task}
      onOpen={onOpen}
      showProject={showProject}
      dragging={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(canMove && 'cursor-grab touch-none')}
      {...attributes}
      {...listeners}
      aria-roledescription={canMove ? 'Draggable task' : undefined}
    />
  )
}
