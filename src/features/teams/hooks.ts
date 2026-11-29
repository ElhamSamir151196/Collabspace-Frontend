import { useQuery } from '@tanstack/react-query'
import { teamsApi } from './api'
import type { TeamListParams } from './api'

export const teamKeys = {
  all: ['teams'] as const,
  list: (params: TeamListParams) => [...teamKeys.all, 'list', params] as const,
  workload: (teamId: number, projectId?: number) =>
    [...teamKeys.all, teamId, 'workload', { projectId }] as const,
}

/** All teams (first 100, by name), for pickers. */
export function useTeamOptions(enabled = true) {
  const params: TeamListParams = { per_page: 100, sort: 'name' }
  return useQuery({
    queryKey: teamKeys.list(params),
    queryFn: () => teamsApi.list(params),
    select: (page) => page.items,
    staleTime: 5 * 60_000,
    enabled,
  })
}

export function useTeamWorkload(teamId: number | undefined, projectId?: number) {
  return useQuery({
    queryKey: teamKeys.workload(teamId ?? 0, projectId),
    queryFn: () => teamsApi.workload(teamId!, { project_id: projectId }),
    enabled: teamId !== undefined,
  })
}
