import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, UserRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Alert, Button, Field, Input } from '@/components/ui'
import { notify } from '@/lib/notify'
import { AuthCard } from '../components/AuthCard'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { PasswordInput } from '../components/PasswordInput'
import { handleAuthError } from '../form-errors'
import { useRegister } from '../hooks'
import { registerSchema } from '../schemas'
import type { RegisterValues } from '../schemas'

/** Sign Up. New accounts are Team Members; the user is signed in right away. */
export function RegisterPage() {
  const registerUser = useRegister()
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
  })

  const onSubmit = handleSubmit((values) =>
    registerUser
      .mutateAsync(values)
      .then(({ message }) => message && notify.success(message))
      .catch((error: unknown) => handleAuthError(error, setError)),
  )

  return (
    <AuthCard
      title="Sign Up"
      subtitle="Connect with everyone on your team."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign In
          </Link>
        </>
      }
    >
      <GoogleSignInButton onError={(message) => setError('root.server', { message })} />

      <form
        noValidate
        onSubmit={onSubmit}
        onChange={() => clearErrors('root')}
        className="grid gap-4"
      >
        {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}

        <Field label="Full Name" error={errors.name?.message}>
          <Input
            autoComplete="name"
            placeholder="Full Name"
            leadingIcon={<UserRound />}
            {...register('name')}
          />
        </Field>

        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="Your Email"
            leadingIcon={<Mail />}
            {...register('email')}
          />
        </Field>

        <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
          <PasswordInput
            autoComplete="new-password"
            placeholder="Password"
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

        <Button type="submit" fullWidth loading={registerUser.isPending}>
          Sign up
        </Button>
      </form>
    </AuthCard>
  )
}
