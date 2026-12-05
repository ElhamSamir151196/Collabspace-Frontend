import type { AvailabilityStatus, RoleName, User } from '@/features/auth/types'
import type { AiModule } from '@/features/ai/types'
import type { ListParams } from '@/types/api'
import type { UserSummary } from '@/types/models'

export type { AvailabilityStatus, RoleName, User }

export const ROLE_OPTIONS: { value: RoleName; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'project_manager', label: 'Project Manager' },
  { value: 'team_member', label: 'Team Member' },
]

export const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'away', label: 'Away' },
  { value: 'offline', label: 'Offline' },
]

// ---------------------------------------------------------------------------
// Users (users.manage)
// ---------------------------------------------------------------------------

export interface AdminUserListParams extends ListParams {
  search?: string
  role?: RoleName
  is_active?: boolean
  availability_status?: AvailabilityStatus
  sort?:
    | 'name'
    | '-name'
    | 'email'
    | '-email'
    | 'created_at'
    | '-created_at'
    | 'last_seen_at'
    | '-last_seen_at'
}

/** POST /admin/users — the password is set by the admin (min. 8 characters). */
export interface AdminUserCreateValues {
  name: string
  email: string
  password: string
  role: RoleName
  phone?: string | null
  job_title?: string | null
  years_of_experience?: number | null
}

/** PUT /admin/users/{id} — the role and the status have their own endpoints. */
export interface AdminUserUpdateValues {
  name?: string
  email?: string
  /** Only when changing it. */
  password?: string
  phone?: string | null
  job_title?: string | null
  years_of_experience?: number | null
  availability_status?: AvailabilityStatus
}

// ---------------------------------------------------------------------------
// Activity log (activity-log.view)
// ---------------------------------------------------------------------------

/** Activity::SUBJECT_TYPES */
export type ActivitySubjectType =
  'user' | 'team' | 'project' | 'task' | 'meeting' | 'message' | 'file'

export interface ActivityListParams extends ListParams {
  search?: string
  log?: string
  event?: string
  causer_id?: number
  subject_type?: ActivitySubjectType
  subject_id?: number
  from?: string
  to?: string
  sort?: 'created_at' | '-created_at'
}

/** ActivityResource */
export interface Activity {
  id: number
  log: string | null
  event: string | null
  description: string
  causer: UserSummary | null
  subject: { type: ActivitySubjectType | string; id: number } | null
  /** Model changes come as { attributes: {...new}, old: {...before} }. */
  properties: Record<string, unknown> | unknown[] | null
  created_at: string | null
}

// ---------------------------------------------------------------------------
// AI settings (ai.configure)
// ---------------------------------------------------------------------------

/** GET /admin/ai-settings */
export interface AiSettings {
  enabled: boolean
  /** null = the server default (`default_provider`). */
  provider: string | null
  /** null = the provider's default model. */
  model: string | null
  allowed_modules: AiModule[]
  default_provider: string
  available_providers: string[]
  available_modules: { value: AiModule; label: string }[]
}

export type AiSettingsValues = Partial<
  Pick<AiSettings, 'enabled' | 'provider' | 'model' | 'allowed_modules'>
>
