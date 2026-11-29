import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Alert, Button, Field, Input } from '@/components/ui'
import { AuthCard } from '../components/AuthCard'
import { handleAuthError } from '../form-errors'
import { useForgotPassword } from '../hooks'
import { forgotPasswordSchema } from '../schemas'
import type { ForgotPasswordValues } from '../schemas'

/**
 * Asks the backend to email a reset link (FRONTEND_URL/reset-password?token=…&email=…).
 * The answer is the same whether the email exists or not, so it can't be used to find accounts.
 */
export function ForgotPasswordPage() {
  const forgot = useForgotPassword()
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit((values) =>
    forgot.mutateAsync(values).catch((error: unknown) => handleAuthError(error, setError)),
  )

  const backToSignIn = (
    <Link
      to="/login"
      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden /> Back to Sign In
    </Link>
  )

  if (forgot.isSuccess) {
    return (
      <AuthCard title="Check your email" footer={backToSignIn}>
        <Alert tone="success">
          {forgot.data.message ?? 'If this email is registered, a reset link has been sent.'}
        </Alert>
        <p className="mt-4 text-center text-sm text-muted">
          We sent it to <span className="font-medium text-foreground">{getValues('email')}</span>.
          The link opens a page where you choose a new password.
        </p>
        <Button variant="link" className="mx-auto mt-4 flex" onClick={() => forgot.reset()}>
          Use a different email
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a link to reset your password."
      footer={backToSignIn}
    >
      <form noValidate onSubmit={onSubmit} className="grid gap-4">
        {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}

        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="Your Email"
            leadingIcon={<Mail />}
            {...register('email')}
          />
        </Field>

        <Button type="submit" fullWidth loading={forgot.isPending}>
          Send reset link
        </Button>
      </form>
    </AuthCard>
  )
}
