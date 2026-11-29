import type { IsoDateTime } from '@/types/api'
import type { UserSummary } from '@/types/models'

/** TeamMemberResource: a user inside a team. */
export interface TeamMember extends UserSummary {
  /** e.g. "UI/UX Leader" */
  position: string | null
  is_leader: boolean
  joined_at?: IsoDateTime | null
}

/** TeamResource */
export interface Team {
  id: number
  name: string
  description: string | null
  color: string | null
  members_count?: number
  leader?: TeamMember | null
  created_at: IsoDateTime | null
  updated_at: IsoDateTime | null
}

/** GET /teams/{team}/workload: one row per member. */
export interface WorkloadMember extends TeamMember {
  assigned: number
  completed: number
  open: number
  overdue: number
  completion_rate: number
}
