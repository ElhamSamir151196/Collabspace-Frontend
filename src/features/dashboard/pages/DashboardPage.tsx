import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Card, ErrorState, Select, Skeleton } from '@/components/ui'
import { PageHeader } from '@/app/layout/PageHeader'
import { AskAiCard } from '@/features/ai/components/AskAiCard'
import { useCurrentUser } from '@/features/auth/hooks'
import { useProjectOptions } from '@/features/projects/hooks'
import { ActiveProjectsCard } from '../components/ActiveProjectsCard'
import { MyTasksCard } from '../components/MyTasksCard'
import { ProjectOverviewChart } from '../components/ProjectOverviewChart'
import { RecentFilesCard } from '../components/RecentFilesCard'
import { StatCards, StatCardsSkeleton } from '../components/StatCards'
import { TeamsCard } from '../components/TeamsCard'
import { UpcomingMeetingsCard } from '../components/UpcomingMeetingsCard'
import { useDashboard } from '../hooks'

/**
 * Dashboard (GET /dashboard): every widget comes from one request.
 * The project and year filters live in the URL (?project=&year=), so a filtered view
 * survives a reload and can be shared.
 */
export function DashboardPage() {
  const user = useCurrentUser()
  const [params, setParams] = useSearchParams()
  // Read once per mount: the clock is not part of render.
  const [thisYear] = useState(() => new Date().getFullYear())
  const projectId = toPositiveInt(params.get('project'))
  const year = toPositiveInt(params.get('year')) ?? thisYear

  const dashboard = useDashboard({ project_id: projectId, year })
  const projects = useProjectOptions()

  const setFilter = (key: 'project' | 'year', value: string | undefined) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const firstName = user?.name.split(' ')[0]

  return (
    <>
      <PageHeader
        title={firstName ? `Welcome back, ${firstName}` : 'Dashboard'}
        actions={
          <Select
            variant="pill"
            aria-label="Project"
            placeholder="All Projects"
            options={projects.data ?? []}
            value={projectId ? String(projectId) : ''}
            onChange={(event) => setFilter('project', event.target.value || undefined)}
          />
        }
      />

      {dashboard.error && !dashboard.data ? (
        <Card>
          <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={dashboard.isFetching}>
          {dashboard.data ? (
            <>
              <StatCards stats={dashboard.data.task_stats} />

              <div className="sm:col-span-2">
                <ProjectOverviewChart
                  data={dashboard.data.project_overview}
                  year={year}
                  onYearChange={(value) =>
                    setFilter('year', value === thisYear ? undefined : String(value))
                  }
                />
              </div>
              <ActiveProjectsCard projects={dashboard.data.active_projects} />
              <RecentFilesCard files={dashboard.data.recent_files} />

              <MyTasksCard tasks={dashboard.data.my_tasks} />
              <TeamsCard teams={dashboard.data.teams} projectId={projectId} />
              <UpcomingMeetingsCard meetings={dashboard.data.upcoming_meetings} />
              <AskAiCard projectId={projectId} />
            </>
          ) : (
            <DashboardSkeleton />
          )}
        </div>
      )}
    </>
  )
}

function toPositiveInt(value: string | null): number | undefined {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : undefined
}

function DashboardSkeleton() {
  return (
    <>
      <StatCardsSkeleton />
      <Card className="sm:col-span-2">
        <Skeleton className="mb-4 h-4 w-40" />
        <Skeleton className="h-60 w-full" />
      </Card>
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index}>
          <Skeleton className="mb-4 h-4 w-28" />
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </Card>
      ))}
    </>
  )
}
