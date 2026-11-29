import { api } from '@/lib/api'
import type { Dashboard, DashboardParams } from './types'

export const dashboardApi = {
  /** Every widget in one call, limited to the projects the user can see. */
  get: (params: DashboardParams) => api.get<Dashboard>('/dashboard', params),
}
