import { zodResolver } from '@hookform/resolvers/zod'
import { Briefcase, Mail, Phone, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, Button, Field, Input, Modal, Select } from '@/components/ui'
import { PasswordInput } from '@/features/auth/components/PasswordInput'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import { useCreateAdminUser, useUpdateAdminUser } from '../hooks'
import { AVAILABILITY_OPTIONS, ROLE_OPTIONS } from '../types'
import type { AvailabilityStatus, RoleName, User } from '../types'

const PHONE = /^\+?[0-9\s\-()]{6,30}$/

function schemaFor(isEdit: boolean) {
  return z.object({
    name: z.string().trim().min(1, 'Enter the name.').max(255),
    email: z.email('Enter a valid email.').max(255),
    // Edit: empty keeps the current password.
    password: isEdit
      ? z.string().refine((v) => v === '' || v.length >= 8, 'At least 8 characters.')
      : z.string().min(8, 'At least 8 characters.'),
    role: z.enum(['admin', 'project_manager', 'team_member']),
    phone: z
      .string()
      .trim()
      .refine((v) => v === '' || PHONE.test(v), 'Enter a valid phone number.'),
    job_title: z.string().trim().max(255),
    years_of_experience: z
      .string()
      .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 60), 'A number from 0 to 60.'),
    availability_status: z.enum(['available', 'busy', 'away', 'offline']),
  })
}

type FormValues = z.infer<ReturnType<typeof schemaFor>>

export interface UserFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this user; omit to create one. */
  user?: User
}

/**
 * New user / Edit user (users.manage). The role and the active status change from the
 * table (their own endpoints); here only on create.
 */
export function UserFormModal({ open, onOpenChange, user }: UserFormModalProps) {
  const isEdit = user !== undefined
  const create = useCreateAdminUser()
  const update = useUpdateAdminUser()
  const saving = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schemaFor(isEdit)),
    defaultValues: toFormValues(user),
  })

  useEffect(() => {
    if (open) reset(toFormValues(user))
  }, [open, user, reset])

  const onSubmit = handleSubmit(async (values) => {
    const profile = {
      name: values.name,
      email: values.email,
      phone: values.phone || null,
      job_title: values.job_title || null,
      years_of_experience:
        values.years_of_experience === '' ? null : Number(values.years_of_experience),
    }
    try {
      const result = isEdit
        ? await update.mutateAsync({
            id: user.id,
            values: {
              ...profile,
              availability_status: values.availability_status,
              ...(values.password ? { password: values.password } : {}),
            },
          })
        : await create.mutateAsync({ ...profile, password: values.password, role: values.role })
      notify.success(result.message ?? (isEdit ? 'User updated.' : 'User created.'))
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
      title={isEdit ? 'Edit user' : 'New user'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={saving} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-form" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-2">
            {errors.root.server.message}
          </Alert>
        )}
        <Field label="Full name" error={errors.name?.message} required>
          <Input leadingIcon={<UserRound />} autoComplete="off" {...register('name')} />
        </Field>
        <Field label="Email" error={errors.email?.message} required>
          <Input type="email" leadingIcon={<Mail />} autoComplete="off" {...register('email')} />
        </Field>
        <Field
          label={isEdit ? 'New password' : 'Password'}
          error={errors.password?.message}
          required={!isEdit}
          hint={isEdit ? 'Leave empty to keep the current password.' : 'At least 8 characters.'}
        >
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        {isEdit ? (
          <Field label="Availability" error={errors.availability_status?.message}>
            <Select options={AVAILABILITY_OPTIONS} {...register('availability_status')} />
          </Field>
        ) : (
          <Field label="Role" error={errors.role?.message} required>
            <Select options={ROLE_OPTIONS} {...register('role')} />
          </Field>
        )}
        <Field label="Job title" error={errors.job_title?.message}>
          <Input leadingIcon={<Briefcase />} {...register('job_title')} />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <Input type="tel" leadingIcon={<Phone />} {...register('phone')} />
        </Field>
        <Field label="Years of experience" error={errors.years_of_experience?.message}>
          <Input
            type="number"
            min={0}
            max={60}
            inputMode="numeric"
            {...register('years_of_experience')}
          />
        </Field>
      </form>
    </Modal>
  )
}

function toFormValues(user?: User): FormValues {
  return {
    name: user?.name ?? '',
    email: user?.email ?? '',
    password: '',
    role: (user?.role?.value as RoleName | undefined) ?? 'team_member',
    phone: user?.phone ?? '',
    job_title: user?.job_title ?? '',
    years_of_experience:
      user?.years_of_experience === null || user?.years_of_experience === undefined
        ? ''
        : String(user.years_of_experience),
    availability_status:
      (user?.availability_status?.value as AvailabilityStatus | undefined) ?? 'available',
  }
}
