import { useQuery } from '@tanstack/react-query'
import { projectsApi } from './api'
import type { ProjectListParams } from './api'

export const projectKeys = {
  all: ['projects'] as const,
  list: (params: ProjectListParams) => [...projectKeys.all, 'list', params] as const,
}

/** Projects for filter dropdowns ("All Projects ⌄"): the first 100 the user can see. */
export function useProjectOptions() {
  return useQuery({
    queryKey: projectKeys.list({ per_page: 100 }),
    queryFn: () => projectsApi.list({ per_page: 100 }),
    select: (page) =>
      page.items.map((project) => ({ value: String(project.id), label: project.name })),
    staleTime: 5 * 60_000,
  })
}
