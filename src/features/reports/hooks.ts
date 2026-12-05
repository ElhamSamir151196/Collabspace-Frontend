import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportsApi } from './api'
import type { ReportExport, ReportExportValues, ReportFilters } from './types'

export const reportKeys = {
  all: ['reports'] as const,
  overview: (filters: ReportFilters) => [...reportKeys.all, 'overview', filters] as const,
  projects: (filters: ReportFilters) => [...reportKeys.all, 'projects', filters] as const,
  tasks: (filters: ReportFilters) => [...reportKeys.all, 'tasks', filters] as const,
  teams: (filters: ReportFilters) => [...reportKeys.all, 'teams', filters] as const,
  user: (id: number, filters: ReportFilters) => [...reportKeys.all, 'user', id, filters] as const,
  exports: (page: number) => [...reportKeys.all, 'exports', page] as const,
}

// Reports are heavy queries on the API: keep a result for a minute, and show the old
// numbers while new filters load.
const reportQuery = { staleTime: 60_000, placeholderData: keepPreviousData } as const

export function useReportOverview(filters: ReportFilters, enabled = true) {
  return useQuery({
    queryKey: reportKeys.overview(filters),
    queryFn: () => reportsApi.overview(filters),
    enabled,
    ...reportQuery,
  })
}

export function useProjectsReport(filters: ReportFilters, enabled = true) {
  return useQuery({
    queryKey: reportKeys.projects(filters),
    queryFn: () => reportsApi.projects(filters),
    enabled,
    ...reportQuery,
  })
}

export function useTasksReport(filters: ReportFilters, enabled = true) {
  return useQuery({
    queryKey: reportKeys.tasks(filters),
    queryFn: () => reportsApi.tasks(filters),
    enabled,
    ...reportQuery,
  })
}

export function useTeamsReport(filters: ReportFilters, enabled = true) {
  return useQuery({
    queryKey: reportKeys.teams(filters),
    queryFn: () => reportsApi.teams(filters),
    enabled,
    ...reportQuery,
  })
}

export function useUserReport(id: number | undefined, filters: ReportFilters) {
  return useQuery({
    queryKey: reportKeys.user(id ?? 0, filters),
    queryFn: () => reportsApi.user(id!, filters),
    enabled: id !== undefined,
    ...reportQuery,
  })
}

export function useReportExports(page: number) {
  return useQuery({
    queryKey: reportKeys.exports(page),
    queryFn: () => reportsApi.exports(page),
    placeholderData: keepPreviousData,
    // download_url expires after 30 minutes: refresh the links well before that.
    refetchInterval: 20 * 60_000,
  })
}

export function useCreateReportExport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (values: ReportExportValues) => reportsApi.createExport(values),
    onSuccess: () => void client.invalidateQueries({ queryKey: [...reportKeys.all, 'exports'] }),
  })
}

export function useDeleteReportExport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (report: ReportExport) => reportsApi.deleteExport(report.id),
    onSuccess: () => void client.invalidateQueries({ queryKey: [...reportKeys.all, 'exports'] }),
  })
}
