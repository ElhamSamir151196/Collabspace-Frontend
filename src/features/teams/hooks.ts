import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/features/dashboard/hooks'
import { projectKeys } from '@/features/projects/hooks'
import { teamsApi } from './api'
import type { TeamListParams } from './api'
import type { TeamMemberValues, TeamValues } from './types'

export const teamKeys = {
  all: ['teams'] as const,
  list: (params: TeamListParams) => [...teamKeys.all, 'list', params] as const,
  detail: (id: number) => [...teamKeys.all, 'detail', id] as const,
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

// ---------------------------------------------------------------------------
// Team management (teams.manage; members also with teams.assign)
// ---------------------------------------------------------------------------

export function useTeams(params: TeamListParams) {
  return useQuery({
    queryKey: teamKeys.list(params),
    queryFn: () => teamsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

/** With its members. */
export function useTeam(id: number | undefined) {
  return useQuery({
    queryKey: teamKeys.detail(id ?? 0),
    queryFn: () => teamsApi.get(id!),
    enabled: id !== undefined,
  })
}

/** Teams show up in projects, tasks, the dashboard and reports: refresh them all. */
function useTeamsRefresh() {
  const client = useQueryClient()
  return () => {
    void client.invalidateQueries({ queryKey: teamKeys.all })
    void client.invalidateQueries({ queryKey: projectKeys.all })
    void client.invalidateQueries({ queryKey: dashboardKeys.all })
  }
}

export function useCreateTeam() {
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: (values: TeamValues) => teamsApi.create(values),
    onSuccess: refresh,
  })
}

export function useUpdateTeam(id: number) {
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: (values: Partial<TeamValues>) => teamsApi.update(id, values),
    onSuccess: refresh,
  })
}

export function useDeleteTeam() {
  const client = useQueryClient()
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: (id: number) => teamsApi.delete(id),
    onSuccess: (_result, id) => {
      client.removeQueries({ queryKey: teamKeys.detail(id) })
      refresh()
    },
  })
}

export function useAddTeamMembers(id: number) {
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: (members: TeamMemberValues[]) => teamsApi.addMembers(id, members),
    onSuccess: refresh,
  })
}

export function useUpdateTeamMember(id: number) {
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: ({ userId, ...values }: Omit<TeamMemberValues, 'user_id'> & { userId: number }) =>
      teamsApi.updateMember(id, userId, { position: values.position, is_leader: values.is_leader }),
    onSuccess: refresh,
  })
}

export function useRemoveTeamMember(id: number) {
  const refresh = useTeamsRefresh()
  return useMutation({
    mutationFn: (userId: number) => teamsApi.removeMember(id, userId),
    onSuccess: refresh,
  })
}
