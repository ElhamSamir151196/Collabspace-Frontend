import { z } from 'zod'

// Same rules as the backend FormRequests, so most mistakes are caught before a request.
// The backend still validates everything (e.g. "email already taken" comes back as a 422).

const email = z.email('Enter a valid email address.').max(255)

/** Password::defaults() on the backend: at least 8 characters. */
const newPassword = z.string().min(8, 'The password must be at least 8 characters.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
  remember: z.boolean(),
})
export type LoginValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your full name.').max(255),
    email,
    password: newPassword,
    password_confirmation: z.string(),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
export type RegisterValues = z.infer<typeof registerSchema>

export const forgotPasswordSchema = z.object({ email })
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    password_confirmation: z.string(),
  })
  .refine((values) => values.password === values.password_confirmation, {
    path: ['password_confirmation'],
    message: 'The passwords do not match.',
  })
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
