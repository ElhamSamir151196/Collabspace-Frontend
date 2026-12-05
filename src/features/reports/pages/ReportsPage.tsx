import { useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import { Card, ErrorState, PageLoader, Select } from '@/components/ui'
import { useAnyPermission, useCurrentUser } from '@/features/auth/hooks'
import { useProjectChoices } from '@/features/projects/hooks'
import { useUrlParams } from '@/lib/url-state'
import { ExportForm } from '../components/ExportForm'
import { ExportHistory } from '../components/ExportHistory'
import { MyReport } from '../components/MyReport'
import { RateCards } from '../components/RateCards'
import { OnTimeChart, ProgressChart, WorkerActivityChart } from '../components/ReportCharts'
import { ReportDetails } from '../components/ReportDetails'
import { useReportOverview } from '../hooks'
import { DEFAULT_PERIOD, isPeriodKey, PERIOD_OPTIONS, periodRange } from '../period'
import type { ReportFilters } from '../types'

/**
 * /reports?project=3&period=12m — Figma "Reports".
 * Admins see every project, project managers their own; anyone else gets their own report.
 */
export function ReportsPage() {
  const user = useCurrentUser()
  const canViewReports = useAnyPermission(['reports.view-all', 'reports.view-project'])
  const { params, set } = useUrlParams()

  // Read the date once: the clock is not part of render.
  const [today] = useState(() => new Date())
  const periodParam = params.get('period')
  const period = isPeriodKey(periodParam) ? periodParam : DEFAULT_PERIOD
  const range = periodRange(period, today)

  // Projects I may report on: all for admins, my own for managers (the API checks again).
  const projects = useProjectChoices(canViewReports)
  const projectOptions = (projects.data ?? [])
    .filter((project) => project.can?.update)
    .map((project) => ({ value: String(project.id), label: project.name }))
  const projectId = Number(params.get('project')) || undefined
  const project = projects.data?.find((item) => item.id === projectId)

  const filters: ReportFilters = { ...range, project_id: canViewReports ? projectId : undefined }
  const overview = useReportOverview(filters, canViewReports)

  if (!user) return <PageLoader />

  const periodSelect = (
    <Select
      variant="pill"
      aria-label="Period"
      options={PERIOD_OPTIONS}
      value={period}
      onChange={(event) =>
        set('period', event.target.value === DEFAULT_PERIOD ? undefined : event.target.value)
      }
    />
  )

  if (!canViewReports) {
    return (
      <>
        <PageHeader title="My report" actions={periodSelect} />
        <div className="space-y-4">
          <MyReport userId={user.id} filters={range} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ExportForm canViewReports={false} me={user} period={range} />
            <ExportHistory />
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              variant="pill"
              aria-label="Project"
              placeholder="All Projects"
              options={projectOptions}
              value={projectId ? String(projectId) : ''}
              onChange={(event) => set('project', event.target.value || undefined)}
            />
            {periodSelect}
          </div>
        }
      />

      {overview.error && !overview.data ? (
        <Card>
          <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
        </Card>
      ) : (
        <div className="space-y-4" aria-busy={overview.isFetching}>
          <div className="grid gap-4 md:grid-cols-3">
            <RateCards overview={overview.data} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <OnTimeChart data={overview.data?.task_time_vs_deadline} />
            <ProgressChart data={overview.data?.projects_progress} />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <WorkerActivityChart data={overview.data?.worker_activity} />
            <ExportForm
              canViewReports
              me={user}
              project={project ? { id: project.id, name: project.name } : undefined}
              period={range}
            />
          </div>
          <ReportDetails filters={filters} />
          <ExportHistory />
        </div>
      )}
    </>
  )
}
