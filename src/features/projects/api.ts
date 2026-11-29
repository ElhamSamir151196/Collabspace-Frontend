import { api } from '@/lib/api'
import type { ListParams } from '@/types/api'
import type { ProjectListItem } from './types'

export interface ProjectListParams extends ListParams {
  status?: string
  priority?: string
  manager_id?: number
  team_id?: number
}

export const projectsApi = {
  list: (params: ProjectListParams = {}) => api.list<ProjectListItem>('/projects', params),
}
