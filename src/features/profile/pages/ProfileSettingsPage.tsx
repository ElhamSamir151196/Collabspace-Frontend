import { zodResolver } from '@hookform/resolvers/zod'
import { Briefcase, Camera, Check, Mail, Phone, Trash2, UserRound } from 'lucide-react'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, Avatar, Button, Card, Field, Input, Select } from '@/components/ui'
import { PasswordInput } from '@/features/auth/components/PasswordInput'
import type { User } from '@/features/auth/types'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import { useProfileContext } from '../context'
import { useChangePassword, useRemoveAvatar, useUpdateProfile, useUploadAvatar } from '../hooks'

const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'away', label: 'Away' },
  { value: 'offline', label: 'Offline' },
]

/** Settings tab (my profile only): details, photo and password. */
export function ProfileSettingsPage() {
  const { user, isMe } = useProfileContext()
  if (!isMe) return null

  return (
    <div className="flex flex-col gap-8">
      <DetailsForm user={user} />
      <AvatarSection user={user} />
      <PasswordForm hasPassword={user.has_password} />
    </div>
  )
}

/** Figma layout: a title + hint on the left, the fields in a card on the right. */
function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-muted">{hint}</p>
      </div>
      <Card>{children}</Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Personal info + experience (PUT /profile)
// ---------------------------------------------------------------------------

// Same rules as UpdateProfileRequest.
const detailsSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(255),
  email: z.email('Enter a valid email address.').max(255),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\+?[0-9\s\-()]{6,30}$/.test(value), {
      message: 'Use digits, spaces, dashes or brackets, e.g. +20 100 123 4567.',
    }),
  availability_status: z.enum(['available', 'busy', 'away', 'offline']),
  job_title: z.string().trim().max(255),
  years_of_experience: z
    .string()
    .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) <= 60), {
      message: 'Enter a whole number from 0 to 60.',
    }),
})
type DetailsValues = z.infer<typeof detailsSchema>

function DetailsForm({ user }: { user: User }) {
  const update = useUpdateProfile()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    values: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      availability_status: user.availability_status?.value ?? 'available',
      job_title: user.job_title ?? '',
      years_of_experience:
        user.years_of_experience !== null ? String(user.years_of_experience) : '',
    },
  })

  const onSubmit = handleSubmit((values) =>
    update
      .mutateAsync({
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        availability_status: values.availability_status,
        job_title: values.job_title || null,
        years_of_experience:
          values.years_of_experience === '' ? null : Number(values.years_of_experience),
      })
      .then(({ message, data }) => {
        notify.success(message ?? 'Profile updated.')
        reset(undefined, { keepValues: true })
        return data
      })
      .catch((error: unknown) => {
        if (!applyServerErrors(error, setError)) {
          setError('root.server', { message: toApiError(error).message })
        }
      }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}

      <Section title="Personal Info" hint="You can change your personal information here.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" error={errors.name?.message} required>
            <Input leadingIcon={<UserRound />} autoComplete="name" {...register('name')} />
          </Field>
          <Field label="Email Address" error={errors.email?.message} required>
            <Input
              type="email"
              leadingIcon={<Mail />}
              autoComplete="email"
              {...register('email')}
            />
          </Field>
          <Field label="Phone Number" error={errors.phone?.message}>
            <Input
              type="tel"
              leadingIcon={<Phone />}
              autoComplete="tel"
              placeholder="+20 123 456 7890"
              {...register('phone')}
            />
          </Field>
          <Field label="Availability Status" error={errors.availability_status?.message}>
            <Select options={AVAILABILITY_OPTIONS} {...register('availability_status')} />
          </Field>
        </div>
      </Section>

      <Section title="Experience" hint="You can change your experience settings here.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job Title" error={errors.job_title?.message}>
            <Input
              leadingIcon={<Briefcase />}
              placeholder="UI/UX Designer"
              {...register('job_title')}
            />
          </Field>
          <Field label="Years of Experience" error={errors.years_of_experience?.message}>
            <Input
              type="number"
              min={0}
              max={60}
              inputMode="numeric"
              {...register('years_of_experience')}
            />
          </Field>
        </div>
      </Section>

      <Button type="submit" fullWidth loading={update.isPending} disabled={!isDirty}>
        Save <Check />
      </Button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Profile photo (POST / DELETE /profile/avatar)
// ---------------------------------------------------------------------------

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const AVATAR_MAX_MB = 2

function AvatarSection({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null)
  const upload = useUploadAvatar()
  const remove = useRemoveAvatar()

  const pick = (file: File | undefined) => {
    if (!file) return
    if (!AVATAR_TYPES.includes(file.type)) {
      notify.error('Use a JPG, PNG or WebP image.')
      return
    }
    if (file.size > AVATAR_MAX_MB * 1024 * 1024) {
      notify.error(`The image must be ${AVATAR_MAX_MB} MB or smaller.`)
      return
    }
    upload.mutate(file, {
      onSuccess: ({ message }) => notify.success(message ?? 'Profile picture updated.'),
      onError: (error) => {
        const apiError = toApiError(error)
        notify.error(apiError.fieldError('avatar') ?? apiError.message)
      },
    })
  }

  return (
    <Section title="Profile Photo" hint={`JPG, PNG or WebP, up to ${AVATAR_MAX_MB} MB.`}>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} src={user.avatar_url} size="xl" />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={upload.isPending}
            onClick={() => input.current?.click()}
          >
            {!upload.isPending && <Camera />} {user.avatar_url ? 'Change photo' : 'Upload photo'}
          </Button>
          {user.avatar_url && (
            <Button
              variant="ghost"
              className="text-danger"
              loading={remove.isPending}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: ({ message }) => notify.success(message ?? 'Profile picture removed.'),
                })
              }
            >
              {!remove.isPending && <Trash2 />} Remove
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={AVATAR_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            pick(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
    </Section>
  )
}

// ---------------------------------------------------------------------------
// Password (PUT /profile/password)
// ---------------------------------------------------------------------------

const passwordSchema = z
  .object({
    current_password: z.string(),
    password: z.string().min(8, 'The password must be at least 8 characters.'),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
type PasswordValues = z.infer<typeof passwordSchema>

/**
 * Accounts made with Google have no password yet: they set one without the current
 * password. Changing it signs out every other device.
 */
function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const change = useChangePassword()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  })

  const onSubmit = handleSubmit((values) => {
    if (hasPassword && !values.current_password) {
      setError('current_password', { message: 'Enter your current password.' })
      return
    }
    return change
      .mutateAsync({
        current_password: hasPassword ? values.current_password : undefined,
        password: values.password,
        password_confirmation: values.password_confirmation,
      })
      .then(({ message }) => {
        notify.success(message ?? 'Password changed.')
        reset()
      })
      .catch((error: unknown) => {
        if (!applyServerErrors(error, setError)) {
          setError('root.server', { message: toApiError(error).message })
        }
      })
  })

  return (
    <Section
      title={hasPassword ? 'Change Password' : 'Set a Password'}
      hint={
        hasPassword
          ? 'Your other devices will be signed out.'
          : 'You signed up with Google. Set a password to also sign in with your email.'
      }
    >
      <form noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {errors.root?.server && (
          <Alert tone="danger" className="sm:col-span-2">
            {errors.root.server.message}
          </Alert>
        )}
        {hasPassword && (
          <Field
            label="Current Password"
            error={errors.current_password?.message}
            className="sm:col-span-2"
          >
            <PasswordInput autoComplete="current-password" {...register('current_password')} />
          </Field>
        )}
        <Field label="New Password" error={errors.password?.message} hint="At least 8 characters.">
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label="Confirm New Password" error={errors.password_confirmation?.message}>
          <PasswordInput autoComplete="new-password" {...register('password_confirmation')} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" loading={change.isPending}>
            {hasPassword ? 'Change password' : 'Set password'}
          </Button>
        </div>
      </form>
    </Section>
  )
}
