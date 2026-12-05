import { api } from '@/lib/api'
import type { Team, TeamMember, TeamMemberValues, TeamValues, WorkloadMember } from './types'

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

  get: (id: number) => api.get<Team>(`/teams/${id}`),

  create: (values: TeamValues) => api.post<Team>('/teams', values),

  update: (id: number, values: Partial<TeamValues>) => api.put<Team>(`/teams/${id}`, values),

  delete: (id: number) => api.delete(`/teams/${id}`),

  /** teams.manage or teams.assign. Answers with the whole member list. */
  addMembers: (id: number, members: TeamMemberValues[]) =>
    api.post<TeamMember[]>(`/teams/${id}/members`, { members }),

  updateMember: (id: number, userId: number, values: Omit<TeamMemberValues, 'user_id'>) =>
    api.put<TeamMember>(`/teams/${id}/members/${userId}`, values),

  removeMember: (id: number, userId: number) => api.delete(`/teams/${id}/members/${userId}`),

  /** Each member's assigned / completed / open / overdue tasks (optionally in one project). */
  workload: (teamId: number, params: { project_id?: number } = {}) =>
    api.get<WorkloadMember[]>(`/teams/${teamId}/workload`, params),
}
