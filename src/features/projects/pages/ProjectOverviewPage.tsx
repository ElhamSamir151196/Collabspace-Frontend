import { CalendarClock, CalendarDays, Flag, LayoutGrid, ListChecks, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar, Card, CardHeader, EmptyState, ErrorState, Gauge, Skeleton } from '@/components/ui'
import { ProjectOverviewChart } from '@/features/dashboard/components/ProjectOverviewChart'
import { useDashboard } from '@/features/dashboard/hooks'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PriorityText, ProjectStatusBadge } from '../components/ProjectBadges'
import { ProjectInsightsCard } from '../components/ProjectInsightsCard'
import { useProjectContext } from '../context'
import { useProjectMembers } from '../hooks'
import type { Project } from '../types'

/** Overview tab: description, monthly chart, details, progress, members and AI insights. */
export function ProjectOverviewPage() {
  const { project } = useProjectContext()

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4 lg:col-span-2">
        <Card>
          <CardHeader title="Description" />
          {project.description ? (
            <p className="text-sm whitespace-pre-line text-foreground/90">{project.description}</p>
          ) : (
            <p className="text-sm text-muted">No description yet.</p>
          )}
        </Card>

        <ProjectChart projectId={project.id} />
        <DetailsCard project={project} />
        <ProjectInsightsCard slug={project.slug} />
      </div>

      <div className="flex flex-col gap-4">
        <ProgressCard project={project} />
        <MembersCard slug={project.slug} />
      </div>
    </div>
  )
}

/** The dashboard's "Project overview" chart, limited to this project. */
function ProjectChart({ projectId }: { projectId: number }) {
  const [year, setYear] = useState(() => new Date().getFullYear())
  const dashboard = useDashboard({ project_id: projectId, year })

  if (dashboard.error) {
    return (
      <Card>
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      </Card>
    )
  }
  if (!dashboard.data) return <Skeleton className="h-80 w-full rounded-card" />

  return (
    <ProjectOverviewChart
      data={dashboard.data.project_overview}
      year={year}
      onYearChange={setYear}
    />
  )
}

function DetailsCard({ project }: { project: Project }) {
  return (
    <Card>
      <CardHeader title="Project Details" />
      <dl className="grid gap-4 sm:grid-cols-3">
        <Detail icon={<LayoutGrid />} tone="bg-primary-soft text-primary" label="Project Type">
          {project.type || '—'}
        </Detail>
        <Detail
          icon={<CalendarDays />}
          tone="bg-column-in-review text-secondary"
          label="Start Date"
        >
          {formatDate(project.start_date)}
        </Detail>
        <Detail icon={<CalendarClock />} tone="bg-warning-soft text-warning" label="Deadline">
          <span className={project.is_overdue ? 'text-danger' : undefined}>
            {formatDate(project.deadline)}
          </span>
        </Detail>
        <Detail icon={<Flag />} tone="bg-danger-soft text-danger" label="Priority">
          <PriorityText priority={project.priority} />
        </Detail>
        <Detail icon={<ListChecks />} tone="bg-surface-muted text-secondary" label="Total Tasks">
          {project.tasks_count ?? 0}
        </Detail>
        <Detail icon={<UserRound />} tone="bg-success-soft text-success" label="Manager">
          {project.manager?.name ?? '—'}
        </Detail>
      </dl>
      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        Status <ProjectStatusBadge status={project.status} />
      </div>
    </Card>
  )
}

function Detail({
  icon,
  tone,
  label,
  children,
}: {
  icon: ReactNode
  tone: string
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className={cn('rounded-full p-2 [&_svg]:size-4', tone)}>
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className="truncate text-sm font-medium">{children}</dd>
      </div>
    </div>
  )
}

/** "Project Progress": the gauge plus the count per column. */
function ProgressCard({ project }: { project: Project }) {
  const stats = project.task_stats
  const total = stats?.total ?? 0
  const columns = [
    { label: 'Pending tasks', value: stats?.pending ?? 0, dot: 'bg-subtle' },
    { label: 'In progress', value: stats?.in_progress ?? 0, dot: 'bg-primary' },
    { label: 'In review', value: stats?.in_review ?? 0, dot: 'bg-warning' },
    { label: 'Completed', value: stats?.completed ?? 0, dot: 'bg-success' },
  ]

  return (
    <Card>
      <CardHeader title="Project Progress" />
      <div className="flex justify-center">
        <Gauge value={project.progress ?? 0} caption="Project Completed" label="Project progress" />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {columns.map((column) => (
          <div key={column.label}>
            <dd className="text-sm font-semibold">
              {column.value}
              <span className="font-normal text-muted">/{total}</span>
            </dd>
            <dt className="flex items-center gap-1.5 text-[11px] text-muted">
              <span aria-hidden className={cn('size-1.5 rounded-full', column.dot)} />
              {column.label}
            </dt>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function MembersCard({ slug }: { slug: string }) {
  const members = useProjectMembers(slug)

  return (
    <Card>
      <CardHeader
        title="Team Members"
        action={
          <Link
            to={`/projects/${slug}/members`}
            className="text-xs font-medium text-primary hover:underline"
          >
            View All<span className="sr-only"> members</span>
          </Link>
        }
      />
      {members.error ? (
        <ErrorState error={members.error} onRetry={() => void members.refetch()} />
      ) : !members.data ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      ) : members.data.length === 0 ? (
        <EmptyState title="No members yet" />
      ) : (
        <ul className="flex flex-col gap-3">
          {members.data.slice(0, 6).map((member) => (
            <li key={member.id} className="flex items-center gap-2">
              <Avatar name={member.name} src={member.avatar_url} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{member.name}</p>
                {member.job_title && (
                  <p className="truncate text-[11px] text-muted">{member.job_title}</p>
                )}
              </div>
            </li>
          ))}
          {members.data.length > 6 && (
            <li className="text-xs text-muted">+{members.data.length - 6} more</li>
          )}
        </ul>
      )}
    </Card>
  )
}
