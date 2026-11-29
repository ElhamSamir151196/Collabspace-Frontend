import { api } from '@/lib/api'
import type {
  AuthSession,
  ForgotPasswordBody,
  GoogleLoginBody,
  LoginBody,
  RegisterBody,
  ResetPasswordBody,
} from './types'

// Public endpoints: a 401 / 403 / 429 there is shown on the form, not as a global toast
// or a redirect, so they are `public` and `silent`.
const publicRequest = { public: true, silent: true } as const

export const authApi = {
  login: (body: LoginBody) => api.post<AuthSession>('/auth/login', body, publicRequest),

  register: (body: RegisterBody) => api.post<AuthSession>('/auth/register', body, publicRequest),

  /** `access_token` from Google's implicit flow (useGoogleLogin). */
  google: (body: GoogleLoginBody) => api.post<AuthSession>('/auth/google', body, publicRequest),

  forgotPassword: (body: ForgotPasswordBody) =>
    api.post<null>('/auth/forgot-password', body, publicRequest),

  resetPassword: (body: ResetPasswordBody) =>
    api.post<null>('/auth/reset-password', body, publicRequest),

  /** Current user + permissions (no token in the answer). */
  me: () => api.get<AuthSession>('/auth/me', undefined, { silent: true }),

  /** Revokes the current token only (other devices stay signed in). */
  logout: () => api.post<null>('/auth/logout', undefined, { silent: true }),
}
