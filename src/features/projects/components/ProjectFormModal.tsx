import { zodResolver } from '@hookform/resolvers/zod'
import { FolderKanban } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  Alert,
  Button,
  Checkbox,
  Field,
  FileDropzone,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { usePermission } from '@/features/auth/hooks'
import {
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_MB,
  MAX_FILES_PER_UPLOAD,
} from '@/features/files/constants'
import { useTeamOptions } from '@/features/teams/hooks'
import { UserPicker } from '@/features/users/components/UserPicker'
import { useUsersByRole } from '@/features/users/hooks'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useCreateProject, useUpdateProject } from '../hooks'
import { PRIORITY_OPTIONS, PROJECT_STATUS_OPTIONS } from '../options'
import type { Project } from '../types'

// Same limits as StoreProjectRequest / UpdateProjectRequest.
const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter the project name.').max(150),
    type: z.string().trim().max(50),
    description: z.string().trim().max(5000),
    priority: z.enum(['low', 'medium', 'high', 'critical'], 'Choose a priority.'),
    status: z.enum(['pending', 'in_progress', 'on_hold', 'completed', 'cancelled']),
    start_date: z.string().min(1, 'Choose the start date.'),
    deadline: z.string().min(1, 'Choose the deadline.'),
    manager_id: z.string(),
    team_ids: z.array(z.number()),
    guests: z.array(z.custom<UserSummary>()),
    files: z.array(z.instanceof(File)),
  })
  .refine(
    (values) => !values.start_date || !values.deadline || values.deadline >= values.start_date,
    {
      path: ['deadline'],
      message: 'The deadline must be on or after the start date.',
    },
  )

type FormValues = z.infer<typeof schema>

export interface ProjectFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this project; omit to create a new one. */
  project?: Project
  onSaved?: (project: Project) => void
}

/**
 * New Project / Edit Project.
 * Create also takes teams, guests and files (one request, multipart when files are added);
 * edit changes the details only — teams and guests are managed on the project page.
 */
export function ProjectFormModal({ open, onOpenChange, project, onSaved }: ProjectFormModalProps) {
  const isEdit = project !== undefined
  // Only admins may pick the manager; otherwise the creator becomes the manager.
  const canChangeManager = usePermission('projects.manage-all')
  const managers = useUsersByRole('project_manager', open && canChangeManager)
  const teams = useTeamOptions(open && !isEdit)

  const create = useCreateProject()
  const update = useUpdateProject(project?.slug ?? '')
  const saving = create.isPending || update.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(project) })

  // Fresh values every time the modal opens (create: empty; edit: the current project).
  useEffect(() => {
    if (open) reset(toFormValues(project))
  }, [open, project, reset])

  const onSubmit = handleSubmit(async (values) => {
    const common = {
      name: values.name,
      type: values.type || null,
      description: values.description || null,
      priority: values.priority,
      status: values.status,
      start_date: values.start_date,
      deadline: values.deadline,
      manager_id: canChangeManager && values.manager_id ? Number(values.manager_id) : undefined,
    }

    try {
      const result = isEdit
        ? await update.mutateAsync(common)
        : await create.mutateAsync({
            ...common,
            team_ids: values.team_ids.length > 0 ? values.team_ids : undefined,
            guest_ids:
              values.guests.length > 0 ? values.guests.map((guest) => guest.id) : undefined,
            files: values.files,
          })
      notify.success(result.message ?? (isEdit ? 'Project updated.' : 'Project created.'))
      onOpenChange(false)
      onSaved?.(result.data)
    } catch (error) {
      // 422 → on the fields (guest_ids.N → guests, files.N → files); anything else → above the form.
      if (
        !applyServerErrors(error, setError, {
          guest_ids: 'guests',
          team_ids: 'team_ids',
          files: 'files',
        })
      ) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  const fileError = errors.files?.message

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !saving && onOpenChange(next)}
      title={isEdit ? 'Edit Project' : 'New Project'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={saving} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Add Project'}
          </Button>
        </>
      }
    >
      <form id="project-form" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-6">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-6">
            {errors.root.server.message}
          </Alert>
        )}

        <Field label="Project Name" error={errors.name?.message} required className="sm:col-span-4">
          <Input placeholder="Project Name" leadingIcon={<FolderKanban />} {...register('name')} />
        </Field>
        <Field label="Priority" error={errors.priority?.message} required className="sm:col-span-2">
          <Select options={PRIORITY_OPTIONS} {...register('priority')} />
        </Field>

        <Field
          label="Type"
          error={errors.type?.message}
          hint="e.g. SaaS, Mobile app"
          className="sm:col-span-3"
        >
          <Input placeholder="Project Type" {...register('type')} />
        </Field>
        <Field label="Status" error={errors.status?.message} className="sm:col-span-3">
          <Select options={PROJECT_STATUS_OPTIONS} {...register('status')} />
        </Field>

        <Field
          label="Start Date"
          error={errors.start_date?.message}
          required
          className="sm:col-span-3"
        >
          <Input type="date" {...register('start_date')} />
        </Field>
        <Field label="Deadline" error={errors.deadline?.message} required className="sm:col-span-3">
          <Input type="date" {...register('deadline')} />
        </Field>

        {canChangeManager && (
          <Field
            label="Project Manager"
            error={errors.manager_id?.message}
            hint={isEdit ? undefined : 'Leave empty to manage it yourself.'}
            className="sm:col-span-6"
          >
            <Select
              placeholder={isEdit ? undefined : 'Me'}
              options={(managers.data ?? []).map((user) => ({
                value: String(user.id),
                label: user.name,
              }))}
              disabled={managers.isPending}
              {...register('manager_id')}
            />
          </Field>
        )}

        <Field label="Description" error={errors.description?.message} className="sm:col-span-6">
          <Textarea
            rows={3}
            placeholder="What is this project about?"
            {...register('description')}
          />
        </Field>

        {!isEdit && (
          <>
            <fieldset className="sm:col-span-6">
              <legend className="mb-1.5 text-xs font-medium text-muted">Teams</legend>
              {teams.isPending ? (
                <Skeleton className="h-8 w-full" />
              ) : (
                <Controller
                  control={control}
                  name="team_ids"
                  render={({ field }) => (
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {(teams.data ?? []).map((team) => (
                        <Checkbox
                          key={team.id}
                          label={team.name}
                          checked={field.value.includes(team.id)}
                          onChange={(event) =>
                            field.onChange(
                              event.target.checked
                                ? [...field.value, team.id]
                                : field.value.filter((id) => id !== team.id),
                            )
                          }
                        />
                      ))}
                      {teams.data?.length === 0 && (
                        <p className="text-xs text-muted">No teams yet.</p>
                      )}
                    </div>
                  )}
                />
              )}
              {errors.team_ids && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {errors.team_ids.message}
                </p>
              )}
            </fieldset>

            <div className="sm:col-span-6">
              <Controller
                control={control}
                name="guests"
                render={({ field }) => (
                  <UserPicker
                    label="Add Guests"
                    placeholder="Search by name"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.guests && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {errors.guests.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-6">
              <p className="mb-1.5 text-xs font-medium text-muted">Add Project Files</p>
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
              {fileError && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {fileError}
                </p>
              )}
            </div>
          </>
        )}
      </form>
    </Modal>
  )
}

function toFormValues(project?: Project): FormValues {
  return {
    name: project?.name ?? '',
    type: project?.type ?? '',
    description: project?.description ?? '',
    priority: project?.priority.value ?? 'medium',
    status: project?.status.value ?? 'pending',
    start_date: project?.start_date ?? '',
    deadline: project?.deadline ?? '',
    manager_id: project?.manager ? String(project.manager.id) : '',
    team_ids: [],
    guests: [],
    files: [],
  }
}
