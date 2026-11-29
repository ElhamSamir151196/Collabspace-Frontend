import { api } from '@/lib/api'
import type { WorkloadMember } from './types'

export const teamsApi = {
  /** Each member's assigned / completed / open / overdue tasks (optionally in one project). */
  workload: (teamId: number, params: { project_id?: number } = {}) =>
    api.get<WorkloadMember[]>(`/teams/${teamId}/workload`, params),
}
