import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/features/dashboard/hooks'
import { projectsApi } from './api'
import type { ProjectFormValues, ProjectListParams, ProjectUpdateValues } from './types'

export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (params: ProjectListParams) => [...projectKeys.lists(), params] as const,
  detail: (slug: string) => [...projectKeys.all, 'detail', slug] as const,
  teams: (slug: string) => [...projectKeys.detail(slug), 'teams'] as const,
  guests: (slug: string) => [...projectKeys.detail(slug), 'guests'] as const,
  members: (slug: string) => [...projectKeys.detail(slug), 'members'] as const,
  insights: (slug: string) => [...projectKeys.detail(slug), 'insights'] as const,
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useProjects(params: ProjectListParams) {
  return useQuery({
    queryKey: projectKeys.list(params),
    queryFn: () => projectsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

/** Projects for filter dropdowns ("All Projects ⌄"): the first 100 the user can see. */
export function useProjectOptions() {
  const params: ProjectListParams = { per_page: 100, sort: 'name' }
  return useQuery({
    queryKey: projectKeys.list(params),
    queryFn: () => projectsApi.list(params),
    select: (page) =>
      page.items.map((project) => ({ value: String(project.id), label: project.name })),
    staleTime: 5 * 60_000,
  })
}

/** Projects for pickers keyed by slug (the task board needs the slug). */
export function useProjectChoices(enabled = true) {
  const params: ProjectListParams = { per_page: 100, sort: 'name' }
  return useQuery({
    queryKey: projectKeys.list(params),
    queryFn: () => projectsApi.list(params),
    select: (page) => page.items,
    staleTime: 5 * 60_000,
    enabled,
  })
}

export function useProject(slug: string, enabled = true) {
  return useQuery({
    queryKey: projectKeys.detail(slug),
    queryFn: () => projectsApi.get(slug),
    enabled: enabled && slug !== '',
  })
}

export function useProjectTeams(slug: string, enabled = true) {
  return useQuery({
    queryKey: projectKeys.teams(slug),
    queryFn: () => projectsApi.teams(slug),
    enabled,
  })
}

export function useProjectGuests(slug: string) {
  return useQuery({ queryKey: projectKeys.guests(slug), queryFn: () => projectsApi.guests(slug) })
}

export function useProjectMembers(slug: string, enabled = true) {
  return useQuery({
    queryKey: projectKeys.members(slug),
    queryFn: () => projectsApi.members(slug),
    enabled,
  })
}

/** Only runs when asked (`enabled`): each new insight is an AI call. */
export function useProjectInsights(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: projectKeys.insights(slug),
    queryFn: () => projectsApi.insights(slug),
    enabled,
    staleTime: 60 * 60_000,
    retry: false,
  })
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

/** After any project change: refresh the lists, the dashboard, and this project. */
function useInvalidateProject() {
  const client = useQueryClient()
  return (slug?: string) => {
    void client.invalidateQueries({ queryKey: projectKeys.lists() })
    void client.invalidateQueries({ queryKey: dashboardKeys.all })
    if (slug) void client.invalidateQueries({ queryKey: projectKeys.detail(slug) })
  }
}

export function useCreateProject() {
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (values: ProjectFormValues) => projectsApi.create(values),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateProject(slug: string) {
  const client = useQueryClient()
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (values: ProjectUpdateValues) => projectsApi.update(slug, values),
    onSuccess: ({ data }) => {
      client.setQueryData(projectKeys.detail(slug), data)
      invalidate(slug)
    },
  })
}

export function useDeleteProject(project: { id: number; slug: string }) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => projectsApi.delete(project.slug),
    onSuccess: () => {
      // Drop (don't refetch) everything about the deleted project: queries still on screen
      // would otherwise ask for it again and get 403 / 404.
      client.removeQueries({ queryKey: projectKeys.detail(project.slug) })
      client.removeQueries({
        queryKey: dashboardKeys.all,
        predicate: (query) =>
          (query.queryKey[1] as { project_id?: number } | undefined)?.project_id === project.id,
      })
      void client.invalidateQueries({ queryKey: projectKeys.lists() })
      void client.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })
}

export function useAddProjectTeams(slug: string) {
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (teamIds: number[]) => projectsApi.addTeams(slug, teamIds),
    onSuccess: () => invalidate(slug),
  })
}

export function useRemoveProjectTeam(slug: string) {
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (teamId: number) => projectsApi.removeTeam(slug, teamId),
    onSuccess: () => invalidate(slug),
  })
}

export function useAddProjectGuests(slug: string) {
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (userIds: number[]) => projectsApi.addGuests(slug, userIds),
    onSuccess: () => invalidate(slug),
  })
}

export function useRemoveProjectGuest(slug: string) {
  const invalidate = useInvalidateProject()
  return useMutation({
    mutationFn: (userId: number) => projectsApi.removeGuest(slug, userId),
    onSuccess: () => invalidate(slug),
  })
}

export function useRefreshProjectInsights(slug: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => projectsApi.insights(slug, true),
    onSuccess: (data) => client.setQueryData(projectKeys.insights(slug), data),
  })
}
