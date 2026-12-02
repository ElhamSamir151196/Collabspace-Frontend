import type { AvailabilityStatus } from '@/features/auth/types'
import type { IsoDate } from '@/types/api'
import type { UserSummary } from '@/types/models'

/** PUT /profile — every field optional ("sometimes"). */
export interface ProfileUpdateValues {
  name?: string
  email?: string
  phone?: string | null
  job_title?: string | null
  years_of_experience?: number | null
  availability_status?: AvailabilityStatus
}

/** PUT /profile/password — `current_password` only when the account has one (not Google-only). */
export interface PasswordChangeValues {
  current_password?: string
  password: string
  password_confirmation: string
}

/** GET /reports/users/{user}: numbers for the profile header and overview. */
export interface UserReport {
  user: UserSummary
  tasks: {
    assigned: number
    completed: number
    open: number
    overdue: number
    completion_rate: number
    completed_in_period: number
    on_time_rate: number
  }
  files_uploaded: number
  meetings: { invited: number; attended: number; attendance_rate: number }
  /** 60% completion rate + 30% on-time rate + 10% meeting attendance. */
  productivity_score: number
  completed_per_month: { month: string; completed: number }[]
}

export interface UserReportMeta {
  period: { from: IsoDate; to: IsoDate }
}
