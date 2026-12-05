import { zodResolver } from '@hookform/resolvers/zod'
import { Users } from 'lucide-react'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alert, Button, Field, Input, Modal, Textarea } from '@/components/ui'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import { useCreateTeam, useUpdateTeam } from '../hooks'
import type { Team } from '../types'

/** Soft colors like the Figma team chips. */
const SWATCHES = [
  '#DBEAFE',
  '#DCFCE7',
  '#FCE7F3',
  '#FEF3C7',
  '#EDE9FE',
  '#FFEDD5',
  '#CFFAFE',
  '#E5E7EB',
]

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the team name.').max(100),
  description: z.string().trim().max(500),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Pick a color.'),
})

type FormValues = z.infer<typeof schema>

export interface TeamFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  team?: Team
  onCreated?: (team: Team) => void
}

/** New team / Edit team (teams.manage). */
export function TeamFormModal({ open, onOpenChange, team, onCreated }: TeamFormModalProps) {
  const isEdit = team !== undefined
  const create = useCreateTeam()
  const update = useUpdateTeam(team?.id ?? 0)
  const saving = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(team) })

  useEffect(() => {
    if (open) reset(toFormValues(team))
  }, [open, team, reset])

  // The swatches show which color is picked.
  const color = useWatch({ control, name: 'color' })

  const onSubmit = handleSubmit(async (values) => {
    const body = { name: values.name, description: values.description || null, color: values.color }
    try {
      if (isEdit) {
        const result = await update.mutateAsync(body)
        notify.success(result.message ?? 'Team updated.')
      } else {
        const result = await create.mutateAsync(body)
        notify.success(result.message ?? 'Team created.')
        onCreated?.(result.data)
      }
      onOpenChange(false)
    } catch (error) {
      if (!applyServerErrors(error, setError)) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !saving && onOpenChange(next)}
      title={isEdit ? 'Edit team' : 'New team'}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="team-form" loading={saving} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create team'}
          </Button>
        </>
      }
    >
      <form id="team-form" noValidate onSubmit={onSubmit} className="grid gap-4">
        {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}
        <Field label="Team name" error={errors.name?.message} required>
          <Input leadingIcon={<Users />} placeholder="e.g. UI/UX" {...register('name')} />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <Textarea rows={2} {...register('description')} />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-muted">Color</legend>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                aria-label={`Color ${swatch}`}
                aria-pressed={color.toLowerCase() === swatch.toLowerCase()}
                onClick={() =>
                  setValue('color', swatch, { shouldDirty: true, shouldValidate: true })
                }
                className="size-7 rounded-full ring-1 ring-border aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2"
                style={{ backgroundColor: swatch }}
              />
            ))}
            <label className="ms-1 flex items-center gap-1.5 text-xs text-muted">
              Custom
              <input
                type="color"
                className="size-7 cursor-pointer rounded border border-border"
                {...register('color')}
              />
            </label>
          </div>
          {errors.color && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {errors.color.message}
            </p>
          )}
        </fieldset>
      </form>
    </Modal>
  )
}

function toFormValues(team?: Team): FormValues {
  return {
    name: team?.name ?? '',
    description: team?.description ?? '',
    color: team?.color ?? SWATCHES[0]!,
  }
}
