import type { EnumValue, IsoDateTime, RequestBody } from '@/types/api'

/** App\Enums\UserRole */
export type RoleName = 'admin' | 'project_manager' | 'team_member'

/** App\Enums\AvailabilityStatus */
export type AvailabilityStatus = 'available' | 'busy' | 'away' | 'offline'

/** App\Enums\Permission — the names `/auth/me` returns in `permissions[]`. */
export type PermissionName =
  | 'users.manage'
  | 'activity-log.view'
  | 'settings.manage'
  | 'ai.configure'
  | 'projects.create'
  | 'projects.manage-all'
  | 'teams.manage'
  | 'teams.assign'
  | 'tasks.manage'
  | 'meetings.manage'
  | 'chats.view-all'
  | 'reports.view-all'
  | 'reports.view-project'

/** UserResource — the full user (own profile, /auth/me, admin screens). */
export interface User {
  id: number
  name: string
  email: string
  avatar_url: string | null
  phone: string | null
  job_title: string | null
  years_of_experience: number | null
  availability_status: EnumValue<AvailabilityStatus> | null
  /** Present when the API loaded the roles (always on /auth/me). */
  role?: EnumValue<RoleName> | null
  is_active: boolean
  /** False for accounts created with Google only. */
  has_password: boolean
  email_verified_at: IsoDateTime | null
  last_seen_at: IsoDateTime | null
  created_at: IsoDateTime | null
}

/** App\DTOs\Auth\IssuedToken */
export interface IssuedToken {
  access_token: string
  token_type: 'Bearer'
  expires_at: IsoDateTime
}

/** AuthSessionResource: `token` only on login / register / google, not on /auth/me. */
export interface AuthSession {
  user: User
  permissions: PermissionName[]
  token?: IssuedToken
}

export type LoginBody = RequestBody<'authLogin'>
export type GoogleLoginBody = RequestBody<'authGoogle'>
export type ForgotPasswordBody = RequestBody<'authPasswordForgot'>

// The backend validates `password` with the `confirmed` rule, which the generated
// spec does not list, so `password_confirmation` is added here.
export type RegisterBody = RequestBody<'authRegister'> & { password_confirmation: string }
export type ResetPasswordBody = RequestBody<'authPasswordReset'> & { password_confirmation: string }
