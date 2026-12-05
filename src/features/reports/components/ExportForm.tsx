import { zodResolver } from '@hookform/resolvers/zod'
import { FileDown } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from '@/components/ui'
import { UserPicker } from '@/features/users/components/UserPicker'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useCreateReportExport } from '../hooks'
import type { ReportType } from '../types'

const TYPE_OPTIONS: { value: ReportType; label: string }[] = [
  { value: 'overview', label: 'Overview Report' },
  { value: 'project', label: 'Project Report' },
  { value: 'task', label: 'Task Report' },
  { value: 'team', label: 'Team Report' },
  { value: 'user', label: 'User Report' },
]

const schema = z
  .object({
    type: z.string().min(1, 'Choose the report type.'),
    person: z.array(z.custom<UserSummary>()).max(1),
    note: z.string().trim().max(2000),
    from: z.string().min(1, 'Choose the start date.'),
    to: z.string().min(1, 'Choose the end date.'),
  })
  .refine((v) => !v.from || !v.to || v.to >= v.from, {
    path: ['to'],
    message: 'The end date must be on or after the start date.',
  })
  .refine((v) => v.type !== 'user' || v.person.length === 1, {
    path: ['person'],
    message: 'Choose the person.',
  })

type FormValues = z.infer<typeof schema>

export interface ExportFormProps {
  /** Managers / admins: every report type. Others: only their own user report. */
  canViewReports: boolean
  /** The signed-in user (the subject of "my report"). */
  me: UserSummary
  /** The project chosen in the page filter, if any. */
  project?: { id: number; name: string }
  /** The page's period, as the default dates. */
  period: { from: string; to: string }
}

/** "Submit a detailed report" (Figma): builds a PDF with the API and offers the download. */
export function ExportForm({ canViewReports, me, project, period }: ExportFormProps) {
  const create = useCreateReportExport()
  const defaults: FormValues = {
    type: canViewReports ? '' : 'user',
    person: canViewReports ? [] : [me],
    note: '',
    from: period.from,
    to: period.to,
  }

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults })

  // A new period on the page becomes the new default dates.
  useEffect(() => {
    setValue('from', period.from)
    setValue('to', period.to)
  }, [period.from, period.to, setValue])

  const type = useWatch({ control, name: 'type' })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const result = await create.mutateAsync({
        type: values.type as ReportType,
        note: values.note || null,
        from: values.from,
        to: values.to,
        project_id: project?.id,
        user_id: values.type === 'user' ? values.person[0]?.id : undefined,
      })
      notify.message('Your report is ready', {
        description: result.data.file_name,
        action: {
          label: 'Download PDF',
          onClick: () =>
            void window.open(result.data.download_url, '_blank', 'noopener,noreferrer'),
        },
      })
      reset({ ...defaults, from: values.from, to: values.to })
    } catch (error) {
      if (!applyServerErrors(error, setError, { user_id: 'person' })) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  return (
    <Card>
      <CardHeader title="Submit a detailed report" />
      <form noValidate onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-2">
            {errors.root.server.message}
          </Alert>
        )}

        {canViewReports && (
          <Field
            label="Report type"
            error={errors.type?.message}
            required
            className="sm:col-span-2"
          >
            <Select placeholder="Select Report Type" options={TYPE_OPTIONS} {...register('type')} />
          </Field>
        )}

        {canViewReports && type === 'user' && (
          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="person"
              render={({ field }) => (
                <UserPicker
                  label="Person"
                  placeholder="Search people"
                  value={field.value}
                  // One person: the last one picked replaces the previous one.
                  onChange={(users) => field.onChange(users.slice(-1))}
                />
              )}
            />
            {errors.person && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {errors.person.message}
              </p>
            )}
          </div>
        )}

        <Field label="Add Note" error={errors.note?.message} className="sm:col-span-2">
          <Textarea rows={2} placeholder="Add Note" {...register('note')} />
        </Field>
        <Field label="Start Date" error={errors.from?.message} required>
          <Input type="date" {...register('from')} />
        </Field>
        <Field label="End Date" error={errors.to?.message} required>
          <Input type="date" {...register('to')} />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
          <p className="text-xs text-muted">
            {canViewReports
              ? project
                ? `Project: ${project.name}`
                : 'All your projects'
              : 'Your own report (tasks, files, meetings).'}
          </p>
          <Button type="submit" pill loading={create.isPending}>
            <FileDown /> Submit
          </Button>
        </div>
      </form>
    </Card>
  )
}
