import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, Clock, ImageIcon, Link2, Type } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Alert, Button, Field, FileDropzone, Input, Modal, Select, Textarea } from '@/components/ui'
import { useProjectChoices, useProjectMembers } from '@/features/projects/hooks'
import { UserPicker } from '@/features/users/components/UserPicker'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useCreateMeeting, useRescheduleMeeting, useUpdateMeeting } from '../hooks'
import type { Meeting } from '../types'
import { toIsoDate } from '../week'

// Same rules as StoreMeetingRequest / ValidatesMeetingSchedule.
const COVER_TYPES = ['jpg', 'jpeg', 'png', 'webp'] as const
const COVER_MAX_MB = 4

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240]

function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = minutes / 60
  return Number.isInteger(hours) ? `${hours} h` : `${Math.floor(hours)} h ${minutes % 60} min`
}

const schema = z.object({
  title: z.string().trim().min(1, 'Enter the meeting subject.').max(150),
  project_id: z.string().min(1, 'Choose the project.'),
  date: z.string().min(1, 'Choose the date.'),
  start_time: z.string().min(1, 'Choose the time.'),
  duration_minutes: z.string().min(1, 'Choose the duration.'),
  meeting_link: z
    .string()
    .trim()
    .max(500)
    .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), {
      message: 'Enter a link starting with http:// or https://',
    }),
  guests: z.array(z.custom<UserSummary>()),
  description: z.string().trim().max(2000),
  cover: z.array(z.instanceof(File)).max(1),
})

type FormValues = z.infer<typeof schema>

export interface MeetingFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this meeting; omit to create one. */
  meeting?: Meeting
  /** New meeting: preselected day ("2026-12-18") and project. */
  defaultDate?: string
  defaultProjectId?: number
}

/**
 * "New Meeting" (Figma) — project managers / admins.
 * Create: everything in one request. Edit: subject / link / note (PUT) and the time
 * (PATCH /reschedule, only when it changed). Guests and the cover are managed on the
 * meeting page after it exists.
 */
export function MeetingFormModal({
  open,
  onOpenChange,
  meeting,
  defaultDate,
  defaultProjectId,
}: MeetingFormModalProps) {
  const isEdit = meeting !== undefined
  const navigate = useNavigate()
  // The project list is only needed to create (a meeting can't change project).
  const projects = useProjectChoices(open && !isEdit)
  const create = useCreateMeeting()
  const update = useUpdateMeeting(meeting?.id ?? 0)
  const reschedule = useRescheduleMeeting(meeting?.id ?? 0)
  const saving = create.isPending || update.isPending || reschedule.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(meeting, defaultDate, defaultProjectId),
  })

  useEffect(() => {
    if (open) reset(toFormValues(meeting, defaultDate, defaultProjectId))
  }, [open, meeting, defaultDate, defaultProjectId, reset])

  // Guests must be members of the chosen project.
  const projectId = useWatch({ control, name: 'project_id' })
  const projectSlug = projects.data?.find((project) => String(project.id) === projectId)?.slug
  const members = useProjectMembers(projectSlug ?? '', open && !isEdit && Boolean(projectSlug))

  // Only projects where I may schedule meetings (manager of the project, or admin).
  const projectOptions = (projects.data ?? [])
    .filter((project) => project.can?.update)
    .map((project) => ({ value: String(project.id), label: project.name }))

  // A duration that isn't in the list (e.g. 50 min) stays selectable when editing.
  const durationOptions = [
    ...new Set([...DURATIONS, ...(meeting ? [meeting.duration_minutes] : [])]),
  ]
    .sort((a, b) => a - b)
    .map((minutes) => ({ value: String(minutes), label: durationLabel(minutes) }))

  const fieldMap = {
    participant_ids: 'guests',
    end_time: 'duration_minutes',
  } as const

  const onSubmit = handleSubmit(async (values) => {
    const schedule = {
      date: values.date,
      start_time: values.start_time,
      duration_minutes: Number(values.duration_minutes),
    }
    const details = {
      title: values.title,
      description: values.description || null,
      meeting_link: values.meeting_link || null,
    }
    try {
      if (!isEdit) {
        const result = await create.mutateAsync({
          ...details,
          ...schedule,
          project_id: Number(values.project_id),
          participant_ids: values.guests.map((user) => user.id),
          cover: values.cover[0] ?? null,
        })
        notify.success(result.message ?? 'Meeting scheduled.')
        onOpenChange(false)
        void navigate(`/meetings/${result.data.id}`)
        return
      }

      const detailsChanged =
        dirtyFields.title || dirtyFields.description || dirtyFields.meeting_link
      const scheduleChanged =
        dirtyFields.date || dirtyFields.start_time || dirtyFields.duration_minutes
      if (detailsChanged) await update.mutateAsync(details)
      if (scheduleChanged) await reschedule.mutateAsync(schedule)
      notify.success(scheduleChanged ? 'Meeting rescheduled.' : 'Meeting updated.')
      onOpenChange(false)
    } catch (error) {
      if (!applyServerErrors(error, setError, fieldMap)) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !saving && onOpenChange(next)}
      title={isEdit ? 'Edit Meeting' : 'New Meeting'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="meeting-form" loading={saving} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Add Meeting'}
          </Button>
        </>
      }
    >
      <form id="meeting-form" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-6">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-6">
            {errors.root.server.message}
          </Alert>
        )}

        <Field
          label="Meeting Subject"
          error={errors.title?.message}
          required
          className="sm:col-span-6"
        >
          <Input placeholder="Meeting Subject" leadingIcon={<Type />} {...register('title')} />
        </Field>

        {!isEdit && (
          <Field
            label="Project"
            error={errors.project_id?.message}
            required
            hint="Guests are chosen from its members."
            className="sm:col-span-6"
          >
            <Select
              placeholder={projects.isPending ? 'Loading…' : 'Choose a project'}
              options={projectOptions}
              {...register('project_id', {
                // Other project → other members.
                onChange: () => setValue('guests', []),
              })}
            />
          </Field>
        )}

        <Field label="Date" error={errors.date?.message} required className="sm:col-span-2">
          <Input type="date" leadingIcon={<CalendarDays />} {...register('date')} />
        </Field>
        <Field label="Time" error={errors.start_time?.message} required className="sm:col-span-2">
          <Input type="time" leadingIcon={<Clock />} {...register('start_time')} />
        </Field>
        <Field
          label="Duration"
          error={errors.duration_minutes?.message}
          required
          className="sm:col-span-2"
        >
          <Select options={durationOptions} {...register('duration_minutes')} />
        </Field>

        <Field
          label="Meeting link"
          error={errors.meeting_link?.message}
          hint="Google Meet, Zoom, Teams… — opened by “Join”."
          className="sm:col-span-6"
        >
          <Input
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/…"
            leadingIcon={<Link2 />}
            {...register('meeting_link')}
          />
        </Field>

        {!isEdit && (
          <div className="sm:col-span-6">
            <Controller
              control={control}
              name="guests"
              render={({ field }) => (
                <UserPicker
                  label="Add Guests"
                  placeholder={projectSlug ? 'Search project members' : 'Choose a project first'}
                  options={members.data ?? []}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={!projectSlug}
                />
              )}
            />
            {errors.guests && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {errors.guests.message}
              </p>
            )}
          </div>
        )}

        <Field label="Add Note" error={errors.description?.message} className="sm:col-span-6">
          <Textarea
            rows={3}
            placeholder="The goal of this meeting is …"
            {...register('description')}
          />
        </Field>

        {!isEdit && (
          <div className="sm:col-span-6">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
              <ImageIcon className="size-3.5" aria-hidden /> Cover image (optional)
            </p>
            <Controller
              control={control}
              name="cover"
              render={({ field }) => (
                <FileDropzone
                  files={field.value}
                  onChange={field.onChange}
                  accept={COVER_TYPES}
                  maxFiles={1}
                  maxSizeMb={COVER_MAX_MB}
                  label="Drop an image, or browse (JPG, PNG, WebP · up to 4 MB)"
                  disabled={saving}
                />
              )}
            />
            {errors.cover && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {errors.cover.message}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  )
}

/** Next full half hour today, e.g. 14:10 → "14:30". */
function nextHalfHour(): string {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const next = Math.min(Math.ceil((minutes + 1) / 30) * 30, 23 * 60 + 30)
  return `${String(Math.floor(next / 60)).padStart(2, '0')}:${String(next % 60).padStart(2, '0')}`
}

function toFormValues(
  meeting?: Meeting,
  defaultDate?: string,
  defaultProjectId?: number,
): FormValues {
  return {
    title: meeting?.title ?? '',
    project_id: meeting?.project
      ? String(meeting.project.id)
      : defaultProjectId
        ? String(defaultProjectId)
        : '',
    date: meeting?.date ?? defaultDate ?? toIsoDate(new Date()),
    start_time: meeting?.start_time ?? nextHalfHour(),
    duration_minutes: String(meeting?.duration_minutes ?? 30),
    meeting_link: meeting?.meeting_link ?? '',
    guests: [],
    description: meeting?.description ?? '',
    cover: [],
  }
}
