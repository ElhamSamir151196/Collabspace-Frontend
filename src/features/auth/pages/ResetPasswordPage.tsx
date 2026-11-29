import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Field, Input } from '@/components/ui'
import { toApiError } from '@/lib/api/errors'
import { notify } from '@/lib/notify'
import { AuthCard } from '../components/AuthCard'
import { PasswordInput } from '../components/PasswordInput'
import { handleAuthError } from '../form-errors'
import { useResetPassword } from '../hooks'
import { resetPasswordSchema } from '../schemas'
import type { ResetPasswordValues } from '../schemas'
import { endSession } from '../session'

/**
 * Opened from the emailed link: /reset-password?token=…&email=…
 * On success the backend signs the user out everywhere, so this device signs out too.
 */
export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''

  if (!token || !email) {
    return (
      <AuthCard title="Invalid reset link">
        <Alert tone="danger">
          This link is incomplete. Open the link from the email again, or request a new one.
        </Alert>
        <Button asChild fullWidth className="mt-4">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    )
  }

  return <ResetPasswordForm token={token} email={email} />
}

function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const navigate = useNavigate()
  const reset = useResetPassword()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', password_confirmation: '' },
  })

  const onSubmit = handleSubmit((values) =>
    reset
      .mutateAsync({ ...values, token, email })
      .then(({ message }) => {
        endSession()
        notify.success(message ?? 'Your password has been reset. Please log in.')
        navigate(`/login?email=${encodeURIComponent(email)}`, { replace: true })
      })
      .catch((error: unknown) => {
        // An invalid / expired link comes back as a 422 on `email` or `token`,
        // which are not inputs here, so it is shown above the form.
        const apiError = toApiError(error)
        const linkMessage = apiError.fieldError('email') ?? apiError.fieldError('token')
        if (linkMessage) {
          setError('root.link', { message: linkMessage })
          return
        }
        handleAuthError(error, setError)
      }),
  )

  const linkError = errors.root?.link?.message

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a new password for your account."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to Sign In
        </Link>
      }
    >
      <form noValidate onSubmit={onSubmit} className="grid gap-4">
        {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}
        {linkError && (
          <Alert tone="danger">
            {linkError}{' '}
            <Link to="/forgot-password" className="font-medium underline">
              Request a new link
            </Link>
          </Alert>
        )}

        <Field label="Email">
          <Input type="email" value={email} readOnly leadingIcon={<Mail />} />
        </Field>

        <Field label="New Password" error={errors.password?.message} hint="At least 8 characters.">
          <PasswordInput
            autoComplete="new-password"
            placeholder="New Password"
            {...register('password')}
          />
        </Field>

        <Field label="Confirm Password" error={errors.password_confirmation?.message}>
          <PasswordInput
            autoComplete="new-password"
            placeholder="Confirm Password"
            {...register('password_confirmation')}
          />
        </Field>

        <Button type="submit" fullWidth loading={reset.isPending}>
          Reset password
        </Button>
      </form>
    </AuthCard>
  )
}
