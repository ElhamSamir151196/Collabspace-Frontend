import { api } from '@/lib/api'
import type { Team, WorkloadMember } from './types'

export interface TeamListParams {
  search?: string
  /** Only teams I'm a member of. */
  mine?: boolean
  member_id?: number
  sort?: 'name' | '-name' | 'created_at' | '-created_at' | 'members_count' | '-members_count'
  per_page?: number
  page?: number
}

export const teamsApi = {
  list: (params: TeamListParams = {}) => api.list<Team>('/teams', params),

  /** Each member's assigned / completed / open / overdue tasks (optionally in one project). */
  workload: (teamId: number, params: { project_id?: number } = {}) =>
    api.get<WorkloadMember[]>(`/teams/${teamId}/workload`, params),
}
