import { api } from '@/lib/api'
import type { UserReport } from '@/features/profile/types'
import type {
  ProjectsReport,
  ReportExport,
  ReportExportValues,
  ReportFilters,
  ReportOverview,
  TasksReport,
  TeamReportRow,
} from './types'

export const reportsApi = {
  /** Admins (all projects) and project managers (their projects); 403 for anyone else. */
  overview: (filters: ReportFilters) => api.get<ReportOverview>('/reports/overview', filters),

  projects: (filters: ReportFilters) => api.get<ProjectsReport>('/reports/projects', filters),

  tasks: (filters: ReportFilters) => api.get<TasksReport>('/reports/tasks', filters),

  teams: (filters: ReportFilters) => api.get<TeamReportRow[]>('/reports/teams', filters),

  /** One person (anyone can see their own). */
  user: (id: number, filters: ReportFilters) =>
    api.get<UserReport>(`/reports/users/${id}`, filters),

  /** My generated PDFs, newest first. */
  exports: (page = 1) => api.list<ReportExport>('/reports/exports', { page, per_page: 10 }),

  /** Builds the PDF now (throttled) and answers with its download link. */
  createExport: (values: ReportExportValues) => api.post<ReportExport>('/reports/exports', values),

  deleteExport: (id: number) => api.delete(`/reports/exports/${id}`),
}
