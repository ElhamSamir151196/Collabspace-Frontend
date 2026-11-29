import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { dashboardApi } from './api'
import type { DashboardParams } from './types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  detail: (params: DashboardParams) => [...dashboardKeys.all, params] as const,
}

export function useDashboard(params: DashboardParams) {
  return useQuery({
    queryKey: dashboardKeys.detail(params),
    queryFn: () => dashboardApi.get(params),
    // Keep showing the current numbers while a new project / year filter loads.
    placeholderData: keepPreviousData,
    // Refresh every 10 minutes: keeps the numbers current and the signed file links
    // (valid 30 minutes) from expiring while the page stays open.
    refetchInterval: 10 * 60_000,
  })
}
