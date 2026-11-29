import { useQuery } from '@tanstack/react-query'
import { teamsApi } from './api'

export const teamKeys = {
  all: ['teams'] as const,
  workload: (teamId: number, projectId?: number) =>
    [...teamKeys.all, teamId, 'workload', { projectId }] as const,
}

export function useTeamWorkload(teamId: number | undefined, projectId?: number) {
  return useQuery({
    queryKey: teamKeys.workload(teamId ?? 0, projectId),
    queryFn: () => teamsApi.workload(teamId!, { project_id: projectId }),
    enabled: teamId !== undefined,
  })
}
