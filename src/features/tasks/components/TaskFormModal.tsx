import { zodResolver } from '@hookform/resolvers/zod'
import { ClipboardList } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, Button, Field, FileDropzone, Input, Modal, Select, Textarea } from '@/components/ui'
import {
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_MB,
  MAX_FILES_PER_UPLOAD,
} from '@/features/files/constants'
import { useProjectMembers, useProjectTeams } from '@/features/projects/hooks'
import { PRIORITY_OPTIONS } from '@/features/projects/options'
import { UserPicker } from '@/features/users/components/UserPicker'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { STATUS_LABELS, useCreateTask, useUpdateTask } from '../hooks'
import type { Task, TaskStatus } from '../types'

// Same limits as StoreTaskRequest / UpdateTaskRequest.
const schema = z
  .object({
    title: z.string().trim().min(1, 'Enter the task name.').max(150),
    description: z.string().trim().max(5000),
    team_id: z.string().min(1, 'Choose the team doing this task.'),
    status: z.enum(['pending', 'in_progress', 'in_review', 'completed']),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
    start_date: z.string(),
    due_date: z.string(),
    reviewer_id: z.string(),
    assignees: z.array(z.custom<UserSummary>()),
    files: z.array(z.instanceof(File)),
  })
  .refine((v) => !v.start_date || !v.due_date || v.due_date >= v.start_date, {
    path: ['due_date'],
    message: 'The end date must be on or after the start date.',
  })

type FormValues = z.infer<typeof schema>

const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as TaskStatus[]).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}))

export interface TaskFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The project the task belongs to. */
  projectSlug: string
  /** Edit this task; omit to create one. */
  task?: Task
  /** Column the "Add Task +" button was in. */
  initialStatus?: TaskStatus
}

/**
 * Create Task / Edit Task (project managers and admins).
 * Team, reviewer and assignees come from the project; files only on create
 * (task files are managed on the task later).
 */
export function TaskFormModal({
  open,
  onOpenChange,
  projectSlug,
  task,
  initialStatus,
}: TaskFormModalProps) {
  const isEdit = task !== undefined
  // Only needed while the form is open.
  const teams = useProjectTeams(projectSlug, open)
  const members = useProjectMembers(projectSlug, open)
  const create = useCreateTask(projectSlug)
  const update = useUpdateTask()
  const saving = create.isPending || update.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(task, initialStatus),
  })

  useEffect(() => {
    if (open) reset(toFormValues(task, initialStatus))
  }, [open, task, initialStatus, reset])

  const onSubmit = handleSubmit(async (values) => {
    const body = {
      title: values.title,
      description: values.description || null,
      team_id: Number(values.team_id),
      status: values.status,
      priority: values.priority,
      start_date: values.start_date || null,
      due_date: values.due_date || null,
      reviewer_id: values.reviewer_id ? Number(values.reviewer_id) : null,
      assignee_ids: values.assignees.map((user) => user.id),
    }
    try {
      const result = isEdit
        ? await update.mutateAsync({ id: task.id, values: body })
        : await create.mutateAsync({ ...body, files: values.files })
      notify.success(result.message ?? (isEdit ? 'Task updated.' : 'Task created.'))
      onOpenChange(false)
    } catch (error) {
      if (
        !applyServerErrors(error, setError, {
          assignee_ids: 'assignees',
          files: 'files',
        })
      ) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  const memberOptions = members.data ?? []

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !saving && onOpenChange(next)}
      title={isEdit ? 'Edit Task' : 'Create Task'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={saving} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-form" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-6">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-6">
            {errors.root.server.message}
          </Alert>
        )}

        <Field label="Task Name" error={errors.title?.message} required className="sm:col-span-6">
          <Input placeholder="Task Name" leadingIcon={<ClipboardList />} {...register('title')} />
        </Field>

        <Field label="Team" error={errors.team_id?.message} required className="sm:col-span-2">
          <Select
            placeholder={teams.isPending ? 'Loading…' : 'Choose a team'}
            options={(teams.data ?? []).map((team) => ({
              value: String(team.id),
              label: team.name,
            }))}
            {...register('team_id')}
          />
        </Field>
        <Field label="Status" error={errors.status?.message} className="sm:col-span-2">
          <Select options={STATUS_OPTIONS} {...register('status')} />
        </Field>
        <Field label="Priority" error={errors.priority?.message} className="sm:col-span-2">
          <Select options={PRIORITY_OPTIONS} {...register('priority')} />
        </Field>

        <Field label="Start Date" error={errors.start_date?.message} className="sm:col-span-3">
          <Input type="date" {...register('start_date')} />
        </Field>
        <Field label="End Date" error={errors.due_date?.message} className="sm:col-span-3">
          <Input type="date" {...register('due_date')} />
        </Field>

        <Field label="Description" error={errors.description?.message} className="sm:col-span-6">
          <Textarea rows={3} placeholder="What needs to be done?" {...register('description')} />
        </Field>

        <div className="sm:col-span-4">
          <Controller
            control={control}
            name="assignees"
            render={({ field }) => (
              <UserPicker
                label="Assignees"
                placeholder="Search project members"
                options={memberOptions}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          {errors.assignees && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.assignees.message}
            </p>
          )}
        </div>
        <Field
          label="Reviewer"
          error={errors.reviewer_id?.message}
          hint="Completes the task after review."
          className="sm:col-span-2"
        >
          <Select
            placeholder="No reviewer"
            options={memberOptions.map((user) => ({ value: String(user.id), label: user.name }))}
            {...register('reviewer_id')}
          />
        </Field>

        {!isEdit && (
          <div className="sm:col-span-6">
            <p className="mb-1.5 text-xs font-medium text-muted">Add Task Files</p>
            <Controller
              control={control}
              name="files"
              render={({ field }) => (
                <FileDropzone
                  files={field.value}
                  onChange={field.onChange}
                  accept={ALLOWED_EXTENSIONS}
                  maxFiles={MAX_FILES_PER_UPLOAD}
                  maxSizeMb={MAX_FILE_SIZE_MB}
                  disabled={saving}
                />
              )}
            />
            {errors.files && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {errors.files.message}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  )
}

function toFormValues(task?: Task, initialStatus?: TaskStatus): FormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    team_id: task?.team ? String(task.team.id) : '',
    status: task?.status.value ?? initialStatus ?? 'pending',
    priority: task?.priority.value ?? 'medium',
    start_date: task?.start_date ?? '',
    due_date: task?.due_date ?? '',
    reviewer_id: task?.reviewer ? String(task.reviewer.id) : '',
    assignees: task?.assignees ?? [],
    files: [],
  }
}
