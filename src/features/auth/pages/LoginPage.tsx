import { zodResolver } from '@hookform/resolvers/zod'
import { Mail } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Checkbox, Field, Input } from '@/components/ui'
import { AuthCard } from '../components/AuthCard'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { PasswordInput } from '../components/PasswordInput'
import { handleAuthError } from '../form-errors'
import { useLogin } from '../hooks'
import { loginSchema } from '../schemas'
import type { LoginValues } from '../schemas'

/** Sign In. After success the GuestOnly guard sends the user to `?redirect=` (or the dashboard). */
export function LoginPage() {
  const [params] = useSearchParams()
  const login = useLogin()
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: params.get('email') ?? '', password: '', remember: false },
  })

  const remember = useWatch({ control, name: 'remember' })

  const onSubmit = handleSubmit((values) =>
    login.mutateAsync(values).catch((error: unknown) => handleAuthError(error, setError)),
  )

  return (
    <AuthCard
      title="Sign In"
      subtitle="Welcome back, you've been missed!"
      footer={
        <>
          Don&apos;t have an account yet?{' '}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Sign Up
          </Link>
        </>
      }
    >
      <GoogleSignInButton
        remember={remember}
        onError={(message) => setError('root.server', { message })}
      />

      <form
        noValidate
        onSubmit={onSubmit}
        onChange={() => clearErrors('root')}
        className="grid gap-4"
      >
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

        <Field label="Password" error={errors.password?.message}>
          <PasswordInput
            autoComplete="current-password"
            placeholder="Password"
            {...register('password')}
          />
        </Field>

        <div className="flex items-center justify-between gap-3">
          <Checkbox label="Remember Me" {...register('remember')} />
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
            Forget Password?
          </Link>
        </div>

        <Button type="submit" fullWidth loading={login.isPending}>
          Log In
        </Button>
      </form>
    </AuthCard>
  )
}
