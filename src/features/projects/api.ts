import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type { UserSummary } from '@/types/models'
import type {
  Project,
  ProjectFormValues,
  ProjectInsights,
  ProjectListParams,
  ProjectTeam,
  ProjectUpdateValues,
} from './types'

export type { ProjectListParams }

export const projectsApi = {
  list: (params: ProjectListParams = {}) => api.list<Project>('/projects', params),

  get: (slug: string) => api.get<Project>(`/projects/${slug}`),

  /** Sent as multipart only when files are attached (they upload in the same request). */
  create: ({ files, ...values }: ProjectFormValues) =>
    files && files.length > 0
      ? api.post<Project>('/projects', toFormData({ ...values, files }))
      : api.post<Project>('/projects', values),

  update: (slug: string, values: ProjectUpdateValues) =>
    api.patch<Project>(`/projects/${slug}`, values),

  delete: (slug: string) => api.delete(`/projects/${slug}`),

  // Teams ---------------------------------------------------------------
  teams: (slug: string) => api.get<ProjectTeam[]>(`/projects/${slug}/teams`),

  addTeams: (slug: string, teamIds: number[]) =>
    api.post<ProjectTeam[]>(`/projects/${slug}/teams`, { team_ids: teamIds }),

  /** Refused (422) while the team still has tasks in the project. */
  removeTeam: (slug: string, teamId: number) => api.delete(`/projects/${slug}/teams/${teamId}`),

  // Guests (people added directly, outside the teams) ---------------------
  guests: (slug: string) => api.get<UserSummary[]>(`/projects/${slug}/guests`),

  addGuests: (slug: string, userIds: number[]) =>
    api.post<UserSummary[]>(`/projects/${slug}/guests`, { guest_ids: userIds }),

  removeGuest: (slug: string, userId: number) => api.delete(`/projects/${slug}/guests/${userId}`),

  /** Manager + members of the assigned teams + guests. */
  members: (slug: string) => api.get<UserSummary[]>(`/projects/${slug}/members`),

  /** AI summary / health / risks. `refresh` asks for a new one instead of the cached one. */
  insights: (slug: string, refresh = false) =>
    api.get<ProjectInsights>(
      `/projects/${slug}/ai-insights`,
      { refresh: refresh || undefined },
      // 503 (AI off / provider down) is shown inside the insights card.
      { silent: true },
    ),
}
